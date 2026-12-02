-- Confirmação de inscrição, email de retorno e rascunho automático.
-- Assinantes existentes ficam com confirmedAt nulo de propósito:
-- só voltam a receber depois de responder ao email de retorno.
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "confirmedAt" TIMESTAMP(3);
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "returnEmailSentAt" TIMESTAMP(3);
DROP INDEX IF EXISTS "Subscriber_active_idx";
CREATE INDEX IF NOT EXISTS "Subscriber_active_confirmedAt_idx" ON "Subscriber"("active", "confirmedAt");

ALTER TABLE "News" ADD COLUMN IF NOT EXISTS "storyId" TEXT;
ALTER TABLE "News" ADD COLUMN IF NOT EXISTS "reviewNotes" TEXT;

ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "intro" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "generated" BOOLEAN NOT NULL DEFAULT false;
