import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). All fields optional;
// `strictObject` reproduces the production pipe's forbidNonWhitelisted.
export const CreatePhyloNodeSchema = z.strictObject({
  label: z.string().max(255).optional(),
  parentNodeId: z.number().optional(),
  branchLength: z.number().optional(),
  linkedSpeciesModule: z.string().max(50).optional(),
  linkedSpeciesId: z.number().optional(),
});

export class CreatePhyloNodeDto extends createZodDto(CreatePhyloNodeSchema) {}
