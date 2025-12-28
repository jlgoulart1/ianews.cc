import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { News } from "@/types";
import { sanitizeUrl } from "@/lib/validation";

interface WeeklyDigestProps {
  intro: string;
  news: News[];
  unsubscribeUrl: string;
}

export function WeeklyDigest({ intro, news, unsubscribeUrl }: WeeklyDigestProps) {
  return (
    <Html>
      <Head />
      <Preview>Seu resumo semanal de notícias de IA</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={h1}>✉️ IA NEWS</Heading>
            <Text style={subtitle}>Seu resumo semanal de inteligência artificial</Text>
          </Section>

          {/* Intro */}
          <Section style={introSection}>
            <Text style={paragraph}>{intro}</Text>
          </Section>

          <Hr style={hr} />

          {/* News Items */}
          {news.map((item, index) => (
            <Section key={item.id} style={newsItem}>
              <Text style={newsNumber}>{String(index + 1).padStart(2, '0')}</Text>
              <Text style={meta}>
                {item.source} ·{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  day: "numeric",
                  month: "short",
                }).format(new Date(item.publishedAt))}
              </Text>
              <Heading as="h2" style={h2}>
                <Link href={sanitizeUrl(item.originalUrl)} style={titleLink}>
                  {item.title}
                </Link>
              </Heading>
              <Text style={summary}>{item.summary}</Text>
              <Link href={sanitizeUrl(item.originalUrl)} style={readMore}>
                Ler artigo original →
              </Link>
              {index < news.length - 1 && <Hr style={divider} />}
            </Section>
          ))}

          <Hr style={hr} />

          {/* Footer */}
          <Section style={footerSection}>
            <Text style={footerText}>
              Curadoria feita por humanos.
            </Text>
            <Text style={footerSubtext}>
              Recebeu este email porque se inscreveu no IA News.
            </Text>
            <Link href={unsubscribeUrl} style={unsubscribeLink}>
              Cancelar inscrição
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Color palette - Amber retro with high contrast for readability
const colors = {
  background: "#0f0f0a",      // Very dark warm black
  cardBg: "#1a1a12",          // Slightly lighter for sections
  amber: "#ffb000",           // Primary amber
  amberLight: "#ffd666",      // Light amber for headings
  amberMuted: "#cc9933",      // Muted amber for secondary text
  text: "#e8e0c8",            // Warm off-white for body text (high contrast)
  textMuted: "#a89870",       // Muted warm text
  border: "#3d3820",          // Subtle amber border
};

const main = {
  backgroundColor: colors.background,
  fontFamily: 'Menlo, Monaco, "Courier New", monospace',
};

const container = {
  maxWidth: "600px",
  margin: "0 auto",
  padding: "0",
  backgroundColor: colors.background,
};

const header = {
  padding: "40px 30px 20px",
  textAlign: "center" as const,
  borderBottom: `1px solid ${colors.border}`,
};

const h1 = {
  fontSize: "28px",
  fontWeight: "bold",
  color: colors.amberLight,
  margin: "0 0 8px 0",
  letterSpacing: "4px",
};

const subtitle = {
  color: colors.textMuted,
  fontSize: "13px",
  margin: "0",
  letterSpacing: "1px",
  textTransform: "uppercase" as const,
};

const introSection = {
  padding: "30px 30px 10px",
};

const paragraph = {
  fontSize: "15px",
  lineHeight: "1.7",
  color: colors.text,
  margin: "0",
};

const hr = {
  borderColor: colors.border,
  borderWidth: "1px",
  margin: "20px 30px",
};

const divider = {
  borderColor: colors.border,
  borderWidth: "1px",
  margin: "24px 0 0 0",
  opacity: 0.5,
};

const newsItem = {
  padding: "20px 30px",
};

const newsNumber = {
  fontSize: "11px",
  color: colors.amber,
  margin: "0 0 8px 0",
  letterSpacing: "2px",
  fontWeight: "bold" as const,
};

const meta = {
  color: colors.textMuted,
  fontSize: "12px",
  margin: "0 0 8px 0",
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
};

const h2 = {
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 12px 0",
  lineHeight: "1.4",
};

const titleLink = {
  color: colors.amberLight,
  textDecoration: "none",
};

const summary = {
  color: colors.text,
  fontSize: "14px",
  lineHeight: "1.6",
  margin: "0 0 12px 0",
};

const readMore = {
  color: colors.amber,
  fontSize: "13px",
  textDecoration: "none",
  fontWeight: "500" as const,
};

const footerSection = {
  padding: "30px",
  textAlign: "center" as const,
  backgroundColor: colors.cardBg,
  borderTop: `1px solid ${colors.border}`,
};

const footerText = {
  color: colors.textMuted,
  fontSize: "12px",
  margin: "0 0 8px 0",
  letterSpacing: "1px",
  textTransform: "uppercase" as const,
};

const footerSubtext = {
  color: colors.textMuted,
  fontSize: "11px",
  margin: "0 0 12px 0",
  opacity: 0.7,
};

const unsubscribeLink = {
  color: colors.textMuted,
  fontSize: "11px",
  textDecoration: "underline",
};

// Preview props for react-email
WeeklyDigest.PreviewProps = {
  intro: "Esta semana trouxe avanços significativos no campo da IA, desde novos modelos de linguagem até aplicações práticas em saúde e educação.",
  news: [
    {
      id: "1",
      title: "OpenAI lança GPT-5 com capacidades multimodais avançadas",
      summary: "O novo modelo promete revolucionar a forma como interagimos com IA, oferecendo compreensão contextual muito mais profunda e capacidade de processar vídeos em tempo real.",
      source: "TechCrunch",
      originalUrl: "https://example.com/news-1",
      publishedAt: new Date(),
      createdAt: new Date(),
      featured: false,
    },
    {
      id: "2",
      title: "Google DeepMind anuncia avanço em diagnóstico médico por IA",
      summary: "Sistema consegue identificar doenças raras com 95% de precisão, superando especialistas humanos em testes clínicos.",
      source: "Nature",
      originalUrl: "https://example.com/news-2",
      publishedAt: new Date(),
      createdAt: new Date(),
      featured: false,
    },
    {
      id: "3",
      title: "Brasil lidera adoção de IA generativa na América Latina",
      summary: "Pesquisa mostra que empresas brasileiras estão à frente na implementação de ferramentas de IA para produtividade.",
      source: "Exame",
      originalUrl: "https://example.com/news-3",
      publishedAt: new Date(),
      createdAt: new Date(),
      featured: false,
    },
  ],
  unsubscribeUrl: "https://ianews.cc/unsubscribe",
} as WeeklyDigestProps;

export default WeeklyDigest;
