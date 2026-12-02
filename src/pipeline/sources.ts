export type SourceGroup = "oficial" | "brasil" | "regulacao" | "internacional";

export interface Source {
  name: string;
  url: string;
  group: SourceGroup;
  language: "pt" | "en";
  /** true = o feed já é só sobre IA; false = feed geral, filtrado por palavras-chave */
  aiOnly: boolean;
}

// Fontes monitoradas. Ao adicionar uma, rode `npm run collect -- --dry` para validar o feed.
export const SOURCES: Source[] = [
  // Blogs oficiais (fonte primária)
  { name: "OpenAI", url: "https://openai.com/news/rss.xml", group: "oficial", language: "en", aiOnly: true },
  {
    name: "Anthropic",
    url: "https://news.google.com/rss/search?q=site:anthropic.com/news+when:7d&hl=en-US&gl=US&ceid=US:en",
    group: "oficial",
    language: "en",
    aiOnly: true,
  },
  {
    name: "Meta AI",
    url: "https://news.google.com/rss/search?q=site:ai.meta.com/blog+when:7d&hl=en-US&gl=US&ceid=US:en",
    group: "oficial",
    language: "en",
    aiOnly: true,
  },
  { name: "Google AI", url: "https://blog.google/technology/ai/rss/", group: "oficial", language: "en", aiOnly: true },
  { name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", group: "oficial", language: "en", aiOnly: true },
  { name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", group: "oficial", language: "en", aiOnly: true },
  { name: "Microsoft", url: "https://blogs.microsoft.com/feed/", group: "oficial", language: "en", aiOnly: false },
  { name: "Nvidia", url: "https://blogs.nvidia.com/feed/", group: "oficial", language: "en", aiOnly: false },

  // Imprensa brasileira
  { name: "Canaltech", url: "https://canaltech.com.br/rss/inteligencia-artificial/", group: "brasil", language: "pt", aiOnly: true },
  { name: "Tecnoblog", url: "https://tecnoblog.net/feed/", group: "brasil", language: "pt", aiOnly: false },
  { name: "G1 Tecnologia", url: "https://g1.globo.com/rss/g1/tecnologia/", group: "brasil", language: "pt", aiOnly: false },
  { name: "Folha Tec", url: "https://feeds.folha.uol.com.br/tec/rss091.xml", group: "brasil", language: "pt", aiOnly: false },
  { name: "Olhar Digital", url: "https://olhardigital.com.br/feed/", group: "brasil", language: "pt", aiOnly: false },
  { name: "MIT Technology Review Brasil", url: "https://mittechreview.com.br/feed/", group: "brasil", language: "pt", aiOnly: false },
  { name: "Google Notícias BR", url: "https://news.google.com/rss/search?q=%22intelig%C3%AAncia+artificial%22+when:1d&hl=pt-BR&gl=BR&ceid=BR:pt-419", group: "brasil", language: "pt", aiOnly: true },

  // Regulação e governo
  {
    name: "ANPD",
    url: "https://news.google.com/rss/search?q=site:gov.br/anpd+when:7d&hl=pt-BR&gl=BR&ceid=BR:pt-419",
    group: "regulacao",
    language: "pt",
    aiOnly: false,
  },
  { name: "Agência Senado", url: "https://www12.senado.leg.br/noticias/rss", group: "regulacao", language: "pt", aiOnly: false },
  { name: "Agência Câmara", url: "https://www.camara.leg.br/noticias/rss/ultimas-noticias", group: "regulacao", language: "pt", aiOnly: false },

  // Imprensa internacional e sinais de repercussão
  { name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/", group: "internacional", language: "en", aiOnly: true },
  { name: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", group: "internacional", language: "en", aiOnly: true },
  { name: "Wired", url: "https://www.wired.com/feed/tag/ai/latest/rss", group: "internacional", language: "en", aiOnly: true },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", group: "internacional", language: "en", aiOnly: true },
  { name: "Ars Technica", url: "https://arstechnica.com/ai/feed/", group: "internacional", language: "en", aiOnly: true },
  { name: "Techmeme", url: "https://www.techmeme.com/feed.xml", group: "internacional", language: "en", aiOnly: false },
  {
    name: "Google Notícias EN",
    url: "https://news.google.com/rss/search?q=%22artificial+intelligence%22+when:1d&hl=en-US&gl=US&ceid=US:en",
    group: "internacional",
    language: "en",
    aiOnly: true,
  },
];
