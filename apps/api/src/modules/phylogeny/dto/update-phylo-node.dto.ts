import { createZodDto } from 'nestjs-zod';

import { CreatePhyloNodeSchema } from './create-phylo-node.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdatePhyloNodeSchema = CreatePhyloNodeSchema.partial();
export class UpdatePhyloNodeDto extends createZodDto(UpdatePhyloNodeSchema) {}
