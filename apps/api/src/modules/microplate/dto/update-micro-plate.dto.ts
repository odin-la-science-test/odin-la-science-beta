import { createZodDto } from 'nestjs-zod';

import { CreateMicroPlateSchema } from './create-micro-plate.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateMicroPlateSchema = CreateMicroPlateSchema.partial();
export class UpdateMicroPlateDto extends createZodDto(UpdateMicroPlateSchema) {}
