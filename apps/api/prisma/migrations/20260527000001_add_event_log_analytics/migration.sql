-- Product-analytics event store (AgDR-0149): append-only domain-event log
-- written via the NestJS transactional outbox (AnalyticsService.emit), read by
-- Metabase. Single-tenant (no tenant_id); not hash-chained like audit_log.

-- CreateTable
CREATE TABLE "event_log" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "actor_id" BIGINT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "occurred_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "event_log_name_occurred_at_idx" ON "event_log"("name", "occurred_at");

-- CreateIndex
CREATE INDEX "event_log_occurred_at_idx" ON "event_log"("occurred_at");
