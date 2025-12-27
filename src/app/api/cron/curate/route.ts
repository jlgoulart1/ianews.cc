import { prisma } from "@/lib/prisma";
import { searchLatestNews } from "@/lib/gemini";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret");

    if (secret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Buscar notícias usando Gemini + Google Search
    const news = await searchLatestNews();

    if (news.length === 0) {
      return NextResponse.json({ message: "Nenhuma notícia encontrada" });
    }

    let added = 0;
    let skipped = 0;

    for (const item of news) {
      // Verificar se já existe
      const existing = await prisma.news.findUnique({
        where: { originalUrl: item.url },
      });

      if (existing) {
        skipped++;
        continue;
      }

      // Salvar no banco
      await prisma.news.create({
        data: {
          title: item.title,
          originalUrl: item.url,
          source: item.source,
          summary: item.summary,
          category: item.category,
          publishedAt: new Date(item.date),
        },
      });

      added++;
    }

    return NextResponse.json({
      success: true,
      found: news.length,
      added,
      skipped,
    });
  } catch (error) {
    console.error("Erro na curadoria:", error);
    return NextResponse.json(
      { error: "Erro ao fazer curadoria" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return POST(request);
}
