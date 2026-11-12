"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Copy {
  title: string;
  text: string;
}

/**
 * Executa uma ação de link de email (confirmar ou cancelar) por POST no navegador.
 * A ação não acontece ao abrir o link, e sim aqui: leitores de email que
 * pré-carregam links não confirmam nem cancelam ninguém por engano.
 */
export function TokenAction({
  token,
  endpoint,
  loading,
  success,
  error,
  children,
}: {
  token: string | null;
  endpoint: string;
  loading: Copy;
  success: Copy;
  error: Copy;
  /** Conteúdo extra mostrado só depois do sucesso */
  children?: React.ReactNode;
}) {
  const [status, setStatus] = useState<"loading" | "success" | "error">(token ? "loading" : "error");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => !cancelled && setStatus(res.ok ? "success" : "error"))
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [token, endpoint]);

  const copy = { loading, success, error }[status];

  return (
    <div className="mt-16" role="status">
      <h1 className="text-[28px] font-bold leading-tight">{copy.title}</h1>
      <p className="mt-3">{copy.text}</p>
      {status === "success" && children}
      {status !== "loading" && (
        <p className="mt-6 text-[15px]">
          <Link href="/" className="link">
            Voltar ao início
          </Link>
        </p>
      )}
    </div>
  );
}
