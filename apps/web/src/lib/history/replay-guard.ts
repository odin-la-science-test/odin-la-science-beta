import { isRecord } from '@/lib/utils';

import { getModuleCommandPort } from './module-command-registry';
import type { ActionDescriptor } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// REPLAY GUARD — tier-B safety check (AgDR-0197 §3.B / §4)
//
// A persisted (cross-session) command may only be re-applied if the target
// entity's current server state still matches the command's expected state;
// otherwise a concurrent edit/deletion has drifted it and replaying the inverse
// would corrupt data. The drifted entry stays visible but view-only.
//
// Only UPDATE is field-guarded: its previousData/newData are full payloads, so a
// stale revert can clobber a concurrent change. CREATE/DELETE undo/redo are
// id-based restore/soft-delete (deletedAt toggles), which are idempotent and not
// the "stale inverse" hazard the rule targets.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Server fields that change on their own and must not count as drift.
 *
 * MAINTENANCE (AgDR-0197 §4): keep this in sync with backend auto-managed
 * fields. When the schema adds a new self-updating column (e.g. `deletedAt`,
 * `archivedAt`, `versionedAt`), add it here — otherwise the replay guard treats
 * it as a user edit and silently rejects valid undo/redo of persisted commands.
 * See fragments/checklists/undo-redo-and-history-command-log-capability.md.
 */
const VOLATILE_FIELDS = new Set(['createdAt', 'updatedAt', 'modifiedAt', 'version']);

/** Thrown when a persisted command's entity has drifted — replay is refused. */
export class StaleCommandError extends Error {
  constructor() {
    super('History command is stale: server state no longer matches');
    this.name = 'StaleCommandError';
  }
}

function matchesExpected(
  current: Record<string, unknown>,
  expected: Record<string, unknown>,
): boolean {
  return Object.keys(expected).every(
    (key) =>
      VOLATILE_FIELDS.has(key) || JSON.stringify(current[key]) === JSON.stringify(expected[key]),
  );
}

/**
 * Throws {@link StaleCommandError} if a persisted UPDATE command is unsafe to
 * replay in `direction`:
 *   - undo (revert to previousData) is safe only if the entity is still in newData.
 *   - redo (re-apply newData) is safe only if the entity is still in previousData.
 * Resolves (allows replay) for non-UPDATE commands and when no expected payload exists.
 */
export async function assertReplaySafe(
  descriptor: ActionDescriptor,
  direction: 'undo' | 'redo',
): Promise<void> {
  if (descriptor.actionType !== 'UPDATE') return;

  const expected = direction === 'undo' ? descriptor.newData : descriptor.previousData;
  if (!expected) return;

  // Fetch current state through the module's registered api (single source of the
  // REST path — AgDR-0231); no port (module hooks never imported) → cannot verify
  // → refuse rather than blind-replay.
  const port = getModuleCommandPort(descriptor.scope);
  if (!port) throw new StaleCommandError();

  let current: unknown;
  try {
    const res = await port.api.getById(descriptor.entityId);
    current = res.data;
  } catch {
    // Entity gone or unreachable → never blind-replay against it.
    throw new StaleCommandError();
  }

  if (!isRecord(current) || !matchesExpected(current, expected)) {
    throw new StaleCommandError();
  }
}
