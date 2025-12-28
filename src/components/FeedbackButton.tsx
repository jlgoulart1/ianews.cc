"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function FeedbackButton() {
  const pathname = usePathname();

  // Não mostrar no admin
  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <Link
      href="/feedback"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-full font-medium text-sm transition-all duration-200 hover:scale-105 shadow-lg"
      style={{
        background: "rgba(255, 176, 0, 0.15)",
        border: "1px solid rgba(255, 176, 0, 0.4)",
        color: "#ffb000",
        backdropFilter: "blur(12px)",
      }}
    >
      <span className="text-lg">💬</span>
      <span className="hidden sm:inline">Feedback</span>
    </Link>
  );
}
