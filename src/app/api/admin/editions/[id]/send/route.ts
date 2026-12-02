import { isAuthenticated } from "@/lib/admin-auth";
import { sendEdition, SendEditionError } from "@/lib/send-edition";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const result = await sendEdition(id);
    revalidatePath("/arquivo");
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof SendEditionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Erro ao enviar edição:", error);
    return NextResponse.json({ error: "Erro ao enviar edição" }, { status: 500 });
  }
}
