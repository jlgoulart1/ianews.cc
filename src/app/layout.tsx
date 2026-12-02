import type { Metadata } from "next";
import "./globals.css";

const description =
  "Notícias sobre IA para quem não tem tempo de acompanhar. As que importam, todo dia, em poucos minutos e em linguagem simples. Grátis.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ianews.cc"),
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
  title: "IA News",
  description,
  keywords: ["IA", "inteligência artificial", "notícias", "newsletter"],
  authors: [{ name: "IA News" }],
  openGraph: { title: "IA News", description, type: "website", locale: "pt_BR", siteName: "IA News" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
