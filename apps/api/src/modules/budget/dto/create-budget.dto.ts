import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). IsPositive -> .positive();
// categoryBudgetCaps (@IsObject, typed Record<string,number>) -> z.record.
export const CreateBudgetSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Budget name'),
  // Bounded to the Decimal(12,2) column capacity so an over-cap value is a 422,
  // not an unhandled DB-level 5xx (CONVENTIONS.md §DTOs positive-validation).
  totalAmount: z.number().positive().max(9_999_999_999.99).describe('Total amount'),
  currency: z.string().max(10).optional(),
  period: z.string().max(50).optional(),
  description: z.string().optional(),
  linkedProjectId: z.int().optional(),
  categoryBudgetCaps: z.record(z.string(), z.number()).optional(),
  collectionId: z.int().optional(),
});

export class CreateBudgetDto extends createZodDto(CreateBudgetSchema) {}
