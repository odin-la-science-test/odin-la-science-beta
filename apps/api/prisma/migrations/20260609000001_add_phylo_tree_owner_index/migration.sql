-- Owner-scoped-index fitness guard (issue #166, generalising the StorageLocation
-- fix): PhyloTree is a top-level owner-scoped entity whose primary list/lookup
-- predicate is ownerId (phylogeny.service: findAllTrees/findTreeById/count all
-- filter on `{ ownerId, deletedAt }`), yet it lacked the @@index([ownerId]) every
-- peer owned model carries. Add it (+ the (ownerId, deletedAt) soft-delete pair).
CREATE INDEX "phylo_trees_ownerId_idx" ON "phylo_trees"("ownerId");
CREATE INDEX "phylo_trees_ownerId_deletedAt_idx" ON "phylo_trees"("ownerId", "deletedAt");
