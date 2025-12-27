import Parser from 'rss-parser';
import fs from 'fs';
import path from 'path';

const parser = new Parser();

// Fontes de RSS - Internacional
const FEEDS = [
  // Grandes portais tech
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { name: 'The Verge AI', url: 'https://www.theverge.com/rss/artificial-intelligence/index.xml' },
  { name: 'Wired AI', url: 'https://www.wired.com/feed/tag/ai/latest/rss' },
  { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed' },
  { name: 'Ars Technica AI', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab' },

  // Blogs oficiais
  { name: 'OpenAI Blog', url: 'https://openai.com/blog/rss.xml' },
  { name: 'Google AI Blog', url: 'https://blog.google/technology/ai/rss/' },
  { name: 'DeepMind Blog', url: 'https://deepmind.google/blog/rss.xml' },

  // Brasil
  { name: 'Canaltech', url: 'https://canaltech.com.br/rss/inteligencia-artificial/' },
];

async function main() {
  console.log('🔍 Buscando notícias da semana...');

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  let content = `# Curadoria de Notícias de IA\n`;
  content += `Data de Geração: ${new Date().toLocaleDateString('pt-BR')}\n`;
  content += `Período: ${oneWeekAgo.toLocaleDateString('pt-BR')} até ${new Date().toLocaleDateString('pt-BR')}\n\n`;

  let totalFound = 0;

  for (const source of FEEDS) {
    try {
      console.log(`📡 Lendo ${source.name}...`);
      const feed = await parser.parseURL(source.url);

      const recentItems = feed.items.filter(item => {
        const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
        return pubDate >= oneWeekAgo;
      });

      if (recentItems.length > 0) {
        content += `## Fonte: ${source.name} (${recentItems.length} novidades)\n\n`;
        
        recentItems.forEach(item => {
          content += `### ${item.title}\n`;
          content += `- **Link:** ${item.link}\n`;
          content += `- **Data:** ${item.pubDate ? new Date(item.pubDate).toLocaleDateString('pt-BR') : 'N/A'}\n`;
          content += `- **Resumo Original:** ${item.contentSnippet?.replace(/\n/g, ' ').substring(0, 300)}...\n\n`;
          content += `---\n\n`;
        });

        totalFound += recentItems.length;
      }

    } catch (error) {
      console.error(`❌ Erro ao ler ${source.name}:`, error);
      content += `> Erro ao ler fonte: ${source.name}\n\n`;
    }
  }

  // Nome do arquivo com data segura para SO (YYYY-MM-DD)
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `curadoria-${dateStr}.md`;
  const filePath = path.join(process.cwd(), 'src/rascunhos', fileName);

  fs.writeFileSync(filePath, content);

  console.log(`\n✅ Sucesso!`);
  console.log(`📊 ${totalFound} notícias encontradas.`);
  console.log(`📁 Rascunho salvo em: ${filePath}`);
}

main();