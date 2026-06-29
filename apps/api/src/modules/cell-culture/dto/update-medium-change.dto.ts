import { createZodDto } from 'nestjs-zod';

import { CreateMediumChangeSchema } from './create-medium-change.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateMediumChangeSchema = CreateMediumChangeSchema.partial();
export class UpdateMediumChangeDto extends createZodDto(UpdateMediumChangeSchema) {}
