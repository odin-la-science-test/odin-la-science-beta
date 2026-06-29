import { createZodDto } from 'nestjs-zod';

import { CreateProjectSchema } from './create-project.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateProjectSchema = CreateProjectSchema.partial();
export class UpdateProjectDto extends createZodDto(UpdateProjectSchema) {}
