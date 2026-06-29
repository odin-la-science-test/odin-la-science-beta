-- CreateTable: user_favorites
CREATE TABLE "user_favorites" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "entityType" VARCHAR(100) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_favorites_pkey" PRIMARY KEY ("id")
);

-- CreateTable: user_progress
CREATE TABLE "user_progress" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "lastVisitDate" TIMESTAMPTZ,
    "entitiesCreated" INTEGER NOT NULL DEFAULT 0,
    "identificationsRun" INTEGER NOT NULL DEFAULT 0,
    "entitiesByModule" JSONB NOT NULL DEFAULT '{}',
    "modulesVisited" JSONB NOT NULL DEFAULT '[]',
    "unlockedBadges" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable: history_entries
CREATE TABLE "history_entries" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "module" VARCHAR(100) NOT NULL,
    "entityType" VARCHAR(100) NOT NULL,
    "entityId" VARCHAR(50) NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "history_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable: user_presence
CREATE TABLE "user_presence" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "lastSeen" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_presence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_favorites_userId_idx" ON "user_favorites"("userId");
CREATE UNIQUE INDEX "user_favorites_userId_entityType_entityId_key" ON "user_favorites"("userId", "entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "user_progress_userId_key" ON "user_progress"("userId");

-- CreateIndex
CREATE INDEX "history_entries_userId_idx" ON "history_entries"("userId");
CREATE INDEX "history_entries_userId_module_idx" ON "history_entries"("userId", "module");

-- CreateIndex
CREATE UNIQUE INDEX "user_presence_userId_key" ON "user_presence"("userId");

-- AddForeignKey
ALTER TABLE "user_favorites" ADD CONSTRAINT "user_favorites_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_progress" ADD CONSTRAINT "user_progress_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_presence" ADD CONSTRAINT "user_presence_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
