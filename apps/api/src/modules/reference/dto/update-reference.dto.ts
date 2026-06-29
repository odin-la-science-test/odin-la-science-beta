import { createZodDto } from 'nestjs-zod';

import { CreateReferenceSchema } from './create-reference.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateReferenceSchema = CreateReferenceSchema.partial();
export class UpdateReferenceDto extends createZodDto(UpdateReferenceSchema) {}
