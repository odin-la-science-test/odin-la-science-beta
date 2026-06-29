import type { AuditLog } from '@prisma/client';

// AgDR-LOCAL-0040 (#478) — shared inspection-evidence shapes. Kept in their own
// module so the PDF renderer (inspection-pdf.ts) can consume InspectionExportBundle
// without importing the service (which imports the renderer) — i.e. no import cycle
// (AgDR-0023 no-circular).

export interface ReadinessAxis {
  key: string;
  label: string;
  status: 'pass' | 'partial' | 'fail' | 'not_measured';
  score: number | null;
  clauseRefs: string[];
  detail: string;
}

export interface InspectionReadiness {
  score: number;
  computedAt: Date;
  axes: ReadinessAxis[];
  disclaimer: string;
}

export interface InspectionExportBundle {
  manifest: {
    format: string;
    generatedAt: Date;
    organizationId: number;
    entryCount: number;
    totalMatched: number;
    truncated: boolean;
    verification: {
      algorithm: string;
      rowHashFormula: string;
      canonicalFields: string[];
      chainVerified: boolean;
      chainBrokenAtId: number | null;
    };
    disclaimer: string;
  };
  readiness: InspectionReadiness;
  entries: AuditLog[];
}

// AgDR-LOCAL-0040 decision-point #2 (#487) — the C2PA / ISO 22144 Content
// Credential layer. Self-describing summary of the signed manifest emitted
// alongside the bytes (the manifest itself is embedded in the signed SVG).
// C2PA is the interoperability skin; the DURABLE root of trust stays the
// server-side AgDR-0136 hash chain + signed Merkle root (see the trip-wire).
export interface ContentCredentialSummary {
  // Our wrapper id for the carrier (the asset = an SVG evidence summary).
  format: string;
  // Lab-as-origin claim generator (EU AI Act Art. 50 — the lab is the origin
  // of the provenance chain for the exported record).
  claimGenerator: string;
  // 'development' = signed with the built-in C2PA test certificate (NOT anchored
  // to a production trust list — prod C2PA certs are AgDR-0105-gated and not yet
  // minted); 'production' = signed with the lab's configured ES256 cert/key.
  signerTrust: 'development' | 'production';
  algorithm: string;
  assertionLabels: string[];
  // The hard binding back to OLS's durable root of trust — the AgDR-0136 chain
  // head of the exported segment (a full signed Merkle root is a later slice).
  hardBinding: {
    type: string;
    algorithm: string;
    value: string | null;
  };
  // EU AI Act Art. 50(2) machine-readable AI-output disclosure for the bundle.
  aiDisclosure: {
    aiRowsPresent: boolean;
    aiRowCount: number;
  };
  generatedAt: Date;
  disclaimer: string;
}
