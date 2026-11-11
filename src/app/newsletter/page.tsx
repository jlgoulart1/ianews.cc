import { NewsletterForm } from "@/components/NewsletterForm";
import { RetroGrid } from "@/components/RetroGrid";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Assinar Newsletter - IA News",
  description:
    "Receba as principais notícias de inteligência artificial no seu email todos os dias, em linguagem simples.",
};

export default function NewsletterPage() {
  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex items-center justify-center px-6 py-16 relative z-10">
        <div className="max-w-lg w-full">
          <Link
            href="/"
            className="inline-block px-5 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in text-amber-400"
            style={{
              background: 'rgba(255, 176, 0, 0.1)',
              border: '1px solid rgba(255, 176, 0, 0.3)',
            }}
          >
            ← voltar
          </Link>

          <div className="text-center mt-10">
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight animate-in text-amber-100"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              ASSINE A NEWSLETTER
            </h1>
            <p className="mt-4 text-lg animate-in delay-1 text-amber-200/60">
              Receba um resumo diário com as notícias de IA que realmente importam,
              em linguagem simples. Sem spam, apenas conteúdo relevante.
            </p>
          </div>

          <div
            className="mt-10 p-8 rounded-3xl backdrop-blur-xl animate-in delay-2"
            style={{
              background: 'rgba(255, 176, 0, 0.05)',
              border: '1px solid rgba(255, 176, 0, 0.2)',
            }}
          >
            <NewsletterForm />

            <div className="mt-8 space-y-4 text-sm text-amber-200/50">
              <div className="flex items-start gap-3">
                <svg
                  className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>As notícias mais importantes do dia, em poucos minutos</span>
              </div>
              <div className="flex items-start gap-3">
                <svg
                  className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>Enviada toda manhã, grátis</span>
              </div>
              <div className="flex items-start gap-3">
                <svg
                  className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>Cancele a qualquer momento</span>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs animate-in delay-3 text-amber-200/40">
            Ao se inscrever, você concorda em receber emails diários.
            <br />
            Respeitamos sua privacidade e não compartilhamos seus dados.
          </p>

          <p className="mt-8 text-center text-xs animate-in delay-3 text-amber-200/40">
            selecionado e revisado por humanos
          </p>
        </div>
      </main>
    </>
  );
}
