import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enums re-exported from
// common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs.
export const UpdateTicketSchema = z.strictObject({
  // .max(500) mirrors the `subject VarChar(500)` storage column (schema.prisma
  // SupportTicket), same cap as CreateTicketSchema (#731).
  subject: z.string().max(500).optional(),
  description: z.string().optional(),
  category: z.enum(TicketCategory).optional(),
  priority: z.enum(TicketPriority).optional(),
});

export class UpdateTicketDto extends createZodDto(UpdateTicketSchema) {}
