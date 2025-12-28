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
  const batchSize = 25;
  const results = [];

  for (let i = 0; i < to.length; i += batchSize) {
    const batch = to.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((email) =>
        resend.emails.send({
          from: "IA News <newsletter@ianews.cc>",
          to: email,
          subject,
          html: htmlContent,
        })
      )
    );
    results.push(...batchResults);
  }

  return results;
}
