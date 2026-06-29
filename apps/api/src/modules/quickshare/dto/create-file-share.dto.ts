import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). IsDateString -> isoDateString helper.
export const CreateFileShareSchema = z.strictObject({
  title: z.string().max(255).optional(),
  maxDownloads: z.number().optional(),
  expiresAt: isoDateString.optional(),
  recipientEmail: z.email().max(255).optional(),
});

export class CreateFileShareDto extends createZodDto(CreateFileShareSchema) {}
