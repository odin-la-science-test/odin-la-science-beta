import { z } from 'zod';

import { PhyloTreeDtoDrawingMode, PhyloTreeDtoMethod } from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY FORM SCHEMAS — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

export const phyloTreeFormSchema = z.object({
  name: z.string().min(1, 'phylogeny.validation.nameRequired'),
  method: z.enum(
    Object.values(PhyloTreeDtoMethod) as [PhyloTreeDtoMethod, ...PhyloTreeDtoMethod[]],
    {
      message: 'phylogeny.validation.methodRequired',
    },
  ),
  drawingMode: z
    .enum(
      Object.values(PhyloTreeDtoDrawingMode) as [
        PhyloTreeDtoDrawingMode,
        ...PhyloTreeDtoDrawingMode[],
      ],
    )
    .default('CONVENTIONAL'),
  description: z.string().default(''),
});

export type PhyloTreeFormData = z.infer<typeof phyloTreeFormSchema>;

const nullableNumber = z.preprocess(
  (val) =>
    val === null || val === undefined || (typeof val === 'number' && Number.isNaN(val))
      ? null
      : val,
  z.number().nullable().default(null),
);

export const phyloNodeFormSchema = z.object({
  label: z.string().default(''),
  parentNodeId: nullableNumber,
  branchLength: nullableNumber,
  linkedSpeciesModule: z.string().default(''),
  linkedSpeciesId: nullableNumber,
});

export type PhyloNodeFormData = z.infer<typeof phyloNodeFormSchema>;
