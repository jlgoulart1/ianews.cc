import { prisma } from "@/lib/prisma";
import { fetchAllFeeds } from "@/lib/rss";
import { generateSummary } from "@/lib/gemini";
import { NextResponse } from "next/server";

export const maxDuration = 60; // Timeout de 60 segundos

export async function POST(request: Request) {
  try {
    // Verificar secret
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret");

    if (secret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Buscar todas as feeds
    const items = await fetchAllFeeds();

    // Filtrar apenas notícias das últimas 24 horas
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const recentItems = items.filter((item) => item.pubDate >= oneDayAgo);

    let added = 0;
    let skipped = 0;

    for (const item of recentItems) {
      // Verificar se já existe
      const existing = await prisma.news.findUnique({
        where: { originalUrl: item.link },
      });

      if (existing) {
        skipped++;
        continue;
      }

      // Gerar resumo com Claude
      const summary = await generateSummary(item.title, item.content);

      // Salvar no banco
      await prisma.news.create({
        data: {
          title: item.title,
          originalUrl: item.link,
          source: item.source,
          summary,
          publishedAt: item.pubDate,
        },
      });

      added++;
    }

    return NextResponse.json({
      success: true,
      fetched: items.length,
      recent: recentItems.length,
      added,
      skipped,
    });
  } catch (error) {
    console.error("Erro na agregação:", error);
    return NextResponse.json(
      { error: "Erro ao agregar notícias" },
      { status: 500 }
    );
  }
}

// Também aceitar GET para testes manuais
export async function GET(request: Request) {
  return POST(request);
}
