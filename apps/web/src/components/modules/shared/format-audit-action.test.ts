import { describe, expect, it, vi } from 'vitest';

import type { ModuleDefinition } from '@/lib/module-registry';
import { registry } from '@/lib/module-registry/registry';

import { formatAuditAction } from './format-audit-action';

// register() calls i18n.exists() in DEV — stub it so it never warns/throws.
vi.mock('@/i18n', () => ({ default: { exists: () => true } }));

// A `t` stub that resolves our two pattern keys + echoes any module/verb key,
// mirroring how react-i18next would interpolate `{{entity}} {{verb}}`.
const t = ((key: string, opts?: Record<string, unknown>) => {
  if (key === 'entityActions.auditAction') return `${String(opts?.entity)} ${String(opts?.verb)}`;
  if (key === 'entityActions.auditVerb.create') return 'created';
  if (key === 'entityActions.auditVerb.delete') return 'deleted';
  if (key === 'audit-note.title') return 'Note';
  return key;
}) as unknown as Parameters<typeof formatAuditAction>[1];

function register(overrides: Partial<ModuleDefinition>): void {
  registry.register({
    id: 'audit-note',
    moduleKey: 'audit-note',
    translationKey: 'audit-note.title',
    icon: 'flask-conical',
    accentColor: '250 60% 50%',
    platform: 'lab',
    kind: 'product',
    route: { path: 'lab/audit-note' },
    ...overrides,
  } as unknown as ModuleDefinition);
}

describe('formatAuditAction (AgDR-LOCAL-0032 §3)', () => {
  it('formats <slug>.<verb> via the entity name + translated verb', () => {
    register({ id: 'audit-note', moduleKey: 'audit-note' }); // entitySlug defaults to moduleKey
    expect(formatAuditAction('audit-note.create', t)).toBe('Note created');
    expect(formatAuditAction('audit-note.delete', t)).toBe('Note deleted');
  });

  it('falls back to the raw action for an unknown verb', () => {
    expect(formatAuditAction('audit-note.frobnicate', t)).toBe('audit-note.frobnicate');
  });

  it('falls back to the raw action for an unknown entity slug', () => {
    expect(formatAuditAction('does-not-exist.create', t)).toBe('does-not-exist.create');
  });

  it('falls back to the raw action for a malformed (non-dotted) action', () => {
    expect(formatAuditAction('createdsomething', t)).toBe('createdsomething');
    expect(formatAuditAction('trailing.', t)).toBe('trailing.');
  });
});
