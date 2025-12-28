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
    "Tudo sobre IA em um email por semana.",
  keywords: ["IA", "AI", "inteligência artificial", "notícias", "tecnologia", "newsletter"],
  authors: [{ name: "IA News" }],
  openGraph: {
    title: "IA News",
    description:
      "Tudo sobre IA em um email por semana.",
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
