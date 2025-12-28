import { prisma } from "@/lib/prisma";
import { getResend } from "@/lib/resend";
import { signUnsubscribeToken } from "@/lib/unsubscribe-token";
import { escapeHtml, sanitizeUrl } from "@/lib/validation";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const querySecret = searchParams.get("secret");
    const authHeader = request.headers.get("authorization");
    const headerSecret = authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : null;
    const cronSecret = process.env.CRON_SECRET;

    const isVercelCron = request.headers.get("x-vercel-cron") === "1";
    const isAuthorized =
      isVercelCron ||
      (!!cronSecret &&
        (querySecret === cronSecret ||
          headerSecret === cronSecret ||
          request.headers.get("x-cron-secret") === cronSecret));

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Buscar notícias da última semana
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
      return NextResponse.json({ message: "Nenhuma notícia para enviar" });
    }

    // Buscar subscribers ativos
    const subscribers = await prisma.subscriber.findMany({
      where: { active: true },
      select: { email: true },
    });

    if (subscribers.length === 0) {
      return NextResponse.json({ message: "Nenhum subscriber ativo" });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!siteUrl) {
      throw new Error("NEXT_PUBLIC_SITE_URL não configurada");
    }

    const newsItemsHtml = news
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
      .join("");

    // Montar HTML do email - Estilo Retro Amber com alta legibilidade
    const renderHtml = (unsubscribeUrl: string) => `
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
  <title>IA News</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    * { box-sizing: border-box; }
    body, table, td, p, a, h1, h2 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-content { padding: 24px 16px !important; }
      .footer-content { padding: 24px 16px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #0f0f0a; font-family: Menlo, Monaco, 'Courier New', monospace;">
  <!-- Wrapper table for full-width background -->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #0f0f0a;">
    <tr>
      <td align="center" style="padding: 0;">
        <!-- Email container -->
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #0f0f0a;">
          <tr>
            <td class="email-content" style="padding: 40px 24px;">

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
    ${newsItemsHtml}

    <div style="border-top: 1px solid #3d3820; margin: 20px 0;"></div>

    <!-- No Meu Radar -->
    <div style="padding: 24px 0;">
      <h2 style="font-size: 18px; font-weight: bold; color: #ffd666; margin: 0 0 16px 0;">
        🔭 No Meu Radar
      </h2>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        <strong style="color: #ffd666;">Andrej Karpathy</strong>, ex-diretor de IA na Tesla e um dos nomes mais importantes no cenário mundial de inteligência artificial, postou um pensamento que gerou muita discussão no X.
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        Resumidamente, Karpathy afirmou que nunca se sentiu tão atrasado enquanto programador como agora, pois a tecnologia avança rapidamente. Ele disse que sente que poderia ser <strong style="color: #ffd666;">10x mais produtivo</strong> se parasse para estudar as recentes evoluções na área.
      </p>
      <p style="color: #e8e0c8; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
        A postagem gerou discussão, em que alguns usuários afirmaram que se um expert da área se sente assim, imagine os demais. Houve quem até atacasse Karpathy, acusando-lhe desconhecimento e falta de competência enquanto programador.
      </p>
      <p style="color: #a89870; font-size: 13px; line-height: 1.6; margin: 0; font-style: italic;">
        O fato é que IA é uma área em constante evolução e, para ficar atualizado, é necessário saber das notícias. Que bom que temos o ianews.cc, né? =D
      </p>
    </div>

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

            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td class="footer-content" style="text-align: center; background-color: #1a1a12; padding: 30px 24px;">
              <p style="color: #a89870; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px; font-family: Menlo, Monaco, 'Courier New', monospace;">
                curadoria feita por humanos
              </p>
              <p style="color: #a89870; font-size: 11px; margin: 0 0 12px 0; opacity: 0.7; font-family: Menlo, Monaco, 'Courier New', monospace;">
                Recebeu este email porque se inscreveu no IA News.
              </p>
              <a href="${unsubscribeUrl}" style="color: #a89870; font-size: 11px; text-decoration: underline; font-family: Menlo, Monaco, 'Courier New', monospace;">
                Cancelar inscrição
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const today = new Intl.DateTimeFormat("pt-BR", {
      day: "numeric",
      month: "long",
    }).format(new Date());

    const subject = `IA News - ${today}: ${news.length} notícias da semana`;

    const emails = subscribers.map((s) => s.email);

    // Enviar emails individualmente para proteger privacidade dos subscribers
    const emailPromises = emails.map((email) => {
      const token = signUnsubscribeToken(email);
      const unsubscribeUrl = new URL("/unsubscribe", siteUrl);
      unsubscribeUrl.searchParams.set("token", token);

      return getResend().emails.send({
        from: "IA News <newsletter@ianews.cc>",
        to: email,
        subject,
        html: renderHtml(unsubscribeUrl.toString()),
      });
    });

    await Promise.all(emailPromises);

    await prisma.newsletter.create({
      data: {
        subject,
        newsCount: news.length,
      },
    });

    return NextResponse.json({
      success: true,
      sent: emails.length,
      newsCount: news.length,
    });
  } catch (error) {
    console.error("Erro ao enviar newsletter:", error);
    return NextResponse.json(
      { error: "Erro ao enviar newsletter" },
      { status: 500 }
    );
  }
}
