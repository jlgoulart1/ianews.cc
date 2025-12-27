import { Resend } from "resend";

let resendClient: Resend | null = null;

export function getResend(): Resend {
  if (!resendClient) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY não configurada");
    }
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return resendClient;
}

export async function sendNewsletter(
  to: string[],
  subject: string,
  htmlContent: string
) {
  const resend = getResend();
  const batchSize = 50;
  const batches = [];

  for (let i = 0; i < to.length; i += batchSize) {
    batches.push(to.slice(i, i + batchSize));
  }

  const results = [];

  for (const batch of batches) {
    const result = await resend.emails.send({
      from: "IA News <onboarding@resend.dev>",
      to: batch,
      subject,
      html: htmlContent,
    });
    results.push(result);
  }

  return results;
}
