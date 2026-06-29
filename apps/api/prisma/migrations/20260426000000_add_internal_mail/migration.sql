-- CreateTable
CREATE TABLE "internal_mail_threads" (
    "id" BIGSERIAL NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "internal_mail_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_mails" (
    "id" BIGSERIAL NOT NULL,
    "threadId" BIGINT NOT NULL,
    "senderId" BIGINT NOT NULL,
    "body" TEXT NOT NULL,
    "replyToId" BIGINT,
    "senderDeletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "internal_mails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_mail_recipients" (
    "id" BIGSERIAL NOT NULL,
    "mailId" BIGINT NOT NULL,
    "recipientId" BIGINT NOT NULL,
    "readAt" TIMESTAMPTZ,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "internal_mail_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_mail_attachments" (
    "id" BIGSERIAL NOT NULL,
    "mailId" BIGINT NOT NULL,
    "originalFilename" VARCHAR(500) NOT NULL,
    "storedFilename" VARCHAR(500) NOT NULL,
    "mimeType" VARCHAR(255) NOT NULL,
    "size" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "internal_mail_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "internal_mails_threadId_idx" ON "internal_mails"("threadId");

-- CreateIndex
CREATE INDEX "internal_mails_senderId_idx" ON "internal_mails"("senderId");

-- CreateIndex
CREATE UNIQUE INDEX "internal_mail_recipients_mailId_recipientId_key" ON "internal_mail_recipients"("mailId", "recipientId");

-- CreateIndex
CREATE INDEX "internal_mail_recipients_recipientId_idx" ON "internal_mail_recipients"("recipientId");

-- CreateIndex
CREATE INDEX "internal_mail_recipients_recipientId_deletedAt_idx" ON "internal_mail_recipients"("recipientId", "deletedAt");

-- CreateIndex
CREATE INDEX "internal_mail_attachments_mailId_idx" ON "internal_mail_attachments"("mailId");

-- AddForeignKey
ALTER TABLE "internal_mails" ADD CONSTRAINT "internal_mails_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "internal_mail_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_mails" ADD CONSTRAINT "internal_mails_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "internal_mails"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_mail_recipients" ADD CONSTRAINT "internal_mail_recipients_mailId_fkey" FOREIGN KEY ("mailId") REFERENCES "internal_mails"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_mail_attachments" ADD CONSTRAINT "internal_mail_attachments_mailId_fkey" FOREIGN KEY ("mailId") REFERENCES "internal_mails"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_mails" ADD CONSTRAINT "internal_mails_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal_mail_recipients" ADD CONSTRAINT "internal_mail_recipients_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
