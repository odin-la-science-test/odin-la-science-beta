import { createZodDto } from 'nestjs-zod';

import { CreateWellSchema } from './create-well.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateWellSchema = CreateWellSchema.partial();
export class UpdateWellDto extends createZodDto(UpdateWellSchema) {}
