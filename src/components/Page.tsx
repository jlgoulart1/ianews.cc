import Link from "next/link";

/** Moldura das páginas públicas: uma coluna de leitura, cabeçalho e rodapé de uma linha. */
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[600px] px-6 pt-8 pb-10">
      <header className="flex items-baseline justify-between text-sm">
        <Link href="/" className="text-base font-bold">
          IA News
        </Link>
        <Link href="/arquivo" className="text-muted">
          Edições
        </Link>
      </header>
      <main>{children}</main>
      <footer className="mt-16 text-sm text-muted">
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
