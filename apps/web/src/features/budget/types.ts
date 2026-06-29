// ═══════════════════════════════════════════════════════════════════════════
// BUDGET TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// Aliases over the orval-generated DTOs, so a backend contract change surfaces
// as a TS error here and in every consumer (the AgDR-0080 fitness function).
// `Budget` now carries the computed spending stats (totalSpent / remainingAmount
// / expenseCount) and `categoryBudgetCaps` — the backend never returned them
// before (latent: budget spending was always blank), now mapped server-side.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  BudgetDto as Budget,
  BudgetExpenseDto as BudgetExpense,
  CreateBudgetExpenseDto as CreateBudgetExpenseRequest,
  CreateBudgetDto as CreateBudgetRequest,
  UpdateBudgetExpenseDto as UpdateBudgetExpenseRequest,
  UpdateBudgetDto as UpdateBudgetRequest,
} from '@/api/generated/schemas';
