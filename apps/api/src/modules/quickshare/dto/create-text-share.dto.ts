import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). IsDateString -> isoDateString helper.
export const CreateTextShareSchema = z.strictObject({
  title: z.string().max(255).optional(),
  textContent: z.string().min(1).describe('Text content'),
  maxDownloads: z.number().nullish(),
  expiresAt: isoDateString.nullish(),
  recipientEmail: z.email().max(255).optional(),
});

export class CreateTextShareDto extends createZodDto(CreateTextShareSchema) {}
