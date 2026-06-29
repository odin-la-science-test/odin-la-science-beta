import { createZodDto } from 'nestjs-zod';

import { CreateMilestoneSchema } from './create-milestone.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateMilestoneSchema = CreateMilestoneSchema.partial();
export class UpdateMilestoneDto extends createZodDto(UpdateMilestoneSchema) {}
