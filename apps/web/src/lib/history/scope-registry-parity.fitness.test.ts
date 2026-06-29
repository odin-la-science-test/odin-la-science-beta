import { describe, expect, it } from 'vitest';

import { registry } from '@/lib/module-registry';

import { listModuleCommandScopes } from './module-command-registry';

// ═══════════════════════════════════════════════════════════════════════════
// SCOPE ↔ REGISTRY PARITY — AgDR-0231 §2/§4 build-time guard
//
// The undo/redo bug this fixes: a command was recorded under the REST slug
// ('inventory-items') while Ctrl+Z and the history panel resolve the active
// route's REGISTRY id ('inventory') — so the log filled but nothing ever read it
// (a silent no-op). AgDR-0231 §2 mandates one canonical identifier, derived from
// the registry, write AND read; §4 makes it a build-time fitness check, with the
// corollary that "a guard exists but nothing runs it" must be impossible.
//
// This test eager-imports every feature's hooks so each createCrudHooks() (and
// the bespoke storage module) registers its command port, then asserts every
// recording scope is a real registry module id. A future module that records
// under a slug ≠ its registry id fails the build here, not silently at runtime.
// ═══════════════════════════════════════════════════════════════════════════

// Importing `@/lib/module-registry` registers every module definition; this glob
// imports every hooks module so their top-level createCrudHooks/registerModule
// CommandPort calls run and populate the command-port registry.
import.meta.glob('../../features/*/hooks.ts', { eager: true });

describe('undo/redo scope ↔ registry parity (AgDR-0231 §2/§4)', () => {
  it('registers at least the generated CRUD modules plus bespoke storage', () => {
    expect(listModuleCommandScopes().length).toBeGreaterThanOrEqual(26);
  });

  it('every recorded command scope is a canonical registry module id', () => {
    const orphans = listModuleCommandScopes().filter((scope) => !registry.getById(scope));
    expect(orphans).toEqual([]);
  });
});
