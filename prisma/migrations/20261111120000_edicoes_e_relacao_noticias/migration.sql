-- Alinha as migrations com o schema.
-- As colunas de edição em "Newsletter" foram criadas em produção via `prisma db push`
-- e nunca tiveram migration. Tudo aqui é idempotente (IF NOT EXISTS), então roda
-- sem erro tanto em um banco novo quanto no banco de produção já alterado.

-- Newsletter: campos de edição
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "editionNumber" INTEGER;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'sent';
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "isPublished" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "scheduledFor" TIMESTAMP(3);
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "radarTitle" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "radarContent" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "curiosidadeTitle" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "curiosidadeContent" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Newsletter" ALTER COLUMN "sentAt" DROP NOT NULL;
ALTER TABLE "Newsletter" ALTER COLUMN "newsCount" SET DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS "Newsletter_editionNumber_key" ON "Newsletter"("editionNumber");
DROP INDEX IF EXISTS "Newsletter_status_idx";
CREATE INDEX IF NOT EXISTS "Newsletter_status_scheduledFor_idx" ON "Newsletter"("status", "scheduledFor");
CREATE INDEX IF NOT EXISTS "Newsletter_isPublished_idx" ON "Newsletter"("isPublished");

-- News: relação explícita com a edição
ALTER TABLE "News" ADD COLUMN IF NOT EXISTS "whyItMatters" TEXT;
ALTER TABLE "News" ADD COLUMN IF NOT EXISTS "newsletterId" TEXT;
ALTER TABLE "News" ADD COLUMN IF NOT EXISTS "position" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "News_newsletterId_position_idx" ON "News"("newsletterId", "position");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'News_newsletterId_fkey') THEN
    ALTER TABLE "News" ADD CONSTRAINT "News_newsletterId_fkey"
      FOREIGN KEY ("newsletterId") REFERENCES "Newsletter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
