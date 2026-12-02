-- Histórias e auditoria do pipeline (pacote B do plano de implementação)
CREATE TABLE IF NOT EXISTS "Story" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "headline" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "company" TEXT,
    "relevance" INTEGER NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "sourceCount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'candidate',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Story_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Story_day_score_idx" ON "Story"("day", "score");

CREATE TABLE IF NOT EXISTS "PipelineRun" (
    "id" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "itemsIn" INTEGER NOT NULL DEFAULT 0,
    "itemsOut" INTEGER NOT NULL DEFAULT 0,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "costUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "error" TEXT,

    CONSTRAINT "PipelineRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PipelineRun_stage_startedAt_idx" ON "PipelineRun"("stage", "startedAt");

ALTER TABLE "RawItem" ADD COLUMN IF NOT EXISTS "storyId" TEXT;
CREATE INDEX IF NOT EXISTS "RawItem_storyId_idx" ON "RawItem"("storyId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RawItem_storyId_fkey') THEN
    ALTER TABLE "RawItem" ADD CONSTRAINT "RawItem_storyId_fkey"
      FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
