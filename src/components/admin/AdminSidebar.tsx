"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const menuItems = [
  { href: "/admin", label: "Dashboard", icon: "📊" },
  { href: "/admin/radar", label: "Radar", icon: "📡" },
  { href: "/admin/news", label: "Notícias", icon: "📰" },
  { href: "/admin/editions", label: "Edições", icon: "📧" },
  { href: "/admin/subscribers", label: "Assinantes", icon: "👥" },
  { href: "/admin/retorno", label: "Email de retorno", icon: "👋" },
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
        background: "rgba(255, 176, 0, 0.03)",
        borderRight: "1px solid rgba(255, 176, 0, 0.1)",
      }}
    >
      <div className="mb-8">
        <Link href="/admin">
          <h1
            className="text-xl font-bold tracking-wider"
            style={{ color: "#ffb000" }}
          >
            IA NEWS
          </h1>
          <p
            className="text-xs mt-1"
            style={{ color: "rgba(232, 224, 200, 0.5)" }}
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
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
              style={{
                background: isActive
                  ? "rgba(255, 176, 0, 0.15)"
                  : "transparent",
                border: isActive
                  ? "1px solid rgba(255, 176, 0, 0.3)"
                  : "1px solid transparent",
                color: isActive ? "#ffb000" : "#e8e0c8",
              }}
            >
              <span>{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-6 border-t" style={{ borderColor: "rgba(255, 176, 0, 0.1)" }}>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full hover:bg-red-500/10"
          style={{ color: "rgba(232, 224, 200, 0.6)" }}
        >
          <span>🚪</span>
          <span className="text-sm">Sair</span>
        </button>
      </div>
    </aside>
  );
}
