export interface NewsSource {
  name: string;
  url: string;
  category: string;
}

export const NEWS_SOURCES: NewsSource[] = [
  {
    name: "TechCrunch AI",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
    category: "Indústria",
  },
  {
    name: "The Verge AI",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    category: "Indústria",
  },
  {
    name: "VentureBeat",
    url: "https://venturebeat.com/category/ai/feed/",
    category: "Indústria",
  },
  {
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/technology-lab",
    category: "Tecnologia",
  },
  {
    name: "KDnuggets",
    url: "https://www.kdnuggets.com/feed",
    category: "Data Science",
  },
  {
    name: "OpenAI Blog",
    url: "https://openai.com/blog/rss/",
    category: "Pesquisa",
  },
  {
    name: "Anthropic News",
    url: "https://www.anthropic.com/news/rss",
    category: "Pesquisa",
  },
];

// Fontes para expansão futura
export const FUTURE_SOURCES: NewsSource[] = [
  {
    name: "MIT Technology Review",
    url: "https://www.technologyreview.com/feed/",
    category: "Pesquisa",
  },
  {
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/technology-lab",
    category: "Tecnologia",
  },
  {
    name: "VentureBeat AI",
    url: "https://venturebeat.com/category/ai/feed/",
    category: "Negócios",
  },
];
