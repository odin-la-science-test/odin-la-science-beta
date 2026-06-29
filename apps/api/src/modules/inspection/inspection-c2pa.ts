import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { AuditLog } from '@prisma/client';
import type * as C2paNode from 'c2pa-node';

import type { ContentCredentialSummary, InspectionExportBundle } from './inspection.types';

// AgDR-LOCAL-0040 decision-point #2 (#487) — the C2PA / ISO 22144 Content
// Credential layer over the sealed inspector export.
//
// WHY AN SVG CARRIER. C2PA binds a manifest to an *asset* in a write-supported
// format. c2pa-rs 0.49 (the engine behind c2pa-node) supports PDF for READ only
// (embedding a manifest into a PDF returns UnsupportedType), and in-memory
// signing is limited to JPEG/PNG. SVG is a first-class, write-supported C2PA
// asset that we can generate as a pure-JS string (no extra native dependency,
// no rasteriser), is browser-viewable, and is verifiable by any C2PA tool. So
// the Content Credential carrier is a signed SVG summary of the bundle.
//
// TRIP-WIRE (AgDR-LOCAL-0040). This is the interoperability skin, NOT OLS's
// source of truth: an embedded credential can strip on re-encode. The durable
// root of trust stays the server-side AgDR-0136 hash chain + signed Merkle root.
// The SVG carries a hard-binding reference back to that chain (the exported
// segment's chain head), and the copy never claims tamper-proof-in-transit.
//
// The native dependency `c2pa-node` is loaded lazily (dynamic import) so app
// boot and the unit tests never touch the native binary unless this code path
// runs; on the prod alpine/musl image the addon is compiled from Rust source
// (see deploy/dockerfiles/api.Dockerfile + pnpm-workspace onlyBuiltDependencies).

const CLAIM_GENERATOR = 'OdinLaScience-OLS-Inspection/1.0';
const CC_TITLE = 'OLS Inspection Evidence — Content Credential';
const CC_WRAPPER_FORMAT = 'c2pa-content-credential/svg+v1';
const SVG_MIME = 'image/svg+xml';
const EVIDENCE_ASSERTION_LABEL = 'fr.odinlascience.inspection.evidence';
const EXPORT_BUNDLE_FORMAT_REF = 'ols-inspection-evidence-bundle/v1';
const HARD_BINDING_TYPE = 'ols-audit-chain-head';
const SIGN_ALGORITHM = 'es256';
const ASSERTION_LABELS: string[] = ['c2pa.actions', EVIDENCE_ASSERTION_LABEL];

const CC_DISCLAIMER =
  'Complementary, externally-verifiable C2PA / ISO 22144 Content Credential establishing this lab as the origin of the provenance chain (EU AI Act Art. 50). It is evidence-assist, NOT a certification and NOT a tamper-proof-in-transit guarantee — an embedded credential can strip on re-encode. OLS’s durable root of trust is the server-side AgDR-0136 hash-chained audit log + signed Merkle root, re-verifiable offline.';

// Optional production signer material (AgDR-0069 typed config → AgDR-0105 vault).
// Absent ⇒ the built-in C2PA test certificate is used and the credential is
// flagged signerTrust='development' (NOT anchored to a production trust list).
export interface ContentCredentialSignerConfig {
  certPem?: string;
  keyPem?: string;
  tsaUrl?: string;
}

interface CcFacts {
  organizationId: number;
  generatedAt: Date;
  entryCount: number;
  totalMatched: number;
  truncated: boolean;
  chainVerified: boolean;
  chainBrokenAtId: number | null;
  headRowHash: string | null;
  readinessScore: number;
  aiRowCount: number;
  aiRowsPresent: boolean;
}

// EU AI Act Art. 50: the canonical machine-readable AI marking is the
// actorType=AI row (AgDR-LOCAL-0043); honour the payload flag too.
function isAiRow(entry: AuditLog): boolean {
  if (entry.actorType === 'AI') return true;
  const payload = entry.payload as Record<string, unknown> | null;
  return payload !== null && typeof payload === 'object' && payload.aiGenerated === true;
}

function deriveFacts(bundle: InspectionExportBundle): CcFacts {
  const { manifest, readiness, entries } = bundle;
  const aiRowCount = entries.reduce((count, entry) => count + (isAiRow(entry) ? 1 : 0), 0);
  // entries are ordered oldest→newest, so the last row is the chain head of the
  // exported segment — the binding reference back to the AgDR-0136 durable root.
  const headRowHash = entries.length > 0 ? (entries[entries.length - 1]!.rowHash ?? null) : null;

  return {
    organizationId: manifest.organizationId,
    generatedAt: manifest.generatedAt,
    entryCount: manifest.entryCount,
    totalMatched: manifest.totalMatched,
    truncated: manifest.truncated,
    chainVerified: manifest.verification.chainVerified,
    chainBrokenAtId: manifest.verification.chainBrokenAtId,
    headRowHash,
    readinessScore: readiness.score,
    aiRowCount,
    aiRowsPresent: aiRowCount > 0,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shortHash(hash: string | null): string {
  if (!hash) return '—';
  return hash.length <= 20 ? hash : `${hash.slice(0, 14)}…${hash.slice(-6)}`;
}

// Pure: the human-viewable evidence summary that carries the embedded manifest.
// Exported for unit testing (no native dependency).
export function buildContentCredentialSvg(bundle: InspectionExportBundle): string {
  const f = deriveFacts(bundle);
  const chainLine = f.chainVerified
    ? 'verified intact end-to-end'
    : `BROKEN at row ${f.chainBrokenAtId ?? '?'}`;
  const aiLine = f.aiRowsPresent
    ? `${f.aiRowCount} AI-actor row(s) — disclosed (EU AI Act Art. 50)`
    : 'no AI-actor rows in this bundle';
  const rows: [string, string][] = [
    ['Organization', `#${f.organizationId}`],
    ['Generated', f.generatedAt.toISOString()],
    [
      'Entries',
      f.truncated ? `${f.entryCount} (of ${f.totalMatched} — truncated)` : `${f.entryCount}`,
    ],
    ['Audit chain', chainLine],
    ['Chain head (binding)', shortHash(f.headRowHash)],
    ['Readiness score', `${f.readinessScore}/100`],
    ['AI disclosure', aiLine],
  ];
  const lineHeight = 26;
  const top = 118;
  const body = rows
    .map(([label, value], i) => {
      const y = top + i * lineHeight;
      return (
        `<text x="32" y="${y}" font-size="13" fill="#555555">${escapeXml(label)}</text>` +
        `<text x="210" y="${y}" font-size="13" fill="#111111">${escapeXml(value)}</text>`
      );
    })
    .join('');
  const height = top + rows.length * lineHeight + 86;
  const subtitle = `${CC_WRAPPER_FORMAT} · claim generator ${CLAIM_GENERATOR}`;

  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${height}" viewBox="0 0 640 ${height}">` +
    `<rect width="640" height="${height}" fill="#ffffff"/>` +
    `<rect x="0" y="0" width="640" height="6" fill="#7a3b00"/>` +
    `<text x="32" y="48" font-family="Helvetica, Arial, sans-serif" font-size="19" font-weight="bold" fill="#111111">${escapeXml(CC_TITLE)}</text>` +
    `<text x="32" y="70" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#555555">${escapeXml(subtitle)}</text>` +
    `<g font-family="Helvetica, Arial, sans-serif">${body}</g>` +
    `<text x="32" y="${height - 52}" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="#7a3b00">` +
    `<tspan x="32" dy="0">Complementary C2PA / ISO 22144 Content Credential — evidence-assist, NOT a certification or a</tspan>` +
    `<tspan x="32" dy="12">tamper-proof-in-transit guarantee. Durable root of trust = the server-side AgDR-0136 signed</tspan>` +
    `<tspan x="32" dy="12">audit chain (re-verifiable offline), not this embedded credential.</tspan>` +
    `</text>` +
    `</svg>`
  );
}

// Pure: the C2PA manifest definition (lab-as-origin claim + assertions).
// Exported for unit testing (no native dependency).
export function buildManifestDefinition(
  bundle: InspectionExportBundle,
): C2paNode.BaseManifestDefinition {
  const f = deriveFacts(bundle);
  return {
    claim_generator: CLAIM_GENERATOR,
    format: SVG_MIME,
    title: CC_TITLE,
    assertions: [
      {
        label: 'c2pa.actions',
        data: {
          actions: [
            {
              action: 'c2pa.created',
              softwareAgent: CLAIM_GENERATOR,
              when: f.generatedAt.toISOString(),
            },
          ],
        },
      },
      {
        label: EVIDENCE_ASSERTION_LABEL,
        data: {
          organizationId: f.organizationId,
          generatedAt: f.generatedAt.toISOString(),
          bundleFormat: EXPORT_BUNDLE_FORMAT_REF,
          entryCount: f.entryCount,
          totalMatched: f.totalMatched,
          truncated: f.truncated,
          // Hard binding back to OLS's durable root of trust (AgDR-0136).
          auditChain: {
            algorithm: 'sha256',
            verified: f.chainVerified,
            brokenAtId: f.chainBrokenAtId,
            headRowHash: f.headRowHash,
          },
          readinessScore: f.readinessScore,
          // EU AI Act Art. 50(2) machine-readable AI-output disclosure.
          aiDisclosure: {
            standard: 'EU AI Act Art. 50(2)',
            aiRowsPresent: f.aiRowsPresent,
            aiRowCount: f.aiRowCount,
          },
          disclaimer: CC_DISCLAIMER,
        },
      },
    ],
  };
}

async function resolveSigner(
  c2paMod: typeof C2paNode,
  config: ContentCredentialSignerConfig,
): Promise<{ signer: C2paNode.Signer; trust: ContentCredentialSummary['signerTrust'] }> {
  // c2pa-node 0.5.26's native local signer REQUIRES a reachable RFC 3161 TSA:
  // omitting tsaUrl fails the binding ("failed to downcast any to string") and ''
  // fails URL parsing — so signing makes a network call to the TSA at sign time.
  // C2PA_TSA_URL overrides; the default is the C2PA library's built-in TSA, read
  // from the test signer (so no clear-text URL is hardcoded here).
  if (config.certPem && config.keyPem) {
    const tsaUrl = config.tsaUrl ?? (await c2paMod.createTestSigner()).tsaUrl;
    const signer: C2paNode.LocalSigner = {
      type: 'local',
      certificate: Buffer.from(config.certPem),
      privateKey: Buffer.from(config.keyPem),
      algorithm: c2paMod.SigningAlgorithm.ES256,
      tsaUrl,
    };
    return { signer, trust: 'production' };
  }
  // Dev fallback: the built-in C2PA test cert (NOT a production trust anchor),
  // keeping its default TSA unless C2PA_TSA_URL overrides it.
  const testSigner = await c2paMod.createTestSigner();
  return {
    signer: config.tsaUrl ? { ...testSigner, tsaUrl: config.tsaUrl } : testSigner,
    trust: 'development',
  };
}

/**
 * Sign the sealed-export bundle as a C2PA / ISO 22144 Content Credential.
 *
 * Returns the signed SVG bytes (manifest embedded) plus a self-describing
 * summary. Uses the lab's configured ES256 cert/key when present, otherwise the
 * built-in C2PA test certificate (flagged signerTrust='development').
 */
export async function signContentCredential(
  bundle: InspectionExportBundle,
  config: ContentCredentialSignerConfig = {},
): Promise<{ svg: Buffer; summary: ContentCredentialSummary }> {
  const facts = deriveFacts(bundle);
  const svgSource = buildContentCredentialSvg(bundle);
  const definition = buildManifestDefinition(bundle);

  const c2paMod = await import('c2pa-node');
  const { signer, trust } = await resolveSigner(c2paMod, config);
  // thumbnail:false → no SVG rasterisation at sign time (keeps sharp off the hot
  // path; the credential carries no thumbnail). NB signing still makes a network
  // call to the RFC 3161 TSA — see resolveSigner.
  const c2pa = c2paMod.createC2pa({ signer, thumbnail: false });
  const manifest = new c2paMod.ManifestBuilder(definition, { vendor: 'ols' });

  const dir = await mkdtemp(join(tmpdir(), 'ols-c2pa-'));
  const inputPath = join(dir, 'content-credential.svg');
  const outputPath = join(dir, 'content-credential.signed.svg');
  try {
    await writeFile(inputPath, svgSource, 'utf8');
    const { signedAsset } = await c2pa.sign({
      asset: { path: inputPath, mimeType: SVG_MIME },
      manifest,
      options: { outputPath },
    });
    const svg = await readFile(signedAsset.path);
    const summary: ContentCredentialSummary = {
      format: CC_WRAPPER_FORMAT,
      claimGenerator: CLAIM_GENERATOR,
      signerTrust: trust,
      algorithm: SIGN_ALGORITHM,
      assertionLabels: [...ASSERTION_LABELS],
      hardBinding: { type: HARD_BINDING_TYPE, algorithm: 'sha256', value: facts.headRowHash },
      aiDisclosure: { aiRowsPresent: facts.aiRowsPresent, aiRowCount: facts.aiRowCount },
      generatedAt: facts.generatedAt,
      disclaimer: CC_DISCLAIMER,
    };
    return { svg, summary };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
