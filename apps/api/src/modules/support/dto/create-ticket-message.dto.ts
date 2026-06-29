import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateTicketMessageSchema = z.strictObject({
  content: z.string().min(1).describe('Message content'),
});

export class CreateTicketMessageDto extends createZodDto(CreateTicketMessageSchema) {}
