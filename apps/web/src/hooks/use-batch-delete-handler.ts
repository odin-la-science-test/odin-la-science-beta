import { useCallback } from 'react';

/**
 * Adapt a crud batch-delete mutation hook (`crud.useBatchDelete`) into the
 * `(ids: Set) => void` selection handler `createCollectionPage`'s `useBatchDelete`
 * expects — so every `kind:'product'` module wires bulk delete with one line
 * instead of a copy-pasted wrapper (AgDR-LOCAL-0032).
 */
export function makeBatchDeleteHandler(
  useBatchDeleteMutation: () => { mutate: (ids: number[]) => void },
): () => (ids: Set<string | number>) => void {
  return function useBatchDeleteHandler() {
    const mutation = useBatchDeleteMutation();
    return useCallback(
      (ids: Set<string | number>) => {
        mutation.mutate([...ids].map(Number));
      },
      [mutation],
    );
  };
}
