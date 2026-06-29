import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { TicketStatus } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Status enum re-exported
// from common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs.
export const UpdateTicketStatusSchema = z.strictObject({
  status: z.enum(TicketStatus).describe('New status'),
});

export class UpdateTicketStatusDto extends createZodDto(UpdateTicketStatusSchema) {}
