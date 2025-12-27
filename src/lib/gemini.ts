import { GoogleGenerativeAI, DynamicRetrievalMode } from "@google/generative-ai";

let geminiClient: GoogleGenerativeAI | null = null;

function getGemini(): GoogleGenerativeAI {
  if (!geminiClient) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY não configurada");
    }
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return geminiClient;
}

export async function generateSummary(
  title: string,
  content: string
): Promise<string> {
  const genAI = getGemini();
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const truncatedContent = content.slice(0, 1500);

  const prompt = `Você é um editor de newsletter de tecnologia em português brasileiro.

Resuma esta notícia em 2-3 frases curtas e objetivas.
- Escreva SEMPRE em português brasileiro
- Seja direto e informativo
- Não use frases como "Este artigo fala sobre..."

Título: ${title}

Conteúdo: ${truncatedContent}

Escreva apenas o resumo em português:`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text().trim();

    if (!text || text.length < 20) {
      return `${title} - Notícia sobre inteligência artificial e tecnologia.`;
    }

    return text;
  } catch (error) {
    console.error("Erro ao gerar resumo:", error);
    return `${title} - Notícia sobre inteligência artificial e tecnologia.`;
  }
}

export async function generateNewsletterIntro(
  newsCount: number
): Promise<string> {
  const genAI = getGemini();
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `Escreva uma introdução curta (2-3 frases) para uma newsletter semanal de notícias de IA.
Esta edição tem ${newsCount} notícias. Seja amigável e direto. Em português brasileiro.
Escreva apenas a introdução:`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text().trim();
  } catch (error) {
    console.error("Erro ao gerar intro:", error);
    return "Confira as principais notícias de IA desta semana.";
  }
}

// Nova função: Pesquisar notícias com Google Search Grounding
export async function searchLatestNews(): Promise<Array<{
  title: string;
  url: string;
  source: string;
  summary: string;
  category: string;
  date: string;
}>> {
  const genAI = getGemini();

  const model = genAI.getGenerativeModel(
    { model: "gemini-2.0-flash" },
    {
      tools: [{ googleSearch: {} }]
    }
  );

  const today = new Date().toISOString().split('T')[0];

  const prompt = `Hoje é ${today}. Pesquise as notícias MAIS RECENTES de inteligência artificial publicadas nos últimos 3 dias (dezembro de 2025).

IMPORTANTE: Apenas notícias de DEZEMBRO DE 2025. Não inclua notícias antigas.

Busque em sites como: TechCrunch, The Verge, Ars Technica, Wired, MIT Technology Review, VentureBeat, CNBC.

Retorne EXATAMENTE neste formato JSON (array com 5-8 notícias):
[
  {
    "title": "Título em português",
    "url": "https://...",
    "source": "Nome do site",
    "summary": "Resumo de 2-3 frases em português brasileiro",
    "category": "Lançamentos|Mercado|Pesquisa|Regulação|Indústria",
    "date": "YYYY-MM-DD"
  }
]

As datas DEVEM ser de dezembro de 2025. Retorne APENAS o JSON, sem texto adicional.`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text().trim();

    // Extrair JSON da resposta
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return [];
  } catch (error) {
    console.error("Erro ao pesquisar notícias:", error);
    return [];
  }
}
