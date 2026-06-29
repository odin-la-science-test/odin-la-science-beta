// ═══════════════════════════════════════════════════════════════════════════
// INSPECTION TYPES — derived from the truthful OpenAPI contract (AgDR-0080).
// AgDR-LOCAL-0040 (#478): the inspection-evidence surface projects the immutable
// AgDR-0136 audit log (audit-review) and the always-on readiness heuristic.
// ═══════════════════════════════════════════════════════════════════════════

import type { BadgeProps } from '@/components/modules/shared/badge';

export type {
  AuditEntryDto as AuditEntry,
  InspectionControllerAuditReviewParams as AuditReviewParams,
  InspectionExportDto as ExportBundle,
  InspectionControllerExportParams as ExportParams,
  ReadinessAxisDto as ReadinessAxis,
  ReadinessScoreDto as ReadinessScore,
} from '@/api/generated/schemas';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

// The closed readiness-axis status set (mirrors the backend `coverageStatus`).
// Typed `string` over the wire (the DTO does not narrow it), so the helpers below
// take `string` and fall back to the neutral case for an unknown value.
export type ReadinessStatus = 'pass' | 'partial' | 'fail' | 'not_measured';

/** Axis status → semantic Badge variant (single source of truth, AgDR-LOCAL-0040). */
export function readinessStatusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'pass':
      return 'success';
    case 'partial':
      return 'warning';
    case 'fail':
      return 'destructive';
    default:
      // not_measured + any unknown value → neutral, never flattering (over-claim trip-wire).
      return 'secondary';
  }
}

/** Axis status → i18n key (literal keys only — no interpolation, CONVENTIONS §3). */
export function readinessStatusLabelKey(status: string): string {
  switch (status) {
    case 'pass':
      return 'inspection.readiness.status.pass';
    case 'partial':
      return 'inspection.readiness.status.partial';
    case 'fail':
      return 'inspection.readiness.status.fail';
    default:
      return 'inspection.readiness.status.notMeasured';
  }
}

/** The fixed actor-type facets the audit-review filter offers (matches AuditService). */
export const ACTOR_TYPE_FACETS = ['human', 'AI', 'system', 'user', 'guest'] as const;
export type ActorTypeFacet = (typeof ACTOR_TYPE_FACETS)[number];

/** Actor-type → i18n key (exhaustive over the facet set; literal keys only). */
export function actorTypeLabelKey(actor: ActorTypeFacet): string {
  switch (actor) {
    case 'human':
      return 'inspection.audit.actor.human';
    case 'AI':
      return 'inspection.audit.actor.ai';
    case 'system':
      return 'inspection.audit.actor.system';
    case 'user':
      return 'inspection.audit.actor.user';
    case 'guest':
      return 'inspection.audit.actor.guest';
    default: {
      const _exhaustive: never = actor;
      return _exhaustive;
    }
  }
}
