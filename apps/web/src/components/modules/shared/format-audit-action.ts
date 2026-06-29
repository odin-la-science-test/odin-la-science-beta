import type { TFunction } from 'i18next';

// Deep-import the registry SINGLETON (not the '@/lib/module-registry' index,
// which transitively pulls every feature definition) so this shell-layer util
// stays clear of the components→features layer boundary (AgDR-0023) — the same
// pattern as use-global-search / create-collection-page.
import { registry } from '@/lib/module-registry/registry';

// ═══════════════════════════════════════════════════════════════════════════
// AUDIT-TRAIL ACTION FORMATTER (AgDR-LOCAL-0032 §3) — turn the raw dotted action
// `<canonicalSlug>.<verb>` (emitted by BaseCollectionService.recordActivity:
// `${entityType}.${action}`) into a human, i18n'd label, e.g. `note.create` →
// "Note created" / "Note · création".
//
// The entity display name is resolved from the module registry by its canonical
// LOCAL-0008 slug (`entitySlug ?? moduleKey`); the verb is translated from a
// FIXED key map (NOT a dynamic `t()` key — the i18n design bans those so a
// missing key can't ship silently, AgDR-LOCAL-0015). Anything that does not
// match `<known-slug>.<known-verb>` falls back to the raw action string.
// ═══════════════════════════════════════════════════════════════════════════

/** The verbs BaseCollectionService.recordActivity emits → their literal i18n keys. */
const VERB_KEYS = {
  create: 'entityActions.auditVerb.create',
  update: 'entityActions.auditVerb.update',
  delete: 'entityActions.auditVerb.delete',
  restore: 'entityActions.auditVerb.restore',
  batchDelete: 'entityActions.auditVerb.batchDelete',
  batchRestore: 'entityActions.auditVerb.batchRestore',
} as const;

/**
 * Format a raw audit action (`<canonicalSlug>.<verb>`) into a localized label.
 * Returns the raw `action` unchanged when it is not a recognised slug+verb pair.
 */
export function formatAuditAction(action: string, t: TFunction): string {
  const dot = action.lastIndexOf('.');
  if (dot <= 0 || dot === action.length - 1) return action;

  const slug = action.slice(0, dot);
  const verb = action.slice(dot + 1);

  const verbKey = (VERB_KEYS as Record<string, string>)[verb];
  if (!verbKey) return action; // unmapped verb → raw fallback

  const module = registry.getByEntitySlug(slug);
  if (!module) return action; // unmapped entity → raw fallback

  return t('entityActions.auditAction', {
    entity: t(module.translationKey),
    verb: t(verbKey),
  });
}
