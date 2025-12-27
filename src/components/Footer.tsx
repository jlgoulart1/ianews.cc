import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800 mt-auto">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-semibold">IA News</span>
            <span className="text-zinc-400">·</span>
            <span className="text-sm text-zinc-500">
              Notícias de IA resumidas por IA
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm text-zinc-500">
            <Link
              href="/newsletter"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Newsletter
            </Link>
            <Link
              href="/arquivo"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Arquivo
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-zinc-400">
          © {new Date().getFullYear()} IA News. Resumos gerados por Claude (Anthropic).
        </div>
      </div>
    </footer>
  );
}
