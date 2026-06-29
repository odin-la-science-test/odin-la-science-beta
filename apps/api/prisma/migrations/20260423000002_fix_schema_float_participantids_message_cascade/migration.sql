-- agdr-skip-rule:expand-contract-isolation
-- Historical migration (pre-lint-gate, zero prod users): a deliberate hard type
-- swap (participantIds STRING→BIGINT[]) that cannot be retroactively split.

-- #105: Meeting.participantIds — STRING TEXT → BIGINT[] (proper array type, enforces integer values)
ALTER TABLE "meetings" DROP COLUMN "participantIds";
ALTER TABLE "meetings" ADD COLUMN "participantIds" BIGINT[] NOT NULL DEFAULT ARRAY[]::BIGINT[];

-- #106: Budget.totalAmount and BudgetExpense.amount — DOUBLE PRECISION → DECIMAL(12,2) (no floating-point rounding errors)
ALTER TABLE "budgets" ALTER COLUMN "totalAmount" TYPE DECIMAL(12,2);
ALTER TABLE "budget_expenses" ALTER COLUMN "amount" TYPE DECIMAL(12,2);

-- #107: Message.senderId — make nullable + SET NULL on user deletion (prevents message loss on user delete)
ALTER TABLE "messages" ALTER COLUMN "senderId" DROP NOT NULL;
ALTER TABLE "messages" DROP CONSTRAINT "messages_senderId_fkey";
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderId_fkey"
  FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
