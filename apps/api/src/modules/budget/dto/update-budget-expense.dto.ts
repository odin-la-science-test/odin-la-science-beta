import { createZodDto } from 'nestjs-zod';

import { CreateBudgetExpenseSchema } from './create-budget-expense.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateBudgetExpenseSchema = CreateBudgetExpenseSchema.partial();
export class UpdateBudgetExpenseDto extends createZodDto(UpdateBudgetExpenseSchema) {}
