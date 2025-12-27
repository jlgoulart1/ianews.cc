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
          <Heading style={h1}>IA News</Heading>
          <Text style={subtitle}>Seu resumo semanal de inteligência artificial</Text>

          <Text style={paragraph}>{intro}</Text>

          <Hr style={hr} />

          {news.map((item, index) => (
            <Section key={item.id} style={newsItem}>
              <Text style={meta}>
                {item.source} ·{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  day: "numeric",
                  month: "short",
                }).format(new Date(item.publishedAt))}
              </Text>
              <Heading as="h2" style={h2}>
                <Link href={item.originalUrl} style={link}>
                  {index + 1}. {item.title}
                </Link>
              </Heading>
              <Text style={summary}>{item.summary}</Text>
              <Link href={item.originalUrl} style={readMore}>
                Ler mais →
              </Link>
            </Section>
          ))}

          <Hr style={hr} />

          <Text style={footer}>
            Recebeu este email porque se inscreveu no IA News.
            <br />
            <Link href={unsubscribeUrl} style={footerLink}>
              Cancelar inscrição
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#ffffff",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
};

const container = {
  maxWidth: "600px",
  margin: "0 auto",
  padding: "20px",
};

const h1 = {
  fontSize: "24px",
  fontWeight: "bold",
  color: "#1a1a1a",
  marginBottom: "8px",
};

const subtitle = {
  color: "#666666",
  fontSize: "14px",
  marginBottom: "24px",
};

const paragraph = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
};

const hr = {
  borderColor: "#eeeeee",
  margin: "24px 0",
};

const newsItem = {
  marginBottom: "24px",
};

const meta = {
  color: "#666666",
  fontSize: "12px",
  marginBottom: "4px",
};

const h2 = {
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 8px 0",
};

const link = {
  color: "#1a1a1a",
  textDecoration: "none",
};

const summary = {
  color: "#444444",
  fontSize: "14px",
  lineHeight: "1.5",
  margin: "0 0 8px 0",
};

const readMore = {
  color: "#666666",
  fontSize: "13px",
  textDecoration: "underline",
};

const footer = {
  color: "#999999",
  fontSize: "12px",
  textAlign: "center" as const,
};

const footerLink = {
  color: "#999999",
};

export default WeeklyDigest;
