-- Perfil, boas-vindas e indicação
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "welcomeSentAt" TIMESTAMP(3);
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "role" TEXT;
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "sector" TEXT;
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "referralCode" TEXT;
ALTER TABLE "Subscriber" ADD COLUMN IF NOT EXISTS "referredById" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Subscriber_referralCode_key" ON "Subscriber"("referralCode");
CREATE INDEX IF NOT EXISTS "Subscriber_referredById_idx" ON "Subscriber"("referredById");
DO $$ BEGIN
  ALTER TABLE "Subscriber" ADD CONSTRAINT "Subscriber_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "Subscriber"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Blocos comerciais da edição
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "toolName" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "toolText" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "toolUrl" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "toolAffiliate" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "sponsorName" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "sponsorText" TEXT;
ALTER TABLE "Newsletter" ADD COLUMN IF NOT EXISTS "sponsorUrl" TEXT;

-- Registro de envio por assinante
CREATE TABLE IF NOT EXISTS "Delivery" (
    "id" TEXT NOT NULL,
    "newsletterId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "resendId" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "bouncedAt" TIMESTAMP(3),
    "complainedAt" TIMESTAMP(3),
    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Delivery_resendId_key" ON "Delivery"("resendId");
CREATE UNIQUE INDEX IF NOT EXISTS "Delivery_newsletterId_email_key" ON "Delivery"("newsletterId", "email");
DO $$ BEGIN
  ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_newsletterId_fkey" FOREIGN KEY ("newsletterId") REFERENCES "Newsletter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Click" (
    "id" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Click_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Click_deliveryId_url_key" ON "Click"("deliveryId", "url");
DO $$ BEGIN
  ALTER TABLE "Click" ADD CONSTRAINT "Click_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Limite de requisições persistente
CREATE TABLE IF NOT EXISTS "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "resetAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
CREATE INDEX IF NOT EXISTS "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");
