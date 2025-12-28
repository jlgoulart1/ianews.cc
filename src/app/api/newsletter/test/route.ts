import { getResend } from "@/lib/resend";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { signUnsubscribeToken } from "@/lib/unsubscribe-token";
import { escapeHtml, sanitizeUrl } from "@/lib/validation";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // Rate limiting: 3 tentativas por minuto por IP (mais restritivo)
    const ip = getClientIP(request);
    const limiter = rateLimit(`test:${ip}`, { limit: 3, windowMs: 60000 });

    if (!limiter.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns segundos." },
        { status: 429 }
      );
    }

    // Verificar autenticação via header
    const authHeader = request.headers.get("authorization");
    const expectedToken = `Bearer ${process.env.ADMIN_SECRET}`;

    if (!process.env.ADMIN_SECRET || authHeader !== expectedToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 });
    }

    // Buscar notícias reais da última semana
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const news = await prisma.news.findMany({
      where: {
        publishedAt: { gte: oneWeekAgo },
      },
      orderBy: { publishedAt: "desc" },
      take: 10,
    });

    if (news.length === 0) {
      return NextResponse.json({ error: "Nenhuma notícia encontrada" }, { status: 400 });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!siteUrl) {
      throw new Error("NEXT_PUBLIC_SITE_URL não configurada");
    }

    const token = signUnsubscribeToken(email);
    const unsubscribeUrl = new URL("/unsubscribe", siteUrl);
    unsubscribeUrl.searchParams.set("token", token);

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Menlo, Monaco, 'Courier New', monospace; max-width: 600px; margin: 0 auto; padding: 0; background-color: #0f0f0a;">
  <div style="padding: 40px 24px; background-color: #0f0f0a;">

    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 1px solid #3d3820;">
      <h1 style="font-size: 28px; font-weight: bold; color: #ffd666; margin: 0 0 8px 0; letter-spacing: 4px;">
        ✉️ IA NEWS
      </h1>
      <p style="color: #a89870; font-size: 13px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">
        Seu resumo semanal de inteligência artificial
      </p>
    </div>

    <!-- Intro -->
    <div style="margin-bottom: 24px;">
      <p style="font-size: 15px; line-height: 1.7; color: #e8e0c8; margin: 0;">
        Confira as <strong style="color: #ffd666;">${news.length} principais notícias</strong> de IA desta semana.
      </p>
    </div>

    <div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>

    <!-- News Items -->
    ${news
      .map(
        (item, index) => `
    <div style="padding: 20px 0; ${index < news.length - 1 ? 'border-bottom: 1px solid #3d3820;' : ''}">
      <p style="color: #ffb000; font-size: 11px; margin: 0 0 8px 0; letter-spacing: 2px; font-weight: bold;">
        ${String(index + 1).padStart(2, '0')}
      </p>
      <p style="color: #a89870; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">
        ${escapeHtml(item.source)} · ${new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(item.publishedAt))}
      </p>
      <h2 style="font-size: 18px; margin: 0 0 12px 0; line-height: 1.4;">
        <a href="${sanitizeUrl(item.originalUrl)}" style="color: #ffd666; text-decoration: none;">${escapeHtml(item.title)}</a>
      </h2>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">${escapeHtml(item.summary)}</p>
      <a href="${sanitizeUrl(item.originalUrl)}" style="color: #ffb000; font-size: 13px; text-decoration: none; font-weight: 500;">
        Ler artigo original →
      </a>
    </div>
  `
      )
      .join("")}

    <div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>

    <!-- Curiosidade -->
    <div style="padding: 24px 0;">
      <h2 style="font-size: 18px; font-weight: bold; color: #ffd666; margin: 0 0 16px 0;">
        💡 Curiosidade
      </h2>
      <p style="color: #ffb000; font-size: 14px; font-weight: bold; margin: 0 0 12px 0;">
        Pré-treinamento, pós-treinamento e ajuste fino: qual a diferença?
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        Esses três conceitos são etapas fundamentais no desenvolvimento de modelos de IA:
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        <strong style="color: #ffd666;">Pré-treinamento</strong> é a fase inicial onde o modelo aprende padrões gerais a partir de enormes quantidades de dados. É como ensinar uma criança a ler milhões de livros — ela absorve vocabulário, gramática e conhecimento geral, mas ainda não sabe seguir instruções específicas.
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        <strong style="color: #ffd666;">Pós-treinamento</strong> (ou alignment) ensina o modelo a ser útil, seguro e seguir instruções humanas. É quando técnicas como RLHF são aplicadas para alinhar as respostas às expectativas dos usuários.
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        <strong style="color: #ffd666;">Ajuste fino</strong> (fine-tuning) é uma especialização para tarefas ou domínios específicos. Uma empresa pode ajustar um modelo com dados próprios para atendimento ao cliente, análise jurídica ou diagnósticos médicos.
      </p>
      <p style="color: #a89870; font-size: 13px; line-height: 1.6; margin: 0; font-style: italic;">
        Resumindo: pré-treinamento cria a base de conhecimento, pós-treinamento ensina a se comportar adequadamente, e ajuste fino especializa para um uso particular.
      </p>
    </div>

    <div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>

    <!-- Footer -->
    <div style="text-align: center; background-color: #1a1a12; padding: 30px; margin: 0 -24px -40px -24px;">
      <p style="color: #a89870; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">
        curadoria feita por humanos
      </p>
      <p style="color: #a89870; font-size: 11px; margin: 0 0 12px 0; opacity: 0.7;">
        Recebeu este email porque se inscreveu no IA News.
      </p>
      <a href="${unsubscribeUrl.toString()}" style="color: #a89870; font-size: 11px; text-decoration: underline;">
        Cancelar inscrição
      </a>
    </div>

  </div>
</body>
</html>
    `;

    const today = new Intl.DateTimeFormat("pt-BR", {
      day: "numeric",
      month: "long",
    }).format(new Date());

    const result = await getResend().emails.send({
      from: "IA News <newsletter@ianews.cc>",
      to: email,
      subject: `IA News - ${today}: ${news.length} notícias da semana`,
      html: htmlContent,
    });

    console.log("Resend result:", result);

    return NextResponse.json({ success: true, message: `Email de teste enviado para ${email}`, result });
  } catch (error) {
    console.error("Erro ao enviar email de teste:", error);
    return NextResponse.json(
      { error: "Erro ao enviar email de teste" },
      { status: 500 }
    );
  }
}
