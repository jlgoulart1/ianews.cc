import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col justify-between px-6 py-8">
      <header className="mx-auto flex w-full max-w-[600px] items-baseline justify-between text-sm">
        <Link href="/" className="text-base font-bold">
          IA News
        </Link>
        <Link href="/arquivo" className="text-muted">
          Edições
        </Link>
      </header>

      <main className="my-auto py-16">
        <div className="mx-auto w-full max-w-[600px] text-center">
          <h1 className="text-[34px] font-bold leading-[1.15] tracking-tight text-balance sm:text-[44px]">
            Você não tem tempo de buscar notícias sobre IA.
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[19px] text-muted">
            Mas ainda assim tem medo de ficar para trás por estar desatualizado.
          </p>
          <p className="mx-auto mt-4 max-w-[520px] text-[19px] text-muted">
            Aqui enviamos um email por dia com as notícias mais relevantes sobre IA para você se
            informar. É grátis.
          </p>
          <div className="mx-auto mt-8 max-w-[480px]">
            <NewsletterForm />
          </div>
          <p className="mt-6 text-[15px]">
            <Link href="/arquivo" className="link">
              Ler as edições passadas
            </Link>
          </p>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[600px] text-center text-sm text-muted">
        Selecionado e revisado por humanos, com ajuda de IA.{" "}
        <Link href="/feedback" className="underline underline-offset-2">
          Enviar feedback
        </Link>{" "}
        ·{" "}
        <Link href="/anuncie" className="underline underline-offset-2">
          Anuncie
        </Link>
      </footer>
    </div>
  );
}
