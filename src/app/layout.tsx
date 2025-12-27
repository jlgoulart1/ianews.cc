import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "IA News - Notícias de Inteligência Artificial",
  description:
    "Notícias de IA resumidas por IA. Acompanhe as principais novidades do mundo da inteligência artificial.",
  keywords: ["IA", "AI", "inteligência artificial", "notícias", "tecnologia"],
  authors: [{ name: "IA News" }],
  openGraph: {
    title: "IA News - Notícias de Inteligência Artificial",
    description:
      "Notícias de IA resumidas por IA. Acompanhe as principais novidades do mundo da inteligência artificial.",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} font-sans antialiased min-h-screen flex flex-col`}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
