import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuditLog, Prisma } from '@prisma/client';

import { AuditService, CANONICAL_AUDIT_FIELDS } from '../../common/audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ContentCredentialSummary,
  InspectionExportBundle,
  InspectionReadiness,
  ReadinessAxis,
} from './inspection.types';
import { type ContentCredentialSignerConfig, signContentCredential } from './inspection-c2pa';
import { renderBundlePdf } from './inspection-pdf';

export interface AuditReviewFilters {
  actorType?: string;
  action?: string;
  targetType?: string;
  from?: Date;
  to?: Date;
}

const READINESS_DISCLAIMER =
  'Internal evidence-assist readiness heuristic — NOT an assertion of accreditation or regulatory conformity. Confirm exact clause coverage against the purchased ISO 15189:2022 / current COFRAC SH REF 02 revision.';

// AgDR-LOCAL-0040 (#478) — sealed-export bundle constants.
const EXPORT_FORMAT = 'ols-inspection-evidence-bundle/v1';
const EXPORT_ROW_CAP = 50_000;
// The ordered fields hashed per row, imported from AuditService (the single source —
// AgDR-0136 canonical contract). Published in the bundle so an inspector can recompute
// each rowHash offline; importing it guarantees the recipe never drifts from canonical().
const CANONICAL_FIELDS = [...CANONICAL_AUDIT_FIELDS];
const ROW_HASH_FORMULA =
  'rowHash = sha256(prevHash + ":" + canonicalJson) where canonicalJson is the row restricted to canonicalFields, serialized as JSON with recursively sorted object keys (AgDR-0136 canonical form); occurredAt as ISO-8601, actorId as a decimal string or null.';
const EXPORT_DISCLAIMER =
  'Hash-chain-verifiable evidence copy of this lab’s AgDR-0136 audit log (21 CFR §11.10(b)). Tamper-evidence is provided by the per-row hash chain + the server-side verify status below; this JSON bundle is NOT yet a cryptographically SIGNED export (the signed Merkle root + standalone verifier follow). A human-readable PDF and a C2PA / ISO 22144 Content Credential (an interoperability skin, NOT the source of truth) are available via the dedicated export endpoints. It is evidence-assist, NOT an assertion of accreditation.';

// Coverage axis → status: null = no data to measure, 100% = pass, else partial.
// (Never green below full coverage — the AgDR "no over-claim" trip-wire.)
function coverageStatus(score: number | null): ReadinessAxis['status'] {
  if (score === null) return 'not_measured';
  return score >= 100 ? 'pass' : 'partial';
}

// AgDR-LOCAL-0040 (#478) — the org-wide inspection audit-review is a READ
// projection over the immutable, hash-chained AgDR-0136 AuditLog, scoped by the
// owning lab (AgDR-LOCAL-0038 organizationId). It never mutates the log.
@Injectable()
export class InspectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  // Org-scoped (AgDR-LOCAL-0038) audit-log filter, shared by the review screen and
  // the sealed export so both project exactly the same rows.
  private buildWhere(
    organizationId: bigint,
    filters: AuditReviewFilters,
  ): Prisma.AuditLogWhereInput {
    const occurredAt: Prisma.DateTimeFilter = {};
    if (filters.from) occurredAt.gte = filters.from;
    if (filters.to) occurredAt.lte = filters.to;

    return {
      organizationId,
      ...(filters.actorType ? { actorType: filters.actorType } : {}),
      ...(filters.action ? { action: { contains: filters.action, mode: 'insensitive' } } : {}),
      ...(filters.targetType ? { targetType: filters.targetType } : {}),
      ...(filters.from || filters.to ? { occurredAt } : {}),
    };
  }

  async auditReview(
    organizationId: bigint,
    filters: AuditReviewFilters,
    page: number,
    size: number,
  ): Promise<{ content: AuditLog[]; totalElements: number }> {
    const where = this.buildWhere(organizationId, filters);

    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { occurredAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { content, totalElements };
  }

  // AgDR-LOCAL-0040 (#478) sealed export — the hash-chain-verifiable evidence
  // bundle: the org-scoped canonical rows (capped) WITH their per-row chain hashes,
  // the readiness snapshot, the live full-chain verify status, and a self-describing
  // manifest (the verifier recipe). The export action is itself audited. Unlike the
  // review projection, this DELIBERATELY carries prevHash/rowHash — verifiability is
  // the point. Signed Merkle root / standalone verifier / C2PA / PDF follow.
  async exportBundle(
    organizationId: bigint,
    actorId: bigint | null,
    filters: AuditReviewFilters,
  ): Promise<InspectionExportBundle> {
    const generatedAt = new Date();
    const where = this.buildWhere(organizationId, filters);

    const totalMatched = await this.prisma.auditLog.count({ where });
    const entries = await this.prisma.auditLog.findMany({
      where,
      orderBy: { occurredAt: 'asc' },
      take: EXPORT_ROW_CAP,
    });
    const brokenAt = await this.audit.verifyChain();
    const readiness = await this.readiness(organizationId);

    // The export is an evidence-bearing action — journal it into the same immutable
    // log (AgDR-LOCAL-0040), scoped to the owning lab so it shows in its own review.
    await this.audit.record({
      actorId,
      actorType: 'user',
      action: 'inspection.export',
      targetType: 'inspection-bundle',
      targetId: null,
      payload: {
        entryCount: entries.length,
        totalMatched,
        filters: {
          actorType: filters.actorType ?? null,
          action: filters.action ?? null,
          targetType: filters.targetType ?? null,
          from: filters.from ? filters.from.toISOString() : null,
          to: filters.to ? filters.to.toISOString() : null,
        },
      },
      organizationId,
    });

    return {
      manifest: {
        format: EXPORT_FORMAT,
        generatedAt,
        organizationId: Number(organizationId),
        entryCount: entries.length,
        totalMatched,
        truncated: totalMatched > entries.length,
        verification: {
          algorithm: 'sha256',
          rowHashFormula: ROW_HASH_FORMULA,
          canonicalFields: CANONICAL_FIELDS,
          chainVerified: brokenAt === null,
          chainBrokenAtId: brokenAt === null ? null : Number(brokenAt),
        },
        disclaimer: EXPORT_DISCLAIMER,
      },
      readiness,
      entries,
    };
  }

  // AgDR-LOCAL-0040 readiness heuristic. Computes the axes whose signals exist
  // today; axes not yet instrumented are reported `not_measured` (honestly, never
  // flattering the score) per the over-claim trip-wire. Score = mean of MEASURED
  // axes only. verifyChain walks the whole chain — acceptable on this on-demand
  // (non-hot-path) endpoint.
  async readiness(organizationId: bigint): Promise<InspectionReadiness> {
    const computedAt = new Date();
    const axes: ReadinessAxis[] = [];

    const brokenAt = await this.audit.verifyChain();
    axes.push({
      key: 'audit_chain_integrity',
      label: 'Audit-trail hash-chain integrity',
      status: brokenAt === null ? 'pass' : 'fail',
      score: brokenAt === null ? 100 : 0,
      clauseRefs: ['21 CFR §11.10(e)', 'ALCOA+ Enduring', 'ISO 15189 §8.4'],
      detail:
        brokenAt === null
          ? 'Chain verified intact end-to-end.'
          : `Chain broken at row ${brokenAt}.`,
    });

    const signed = await this.prisma.notebookEntry.count({
      where: { organizationId, status: 'SIGNED', deletedAt: null },
    });
    const counterSigned = await this.prisma.notebookEntry.count({
      where: { organizationId, status: 'SIGNED', counterSignedBy: { not: null }, deletedAt: null },
    });
    const nbScore = signed === 0 ? null : Math.round((100 * counterSigned) / signed);
    axes.push({
      key: 'notebook_counter_signature',
      label: 'Notebook counter-signature coverage',
      status: coverageStatus(nbScore),
      score: nbScore,
      clauseRefs: ['21 CFR §11.50', 'ALCOA+ Attributable'],
      detail:
        signed === 0
          ? 'No SIGNED entries yet.'
          : `${counterSigned}/${signed} SIGNED entries counter-signed (four-eyes).`,
    });

    const totalSop = await this.prisma.standardProcedure.count({
      where: { organizationId, deletedAt: null },
    });
    const activeSop = await this.prisma.standardProcedure.count({
      where: { organizationId, status: 'ACTIVE', deletedAt: null },
    });
    const sopScore = totalSop === 0 ? null : Math.round((100 * activeSop) / totalSop);
    axes.push({
      key: 'sop_currency',
      label: 'SOP currency (ACTIVE coverage)',
      status: coverageStatus(sopScore),
      score: sopScore,
      clauseRefs: ['ISO 15189 §8.3', 'COFRAC SH REF 02'],
      detail: totalSop === 0 ? 'No SOPs yet.' : `${activeSop}/${totalSop} SOPs ACTIVE.`,
    });

    // Not yet instrumented — the actorType=AI provenance journaling lands with
    // AgDR-LOCAL-0043 (#486); reported honestly, excluded from the score.
    axes.push({
      key: 'ai_actions_signoff',
      label: 'AI actions reviewed / signed-off coverage',
      status: 'not_measured',
      score: null,
      clauseRefs: ['EU AI Act Art. 14', 'EU AI Act Art. 50'],
      detail:
        'AI actions are journaled (actorType=AI, AgDR-LOCAL-0043); sign-off coverage measurement is pending the e-signature mechanism (AgDR-LOCAL-0039).',
    });

    const measured = axes.flatMap((a) => (a.score === null ? [] : [a.score]));
    const score =
      measured.length === 0 ? 0 : Math.round(measured.reduce((s, v) => s + v, 0) / measured.length);
    return { score, computedAt, axes, disclaimer: READINESS_DISCLAIMER };
  }

  // AgDR-LOCAL-0040 (#478) — render the sealed bundle as a human-readable PDF.
  // Reuses exportBundle (same org-scoped rows + the same journaled export action),
  // then lays it out via pdfkit. NON-cryptographic; the JSON bundle stays the
  // authoritative hash-verifiable artefact.
  async renderPdf(
    organizationId: bigint,
    actorId: bigint | null,
    filters: AuditReviewFilters,
  ): Promise<Buffer> {
    const bundle = await this.exportBundle(organizationId, actorId, filters);
    return renderBundlePdf(bundle);
  }

  // AgDR-LOCAL-0040 decision-point #2 (#487) — emit the sealed export as a C2PA /
  // ISO 22144 Content Credential (a signed SVG with the manifest embedded),
  // establishing the lab as the origin of the provenance chain (EU AI Act Art.
  // 50). Reuses exportBundle (same org-scoped rows + the same journaled export
  // action). The C2PA manifest is the interoperability skin; the durable root of
  // trust stays the AgDR-0136 signed chain — the manifest hard-binds back to it.
  // Signing uses the lab's configured ES256 cert/key (AgDR-0105) when present,
  // otherwise the built-in C2PA test certificate (flagged signerTrust=development).
  async renderContentCredential(
    organizationId: bigint,
    actorId: bigint | null,
    filters: AuditReviewFilters,
  ): Promise<{ svg: Buffer; summary: ContentCredentialSummary }> {
    const bundle = await this.exportBundle(organizationId, actorId, filters);
    const signerConfig: ContentCredentialSignerConfig = {
      certPem: this.config.get<string>('C2PA_SIGN_CERT_PEM'),
      keyPem: this.config.get<string>('C2PA_SIGN_KEY_PEM'),
      tsaUrl: this.config.get<string>('C2PA_TSA_URL'),
    };
    return signContentCredential(bundle, signerConfig);
  }
}
