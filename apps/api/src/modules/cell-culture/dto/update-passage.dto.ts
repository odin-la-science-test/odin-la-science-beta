import { createZodDto } from 'nestjs-zod';

import { CreatePassageSchema } from './create-passage.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdatePassageSchema = CreatePassageSchema.partial();
export class UpdatePassageDto extends createZodDto(UpdatePassageSchema) {}
