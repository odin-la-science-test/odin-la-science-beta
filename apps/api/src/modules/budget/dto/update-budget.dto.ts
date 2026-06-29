import { createZodDto } from 'nestjs-zod';

import { CreateBudgetSchema } from './create-budget.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateBudgetSchema = CreateBudgetSchema.partial();
export class UpdateBudgetDto extends createZodDto(UpdateBudgetSchema) {}
