import { ApiProperty } from '@nestjs/swagger';

import { ReadinessScoreDto } from './readiness-score.dto';

// AgDR-LOCAL-0040 (#478) — the sealed inspector export. THIS slice delivers the
// hash-chain-VERIFIABLE JSON evidence bundle (21 CFR §11.10(b) "accurate and
// complete copies … suitable for inspection, review, and copying"): the canonical
// AgDR-0136 rows + their per-row chain hashes + the live verify status. The
// SIGNED Merkle root, the standalone verifier binary, the C2PA Content Credential
// and the human-readable PDF (decision points 2's signed/interoperable layer) are
// the follow-up slice — they need the paved AgDR-0236 export job + a signing key
// (AgDR-0105) + C2PA certs, none of which exist yet. The manifest below says so.

export class ExportedAuditEntryDto {
  @ApiProperty()
  id!: number;

  @ApiProperty({ type: Date })
  occurredAt!: Date;

  @ApiProperty({ type: Number, nullable: true })
  actorId!: number | null;

  @ApiProperty({ description: 'human | AI | system | user | guest' })
  actorType!: string;

  @ApiProperty()
  action!: string;

  @ApiProperty({ type: String, nullable: true })
  targetType!: string | null;

  @ApiProperty({ type: String, nullable: true })
  targetId!: string | null;

  @ApiProperty({ description: 'Event detail payload (part of the hashed canonical row)' })
  payload!: Record<string, unknown>;

  @ApiProperty({ type: String, nullable: true })
  ipAddress!: string | null;

  @ApiProperty({ type: String, nullable: true })
  userAgent!: string | null;

  @ApiProperty({
    description:
      'EU AI Act Art. 50(2) machine-readable AI-output marking — true when this action was performed by an in-product AI surface (actorType=AI, AgDR-LOCAL-0043).',
  })
  aiGenerated!: boolean;

  @ApiProperty({ description: 'Previous row hash — the chain link (AgDR-0136)' })
  prevHash!: string;

  @ApiProperty({ description: 'This row hash = sha256(prevHash + ":" + canonical(row))' })
  rowHash!: string;
}

export class ExportVerificationDto {
  @ApiProperty({ description: "Hash algorithm for the chain (always 'sha256')" })
  algorithm!: string;

  @ApiProperty({
    description: 'How to recompute each rowHash offline from the row + its prevHash',
  })
  rowHashFormula!: string;

  @ApiProperty({
    type: [String],
    description: 'The ordered canonical fields hashed per row (AgDR-0136 canonical form)',
  })
  canonicalFields!: string[];

  @ApiProperty({
    description: 'Whether the FULL server-side chain verified intact at export time (verifyChain).',
  })
  chainVerified!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'First broken row id, or null when the chain is intact.',
  })
  chainBrokenAtId!: number | null;
}

export class InspectionExportManifestDto {
  @ApiProperty({ description: "Bundle format id, e.g. 'ols-inspection-evidence-bundle/v1'" })
  format!: string;

  @ApiProperty({ type: Date })
  generatedAt!: Date;

  @ApiProperty({ description: 'Owning lab (AgDR-LOCAL-0038 org scope) the bundle is bounded to' })
  organizationId!: number;

  @ApiProperty({ description: 'Rows included in this bundle' })
  entryCount!: number;

  @ApiProperty({ description: 'Total rows matching the filters (≥ entryCount when truncated)' })
  totalMatched!: number;

  @ApiProperty({
    description: 'True when totalMatched exceeded the export cap and rows were dropped',
  })
  truncated!: boolean;

  @ApiProperty({ type: ExportVerificationDto })
  verification!: ExportVerificationDto;

  @ApiProperty({
    description: 'Non-certification + scope disclaimer (AgDR-LOCAL-0040 over-claim trip-wire)',
  })
  disclaimer!: string;
}

export class InspectionExportDto {
  @ApiProperty({ type: InspectionExportManifestDto })
  manifest!: InspectionExportManifestDto;

  @ApiProperty({ type: ReadinessScoreDto })
  readiness!: ReadinessScoreDto;

  @ApiProperty({ type: [ExportedAuditEntryDto] })
  entries!: ExportedAuditEntryDto[];
}
