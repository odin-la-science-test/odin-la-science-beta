import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { TicketCategory, TicketPriority } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enums re-exported from
// common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs — no inline
// literal duplication of the Prisma vocabulary.
export const CreateTicketSchema = z.strictObject({
  // .max(500) mirrors the `subject VarChar(500)` storage column (schema.prisma
  // SupportTicket): without it an oversized subject reached Postgres and surfaced
  // as a 500 instead of a 400 (#731). `description` is `@db.Text` (unbounded), so
  // it carries no length cap.
  subject: z.string().min(1).max(500).describe('Ticket subject'),
  description: z.string().optional(),
  category: z.enum(TicketCategory).optional(),
  priority: z.enum(TicketPriority).optional(),
});

export class CreateTicketDto extends createZodDto(CreateTicketSchema) {}
