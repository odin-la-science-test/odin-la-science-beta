import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  entityLinkControllerCreate,
  entityLinkControllerUpsertCanvasLayout,
  getEntityLinkControllerFindAllQueryKey,
  getEntityLinkControllerFindCanvasLayoutQueryKey,
  useEntityLinkControllerFindAll,
  useEntityLinkControllerFindCanvasLayout,
} from '@/api/generated/entity-links/entity-links';
import type { CreateEntityLinkDto, UpsertCanvasLayoutDto } from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// ENTITY-LINK HOOKS (AgDR-0232 / AgDR-LOCAL-0037) — the consumer surface over
// the orval-generated entity-links client. Service domain (api/hooks/types, no
// page) per the frontend CONVENTIONS "service domain" category. Same TanStack
// Query + generated-client pattern as the other features (notebook/hooks.ts) —
// never a hand-rolled fetch.
//
// Reads are the generated `useEntityLink*` query hooks re-exported as-is; writes
// (canvas-layout upsert, edge soft-delete) are mutations that invalidate the
// affected query keys so the graph re-renders with fresh server state.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Reads (generated query hooks, re-exported) ───

/** My entity-link edges (the whole owner-scoped set). */
export const useMyEntityLinks = useEntityLinkControllerFindAll;

/** My persisted node positions for a canvas key. */
export const useCanvasLayout = useEntityLinkControllerFindCanvasLayout;

// ─── Writes (mutations with query invalidation) ───

/**
 * Upsert one node position (per-user view state, AgDR-LOCAL-0037 §3). The graph
 * view debounces drags before calling this; on success it refreshes the canvas
 * layout query so a remount/other-device read reflects the durable position.
 */
export function useUpsertCanvasLayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertCanvasLayoutDto) => entityLinkControllerUpsertCanvasLayout(dto),
    onSuccess: (_data, dto) =>
      qc.invalidateQueries({
        queryKey: getEntityLinkControllerFindCanvasLayoutQueryKey(dto.canvasKey),
      }),
  });
}

/**
 * Create an edge between two `(entityType, entityId)` endpoints (AgDR-LOCAL-0037
 * §3/§4 — the both-endpoints CASL + RLS ability check is enforced server-side; an
 * edge on a SIGNED ELN entry is AuditLog-journaled, the signed record untouched).
 * Drawn from the graph view's `onConnect`. Invalidates the edge lists so the new
 * edge resolves to its server id on the next render.
 */
export function useCreateEntityLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateEntityLinkDto) => entityLinkControllerCreate(dto),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: getEntityLinkControllerFindAllQueryKey() }),
        qc.invalidateQueries({
          predicate: (q) =>
            typeof q.queryKey[0] === 'string' &&
            q.queryKey[0].startsWith('/api/v1/entity-links/by-entity/'),
        }),
      ]),
  });
}
