import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET FORM SCHEMAS — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

// AgDR-0241 pattern 2 (no raw internal representations): category budget caps are
// edited as a structured list of {category, amount} rows, NOT a raw-JSON textarea.
// Each row is validated client-side; the editor serializes the rows to the backend
// `Record<string, number>` shape at submit time. An empty `category` marks a blank
// row that is dropped on submit (so a partially-filled trailing row never errors).
const categoryCapRowSchema = z.object({
  category: z.string().default(''),
  amount: z.number().nonnegative('budget.validation.capAmountNonNegative').default(0),
});

export type CategoryCapRow = z.infer<typeof categoryCapRowSchema>;

export const budgetFormSchema = z.object({
  name: z.string().min(1, 'budget.validation.nameRequired'),
  totalAmount: z.number().positive('budget.validation.amountPositive'),
  currency: z.string().default('EUR'),
  period: z.string().default(''),
  description: z.string().default(''),
  linkedProjectId: z.number().optional(),
  categoryBudgetCaps: z.array(categoryCapRowSchema).default([]),
});

export type BudgetFormData = z.infer<typeof budgetFormSchema>;

export const expenseFormSchema = z.object({
  amount: z.number().positive('budget.expense.validation.amountPositive'),
  category: z.string().min(1, 'budget.expense.validation.categoryRequired'),
  description: z.string().min(1, 'budget.expense.validation.descriptionRequired'),
  date: z.string().min(1, 'budget.expense.validation.dateRequired'),
  linkedItemId: z.number().optional(),
  notes: z.string().default(''),
});

export type ExpenseFormData = z.infer<typeof expenseFormSchema>;
