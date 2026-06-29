import { createZodDto } from 'nestjs-zod';

import { CreateCryoSampleSchema } from './create-cryo-sample.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateCryoSampleSchema = CreateCryoSampleSchema.partial();
export class UpdateCryoSampleDto extends createZodDto(UpdateCryoSampleSchema) {}
