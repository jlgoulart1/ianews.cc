import { NewsletterForm } from "@/components/NewsletterForm";
import { RetroGrid } from "@/components/RetroGrid";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <RetroGrid />
      <main className="min-h-screen flex items-center justify-center px-6 relative z-10">
        <div className="max-w-2xl w-full text-center">
          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight animate-in text-amber-100"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            ✉️ NOTÍCIAS SOBRE INTELIGÊNCIA ARTIFICIAL
          </h1>

          <p className="mt-4 text-xl sm:text-2xl animate-in delay-1 text-amber-200/60">
            em <span className="font-semibold text-amber-400">UM EMAIL</span> por dia.
          </p>

        <div className="mt-10 animate-in delay-2">
          <NewsletterForm />
        </div>

        <p className="mt-4 text-sm animate-in delay-2 text-amber-200/50">
          Para quem não tem tempo de ler tudo, mas quer se manter atualizado. Grátis.
        </p>

        <Link
          href="/arquivo"
          className="inline-block mt-6 px-6 py-2.5 text-sm font-medium rounded-full transition-all duration-200 hover:bg-amber-500/20 hover:scale-105 backdrop-blur-xl animate-in delay-3 text-amber-400"
          style={{
            background: 'rgba(255, 176, 0, 0.1)',
            border: '1px solid rgba(255, 176, 0, 0.3)',
          }}
        >
          ler edições passadas
        </Link>

        <p className="mt-8 text-xs animate-in delay-3 text-amber-200/40">
          selecionado e revisado por humanos
        </p>
      </div>
    </main>
    </>
  );
}
