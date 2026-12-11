-- Ruang Bicara (FS-10): extend the existing conversation tables instead of
-- creating a parallel speaking model. No audio is stored anywhere.

-- AlterTable
ALTER TABLE "TutorSession"
  ADD COLUMN "mode" TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN "scenarioId" TEXT,
  ADD COLUMN "level" TEXT,
  ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN "turnCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "durationMs" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "xpAwarded" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "summary" JSONB,
  ADD COLUMN "endedAt" TIMESTAMP(3),
  ADD COLUMN "lastTurnAt" TIMESTAMP(3),
  ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "TutorMessage"
  ADD COLUMN "reading" TEXT,
  ADD COLUMN "clientTurnId" TEXT,
  ADD COLUMN "audioMs" INTEGER,
  ADD COLUMN "ttsChars" INTEGER,
  ADD COLUMN "coach" JSONB,
  ADD COLUMN "model" TEXT,
  ADD COLUMN "promptVersion" TEXT,
  ADD COLUMN "tokensIn" INTEGER,
  ADD COLUMN "tokensOut" INTEGER,
  ADD COLUMN "latencyMs" INTEGER,
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'complete';

-- CreateIndex
CREATE UNIQUE INDEX "TutorMessage_sessionId_clientTurnId_key" ON "TutorMessage"("sessionId", "clientTurnId");

-- CreateIndex
CREATE INDEX "TutorSession_userId_createdAt_idx" ON "TutorSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "TutorSession_userId_status_idx" ON "TutorSession"("userId", "status");

-- CreateIndex
CREATE INDEX "TutorMessage_sessionId_createdAt_idx" ON "TutorMessage"("sessionId", "createdAt");
