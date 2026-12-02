import { NextResponse } from "next/server";
import { getResend } from "@/lib/resend";
import { isValidEmail, escapeHtml } from "@/lib/validation";
import { rateLimit, getClientIP } from "@/lib/rate-limit";

const FALLBACK_FEEDBACK_EMAIL = "ianews.cc@gmail.com";
const MAX_MESSAGE_LENGTH = 5000;
const MAX_NAME_LENGTH = 100;

export async function POST(request: Request) {
  try {
    // Sem limite, qualquer pessoa poderia lotar a caixa do editor e gastar a cota diária
    // de envio, que é a mesma das edições. Limite por IP e teto global por hora.
    const perIp = await rateLimit(`feedback:${getClientIP(request)}`, { limit: 3, windowMs: 10 * 60 * 1000 });
    const global = perIp.success
      ? await rateLimit("feedback:global", { limit: 30, windowMs: 60 * 60 * 1000 })
      : perIp;
    if (!perIp.success || !global.success) {
      return NextResponse.json({ error: "Muitas mensagens. Tente novamente mais tarde." }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));

    // Campo-isca contra robôs
    if (typeof body.website === "string" && body.website.trim() !== "") {
      return NextResponse.json({ success: true });
    }

    const message = body.message;
    const name = typeof body.name === "string" ? body.name : "";
    const email = typeof body.email === "string" ? body.email : "";

    // Validar mensagem (obrigatória)
    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Mensagem é obrigatória" },
        { status: 400 }
      );
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length === 0) {
      return NextResponse.json(
        { error: "Mensagem não pode estar vazia" },
        { status: 400 }
      );
    }

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Mensagem muito longa (máximo ${MAX_MESSAGE_LENGTH} caracteres)` },
        { status: 400 }
      );
    }

    // Validar nome (opcional)
    // Quebras de linha saem do nome: ele entra no assunto do email
    const trimmedName = name.replace(/[\r\n]+/g, " ").trim() || "Anônimo";
    if (trimmedName.length > MAX_NAME_LENGTH) {
      return NextResponse.json(
        { error: `Nome muito longo (máximo ${MAX_NAME_LENGTH} caracteres)` },
        { status: 400 }
      );
    }

    // Validar email (opcional, mas se fornecido deve ser válido)
    const trimmedEmail = email.trim();
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    // Montar email no modelo Direto (claro e escuro)
    const subject = `Feedback IA News - ${trimmedName}`;
    const to = process.env.EDITOR_EMAIL || FALLBACK_FEEDBACK_EMAIL;
    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <title>Feedback IA News</title>
  <style>
    @media (prefers-color-scheme: dark) {
      body { background: #121212 !important; color: #ededed !important; }
      .muted { color: #a3a3a3 !important; }
      .box { border-color: #2e2e2e !important; }
    }
  </style>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #ffffff; color: #1a1a1a; padding: 24px; font-size: 16px; line-height: 1.55;">
  <div style="max-width: 600px; margin: 0 auto;">
    <p style="font-weight: 700; margin: 0 0 20px 0;">IA News · Feedback</p>
    <p style="margin: 0 0 6px 0;"><strong>Nome:</strong> ${escapeHtml(trimmedName)}</p>
    <p style="margin: 0 0 20px 0;"><strong>Email:</strong> ${trimmedEmail ? escapeHtml(trimmedEmail) : "Não informado"}</p>
    <div class="box" style="border-top: 1px solid #e5e5e5; padding-top: 16px;">
      <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(trimmedMessage)}</p>
    </div>
    <p class="muted" style="margin-top: 28px; font-size: 13px; color: #6b6b6b;">
      Enviado pelo formulário de feedback em ianews.cc
    </p>
  </div>
</body>
</html>`;
    const textContent = `Feedback IA News\n\nNome: ${trimmedName}\nEmail: ${trimmedEmail || "Não informado"}\n\n${trimmedMessage}`;

    if (process.env.EMAIL_DRY_RUN === "1") {
      console.log(`[EMAIL_DRY_RUN] feedback de ${trimmedName} para ${to}`);
      return NextResponse.json({ success: true });
    }

    const resend = getResend();
    await resend.emails.send({
      from: "IA News <newsletter@ianews.cc>",
      to,
      replyTo: trimmedEmail || undefined,
      subject,
      html: htmlContent,
      text: textContent,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao enviar feedback:", error);
    return NextResponse.json(
      { error: "Erro ao enviar feedback" },
      { status: 500 }
    );
  }
}
