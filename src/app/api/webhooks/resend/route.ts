import { applyResendEvent, verifyWebhook, type ResendEvent } from "@/lib/resend-webhook";
import { NextResponse } from "next/server";

/** Eventos do Resend: entrega, abertura, clique, devolução e denúncia de spam. */
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook não configurado" }, { status: 503 });
  }

  const body = await request.text();
  const valid = verifyWebhook(
    secret,
    {
      id: request.headers.get("svix-id"),
      timestamp: request.headers.get("svix-timestamp"),
      signature: request.headers.get("svix-signature"),
    },
    body
  );
  if (!valid) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  try {
    await applyResendEvent(JSON.parse(body) as ResendEvent);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao processar evento do Resend:", error);
    // 500 faz o Resend tentar de novo mais tarde
    return NextResponse.json({ error: "Erro ao processar" }, { status: 500 });
  }
}
