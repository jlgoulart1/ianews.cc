import { NextResponse } from "next/server";
import { getResend } from "@/lib/resend";
import { isValidEmail, escapeHtml } from "@/lib/validation";
import { rateLimit, getClientIP } from "@/lib/rate-limit";

const FEEDBACK_EMAIL = "ianews.cc@gmail.com";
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

    // Montar email
    const subject = `Feedback IA News - ${trimmedName}`;
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Feedback IA News</title>
</head>
<body style="font-family: system-ui, -apple-system, sans-serif; background: #0f0f0a; color: #e8e0c8; padding: 24px;">
  <div style="max-width: 600px; margin: 0 auto;">
    <h1 style="color: #ffb000; font-size: 24px; margin-bottom: 24px;">Novo Feedback</h1>

    <div style="background: rgba(255, 176, 0, 0.1); border: 1px solid rgba(255, 176, 0, 0.3); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0;"><strong style="color: #ffb000;">Nome:</strong> ${escapeHtml(trimmedName)}</p>
      <p style="margin: 0;"><strong style="color: #ffb000;">Email:</strong> ${trimmedEmail ? escapeHtml(trimmedEmail) : "Não informado"}</p>
    </div>

    <div style="background: rgba(255, 176, 0, 0.05); border: 1px solid rgba(255, 176, 0, 0.2); border-radius: 12px; padding: 20px;">
      <p style="color: #ffb000; font-size: 14px; margin: 0 0 12px 0; font-weight: bold;">Mensagem:</p>
      <p style="margin: 0; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(trimmedMessage)}</p>
    </div>

    <p style="margin-top: 24px; font-size: 12px; color: rgba(232, 224, 200, 0.5);">
      Enviado via formulário de feedback do IA News
    </p>
  </div>
</body>
</html>
    `;

    // Enviar email
    const resend = getResend();
    await resend.emails.send({
      from: "IA News <newsletter@ianews.cc>",
      to: FEEDBACK_EMAIL,
      replyTo: trimmedEmail || undefined,
      subject,
      html: htmlContent,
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
