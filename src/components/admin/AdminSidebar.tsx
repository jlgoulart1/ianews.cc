"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const menuItems = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/radar", label: "Radar" },
  { href: "/admin/news", label: "Notícias" },
  { href: "/admin/editions", label: "Edições" },
  { href: "/admin/subscribers", label: "Assinantes" },
  { href: "/admin/retorno", label: "Email de retorno" },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <aside
      className="w-64 min-h-screen p-6 flex flex-col"
      style={{
        background: "#f6f6f7",
        borderRight: "1px solid #f2f2f3",
      }}
    >
      <div className="mb-8">
        <Link href="/admin">
          <h1
            className="text-xl font-bold"
            style={{ color: "#1a1a1a" }}
          >
            IA News
          </h1>
          <p
            className="text-xs mt-1"
            style={{ color: "#6b6b6b" }}
          >
            Admin
          </p>
        </Link>
      </div>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-4 py-2.5 rounded-md"
              style={{
                background: isActive
                  ? "#e5e5e5"
                  : "transparent",
                border: isActive
                  ? "1px solid #cfcfcf"
                  : "1px solid transparent",
                color: "#1a1a1a",
                fontWeight: isActive ? 700 : 400,
              }}
            >
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-6 border-t" style={{ borderColor: "#f2f2f3" }}>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-md w-full"
          style={{ color: "#6b6b6b" }}
        >
          <span className="text-sm">Sair</span>
        </button>
      </div>
    </aside>
  );
}
