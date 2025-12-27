import Anthropic from "@anthropic-ai/sdk";

let anthropicClient: Anthropic | null = null;

function getAnthropic(): Anthropic {
  if (!anthropicClient) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY não configurada");
    }
    anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return anthropicClient;
}

export async function generateSummary(
  title: string,
  content: string
): Promise<string> {
  const anthropic = getAnthropic();

  const message = await anthropic.messages.create({
    model: "claude-3-haiku-20240307",
    max_tokens: 200,
    messages: [
      {
        role: "user",
        content: `Resuma esta notícia de tecnologia/IA em 2-3 frases curtas e objetivas em português brasileiro. Seja direto e informativo.

Título: ${title}

Conteúdo: ${content}

Resumo:`,
      },
    ],
  });

  const textBlock = message.content[0];
  if (textBlock.type === "text") {
    return textBlock.text.trim();
  }

  return "Resumo não disponível.";
}

export async function generateNewsletterIntro(
  newsCount: number
): Promise<string> {
  const anthropic = getAnthropic();

  const message = await anthropic.messages.create({
    model: "claude-3-haiku-20240307",
    max_tokens: 150,
    messages: [
      {
        role: "user",
        content: `Escreva uma introdução curta (2-3 frases) para uma newsletter semanal de notícias de IA.
Esta edição tem ${newsCount} notícias. Seja amigável e direto. Em português brasileiro.`,
      },
    ],
  });

  const textBlock = message.content[0];
  if (textBlock.type === "text") {
    return textBlock.text.trim();
  }

  return "Confira as principais notícias de IA desta semana.";
}
