import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export enum PhyloMethodDto {
  NJ = 'NJ',
  UPGMA = 'UPGMA',
  ML = 'ML',
}

export enum PhyloDrawingModeDto {
  CONVENTIONAL = 'CONVENTIONAL',
  CLADOGRAM = 'CLADOGRAM',
  PHENOGRAM = 'PHENOGRAM',
}

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsEnum(NativeEnum)` →
// z.enum(NativeEnum); the TS enums above are preserved (imported elsewhere).
export const CreatePhyloTreeSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Phylogenetic tree name'),
  method: z.enum(PhyloMethodDto).describe('Construction method'),
  drawingMode: z.enum(PhyloDrawingModeDto).optional(),
  description: z.string().optional(),
});

export class CreatePhyloTreeDto extends createZodDto(CreatePhyloTreeSchema) {}
