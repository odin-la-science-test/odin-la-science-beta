// ═══════════════════════════════════════════════════════════════════════════
// FIELD PATCH (AgDR-LOCAL-0021 §3 / AgDR-0202 in-view editing)
//
// Adapts a module's optimistic `useUpdate()` mutation (createCrudHooks) into the
// unified `onPatch(item, fields)` view-mutation channel. The optimistic cache
// update + rollback + undo-log already live in `useOptimisticUpdate`
// (create-crud-hooks.ts) — its `updateCache` merges `{ ...item, ...data }`, so a
// single-field PATCH is already optimistic + reversible. This only reshapes the
// call site so a view (table cell, Kanban drag) can patch one field.
//
// Usage in a collection page config:
//   useFieldPatch: () => buildFieldPatch(useUpdateCulture())
// ═══════════════════════════════════════════════════════════════════════════

interface UpdateMutationLike<TUpdate> {
  mutate: (variables: { id: number; data: TUpdate }) => void;
}

/** Build the `(item, fields) => void` handler `onPatch`/`useFieldPatch` expects. */
export function buildFieldPatch<T extends { id: number }, TUpdate>(
  updateMutation: UpdateMutationLike<TUpdate>,
): (item: T, fields: Partial<T>) => void {
  // A single-field Partial<T> stands in for the full TUpdate DTO at the
  // optimistic-update boundary (the backend accepts partial updates); the
  // `as unknown as` bridge is the type-erasure escape, no rule suppression needed.
  return (item, fields) => {
    updateMutation.mutate({ id: item.id, data: fields as unknown as TUpdate });
  };
}
