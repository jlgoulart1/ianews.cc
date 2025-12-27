import { NewsletterForm } from "@/components/NewsletterForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Assinar Newsletter - IA News",
  description:
    "Receba as principais notícias de inteligência artificial diretamente no seu email toda semana.",
};

export default function NewsletterPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Assine nossa Newsletter
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
          Receba um resumo semanal com as principais notícias de IA diretamente
          no seu email. Sem spam, apenas conteúdo relevante.
        </p>
      </div>

      <div className="mt-12 rounded-2xl border border-zinc-200 bg-zinc-50 p-8 dark:border-zinc-800 dark:bg-zinc-900/50">
        <NewsletterForm />

        <div className="mt-8 space-y-4 text-sm text-zinc-500">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-zinc-400"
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
            <span>Top 10 notícias da semana, resumidas por IA</span>
          </div>
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-zinc-400"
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
            <span>Enviada todo domingo às 10h</span>
          </div>
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-zinc-400"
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

      <p className="mt-6 text-center text-xs text-zinc-400">
        Ao se inscrever, você concorda em receber emails semanais.
        <br />
        Respeitamos sua privacidade e não compartilhamos seus dados.
      </p>
    </div>
  );
}
