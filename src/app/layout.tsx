import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { FeedbackButton } from "@/components/FeedbackButton";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "IA News",
  description:
    "O que importa em inteligência artificial, em um email por dia. Grátis e em linguagem simples.",
  keywords: ["IA", "AI", "inteligência artificial", "notícias", "tecnologia", "newsletter"],
  authors: [{ name: "IA News" }],
  openGraph: {
    title: "IA News",
    description:
      "O que importa em inteligência artificial, em um email por dia. Grátis e em linguagem simples.",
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
      <body className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        {children}
        <FeedbackButton />
      </body>
    </html>
  );
}
