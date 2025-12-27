import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl" style={{ background: 'rgba(26, 26, 46, 0.8)', borderBottom: '1px solid var(--glass-border)' }}>
      <div className="mx-auto max-w-4xl px-4 py-4">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span
              className="text-xl font-bold tracking-tight transition-all group-hover:opacity-80"
              style={{ fontFamily: 'var(--font-sora)' }}
            >
              IA News
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <Link
              href="/arquivo"
              className="text-sm font-medium transition-all hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              Arquivo
            </Link>
            <Link
              href="/newsletter"
              className="btn-gradient rounded-full px-5 py-2 text-sm font-medium"
            >
              <span>Assinar</span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
