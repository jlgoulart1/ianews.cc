import { isAuthenticated } from "@/lib/admin-auth";
import { sendEditionTest, SendEditionError } from "@/lib/send-edition";
import { isValidEmail, normalizeEmail } from "@/lib/validation";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    if (!isValidEmail(body.email)) {
      return NextResponse.json({ error: "Email inválido" }, { status: 400 });
    }

    await sendEditionTest(id, normalizeEmail(body.email));
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof SendEditionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Erro ao enviar teste:", error);
    return NextResponse.json({ error: "Erro ao enviar teste" }, { status: 500 });
  }
}
