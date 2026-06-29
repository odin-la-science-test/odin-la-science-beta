import { createZodDto } from 'nestjs-zod';

import { CreateCellCultureSchema } from './create-cell-culture.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateCellCultureSchema = CreateCellCultureSchema.partial();
export class UpdateCellCultureDto extends createZodDto(UpdateCellCultureSchema) {}
