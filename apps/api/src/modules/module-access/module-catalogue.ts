// Server-authoritative catalogue of public module keys.
//
// Single source of truth for the module keys the platform exposes, split by the
// AgDR-LOCAL-0007 access tiers. Consumed by:
//   - ModuleAccessController — to build the per-tier accessible-module lists;
//   - the AI `ask` egress filter (AgDR-LOCAL-0029) — `ALL_MODULE_KEYS` is the
//     public-catalogue allow-list bounding what may form LLM resolution context
//     (only public, commodity module metadata; never entity rows / other users'
//     data / proprietary curated catalogue).
//
// Keep this list in sync with the frontend module registry
// (apps/web/src/lib/module-registry); these are public, non-proprietary module
// identifiers, not curated reference data.

export const MUNIN_ATLAS_KEYS = ['bacteriology', 'mycology', 'virology'] as const;

// PRODUCT modules accessible to all authenticated (registered) users — any tier.
// Gating keysets carry ONLY `kind:'product'` keys (AgDR-0224 / AgDR-LOCAL-0030
// de-overload): a tier gate answers "is this a Pro feature?", which is only a
// meaningful question for a product. System / cross-cutting / shared-service
// surfaces are NOT here — see SYSTEM_AND_OVERLAY_KEYS.
export const HUGIN_LAB_COMMON_KEYS = [
  'biblio-watch',
  'biotools',
  'buffer-calc',
  'calendar',
  'contact',
  'mail',
  'meeting',
  'messaging',
  'note',
  'pdf-toolkit',
  'quickshare',
  'reference',
  'reservation',
  'support',
  'video-call',
] as const;

// PRO-tier lab tools (gated by effectiveAccessTier, AgDR-LOCAL-0007)
export const HUGIN_LAB_PROFESSIONAL_KEYS = [
  'budget',
  'cell-count',
  'cell-culture',
  'equipment',
  'inventory',
  'microplate',
  'notebook',
  'oos-alert',
  'organization',
  'phylogeny',
  'project',
  'sop',
  'storage-location',
  'supplier',
  'validation',
] as const;

// Non-gated surfaces (AgDR-0224 / AgDR-LOCAL-0030): `kind:'system'` (notification,
// history), `kind:'cross-cutting'` (annotation, signet, favorites, collection,
// archive — LOCAL-0008 overlays), `kind:'shared-service'` (file-storage). These
// are NEVER tier-gated (not "Pro features"); they are granted to every
// authenticated user unconditionally. They remain public module identifiers, so
// they still participate in the AI-egress allow-list and the registry↔catalogue
// parity check (run-modulekey-catalogue-sync) — the de-overload separates the
// *gating* concern from *membership*, it does not drop these keys.
export const SYSTEM_AND_OVERLAY_KEYS = [
  'annotation',
  'archive',
  'collection',
  'favorites',
  'history',
  'inspection',
  'notification',
  'signet',
  'file-storage',
] as const;

// The full public module catalogue (all kinds). Server-authoritative allow-list
// for the AI `ask` egress filter (AgDR-LOCAL-0029) — decoupled from the gating
// keysets so narrowing the gate to products never silently shrinks egress.
export const ALL_MODULE_KEYS: ReadonlySet<string> = new Set<string>([
  ...MUNIN_ATLAS_KEYS,
  ...HUGIN_LAB_COMMON_KEYS,
  ...HUGIN_LAB_PROFESSIONAL_KEYS,
  ...SYSTEM_AND_OVERLAY_KEYS,
]);
