import { isAuthenticated } from "@/lib/admin-auth";
import { applyDarkPreview } from "@/lib/email-template";
import {
  previewReturnEmail,
  returnCampaignStatus,
  RETURN_SUBJECT,
  sendReturnCampaign,
  sendReturnTest,
} from "@/lib/subscriber-email";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { NextResponse } from "next/server";

export const maxDuration = 300;

// GET: situação da campanha. Com ?preview=1, devolve o HTML do email.
export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  if (params.get("preview")) {
    const html = params.get("theme") === "dark" ? applyDarkPreview(previewReturnEmail()) : previewReturnEmail();
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  try {
    return NextResponse.json({ subject: RETURN_SUBJECT, ...(await returnCampaignStatus()) });
  } catch (error) {
    console.error("Erro ao consultar campanha de retorno:", error);
    return NextResponse.json({ error: "Erro ao consultar" }, { status: 500 });
  }
}

// POST { testEmail } envia só um teste. POST { confirm: "ENVIAR" } dispara para a base.
export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  try {
    const body = await request.json().catch(() => ({}));

    if (body.testEmail !== undefined) {
      if (!isValidEmail(body.testEmail)) {
        return NextResponse.json({ error: "Email inválido" }, { status: 400 });
      }
      await sendReturnTest(normalizeEmail(body.testEmail));
      return NextResponse.json({ success: true });
    }

    if (body.confirm !== "ENVIAR") {
      return NextResponse.json({ error: "Confirmação ausente" }, { status: 400 });
    }
    return NextResponse.json({ success: true, ...(await sendReturnCampaign()) });
  } catch (error) {
    console.error("Erro no email de retorno:", error);
    return NextResponse.json({ error: "Erro ao enviar" }, { status: 500 });
  }
}
