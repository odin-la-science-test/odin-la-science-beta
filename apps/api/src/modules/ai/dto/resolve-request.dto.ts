import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0217 — Cmd+K `ask` resolution layer. The frontend sends the user's
// natural-language query plus the commands/providers the CURRENT user is
// authorized for (already filtered client-side, re-enforced on execution).
// The model maps the query onto ONE declared command, or answers/clarifies.
export const ResolveItemSchema = z.strictObject({
  id: z.string().min(1).max(200),
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
});

export const ResolveRequestSchema = z.strictObject({
  query: z.string().min(1).max(2_000),
  // The authorized command/provider catalogue to resolve against.
  items: z.array(ResolveItemSchema).min(1).max(200),
  language: z.string().max(10).optional(),
});

export class ResolveRequestDto extends createZodDto(ResolveRequestSchema) {}
