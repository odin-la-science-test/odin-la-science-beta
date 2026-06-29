import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). IsPositive -> .positive();
// IsDateString -> isoDateString helper.
export const CreateBudgetExpenseSchema = z.strictObject({
  amount: z.number().positive().describe('Expense amount'),
  category: z.string().min(1).max(100).describe('Category'),
  description: z.string().min(1).max(500).describe('Description'),
  date: isoDateString.describe('Expense date'),
  linkedItemId: z.number().optional(),
  notes: z.string().optional(),
});

export class CreateBudgetExpenseDto extends createZodDto(CreateBudgetExpenseSchema) {}
