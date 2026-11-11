-- Itens brutos coletados das fontes (fase 2.1 do plano mestre)
CREATE TABLE IF NOT EXISTS "RawItem" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "snippet" TEXT,
    "sourceName" TEXT NOT NULL,
    "sourceGroup" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'pt',
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RawItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "RawItem_url_key" ON "RawItem"("url");
CREATE INDEX IF NOT EXISTS "RawItem_publishedAt_idx" ON "RawItem"("publishedAt");
CREATE INDEX IF NOT EXISTS "RawItem_fetchedAt_idx" ON "RawItem"("fetchedAt");
