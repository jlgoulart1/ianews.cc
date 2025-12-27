import Link from "next/link";

export function Footer() {
  return (
    <footer
      className="relative z-10 mt-auto"
      style={{ borderTop: '1px solid var(--glass-border)' }}
    >
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <span
              className="font-semibold"
              style={{ fontFamily: 'var(--font-sora)' }}
            >
              IA News
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm" style={{ color: 'var(--text-muted)' }}>
            <Link
              href="/newsletter"
              className="transition-all hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              Newsletter
            </Link>
            <Link
              href="/arquivo"
              className="transition-all hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              Arquivo
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          © {new Date().getFullYear()} IA News
        </div>
      </div>
    </footer>
  );
}
