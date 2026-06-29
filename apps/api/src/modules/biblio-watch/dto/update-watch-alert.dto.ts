import { createZodDto } from 'nestjs-zod';

import { CreateWatchAlertSchema } from './create-watch-alert.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateWatchAlertSchema = CreateWatchAlertSchema.partial();
export class UpdateWatchAlertDto extends createZodDto(UpdateWatchAlertSchema) {}
