// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY TYPES - Domain types for phylogenetic trees
// ═══════════════════════════════════════════════════════════════════════════

import type { PhyloTreeDtoDrawingMode, PhyloTreeDtoMethod } from '@/api/generated/schemas';

// Backend Prisma enums sourced from the generated contract (AgDR-0080), never
// re-typed by hand. The getPhylo*LabelKey switches guard label coverage at compile time.
export type PhyloMethod = PhyloTreeDtoMethod;
export type PhyloDrawingMode = PhyloTreeDtoDrawingMode;

export function getPhyloMethodLabelKey(method: PhyloMethod): string {
  switch (method) {
    case 'NJ':
      return 'phylogeny.method.NJ';
    case 'UPGMA':
      return 'phylogeny.method.UPGMA';
    case 'ML':
      return 'phylogeny.method.ML';
    default: {
      const _exhaustive: never = method;
      return _exhaustive;
    }
  }
}

export function getPhyloDrawingModeLabelKey(mode: PhyloDrawingMode): string {
  switch (mode) {
    case 'CONVENTIONAL':
      return 'phylogeny.drawingMode.CONVENTIONAL';
    case 'CLADOGRAM':
      return 'phylogeny.drawingMode.CLADOGRAM';
    case 'PHENOGRAM':
      return 'phylogeny.drawingMode.PHENOGRAM';
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreatePhyloNodeDto as CreatePhyloNodeRequest,
  CreatePhyloTreeDto as CreatePhyloTreeRequest,
  PhyloNodeDto as PhyloNode,
  PhyloTreeDto as PhyloTree,
  UpdatePhyloNodeDto as UpdatePhyloNodeRequest,
  UpdatePhyloTreeDto as UpdatePhyloTreeRequest,
} from '@/api/generated/schemas';
