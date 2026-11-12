import { getResend } from "@/lib/resend";

/**
 * Aviso operacional para o editor (EDITOR_EMAIL). Nunca lança erro:
 * um alerta que falha não pode derrubar o que estava sendo feito.
 */
export async function alertEditor(subject: string, text: string): Promise<void> {
  const to = process.env.EDITOR_EMAIL;
  if (!to || process.env.EMAIL_DRY_RUN === "1" || !process.env.RESEND_API_KEY) {
    console.log(`[alerta] ${subject}: ${text}`);
    return;
  }
  try {
    await getResend().emails.send({
      from: "IA News <newsletter@ianews.cc>",
      to,
      subject: `[IA News] ${subject}`,
      text,
    });
  } catch (error) {
    console.error("Falha ao enviar alerta:", error);
  }
}
