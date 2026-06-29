import { createZodDto } from 'nestjs-zod';

import { CreatePhyloTreeSchema } from './create-phylo-tree.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdatePhyloTreeSchema = CreatePhyloTreeSchema.partial();
export class UpdatePhyloTreeDto extends createZodDto(UpdatePhyloTreeSchema) {}
