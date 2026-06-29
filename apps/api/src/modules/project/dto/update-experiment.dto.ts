import { createZodDto } from 'nestjs-zod';

import { CreateExperimentSchema } from './create-experiment.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateExperimentSchema = CreateExperimentSchema.partial();
export class UpdateExperimentDto extends createZodDto(UpdateExperimentSchema) {}
