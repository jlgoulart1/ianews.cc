"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  magicLinkEnabled: boolean;
  passwordEnabled: boolean;
  initialError?: string;
}

export function LoginClient({ magicLinkEnabled, passwordEnabled, initialError }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"magic" | "password">(magicLinkEnabled ? "magic" : "password");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleMagic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao enviar o link");
        return;
      }
      setSuccess(data.message || "Confira seu email para entrar.");
      setEmail("");
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao fazer login");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    background: "#f2f2f3",
    border: "1px solid #cfcfcf",
    color: "#1a1a1a",
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#ffffff" }}>
      <div
        className="w-full max-w-md p-8 rounded-lg"
        style={{ background: "#ffffff", border: "1px solid #e5e5e5" }}
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ color: "#1a1a1a" }}>
            IA News
          </h1>
          <p style={{ color: "#6b6b6b" }}>Painel Administrativo</p>
        </div>

        {mode === "magic" ? (
          <form onSubmit={handleMagic} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2" style={{ color: "#1a1a1a" }}>
                Email autorizado
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-md outline-none"
                style={inputStyle}
                placeholder="seu@email.com"
              />
            </div>

            {error && (
              <div
                className="p-3 rounded-md text-sm"
                style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#b91c1c" }}
              >
                {error}
              </div>
            )}
            {success && (
              <div
                className="p-3 rounded-md text-sm"
                style={{ background: "rgba(34, 197, 94, 0.1)", border: "1px solid rgba(34, 197, 94, 0.3)", color: "#15803d" }}
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-md font-medium disabled:opacity-50"
              style={{ background: "#1a1a1a", border: "1px solid #1a1a1a", color: "#ffffff" }}
            >
              {loading ? "Enviando..." : "Enviar link de acesso"}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePassword} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium mb-2" style={{ color: "#1a1a1a" }}>
                Usuário
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-md outline-none"
                style={inputStyle}
                placeholder="Digite seu usuário"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2" style={{ color: "#1a1a1a" }}>
                Senha
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-md outline-none"
                style={inputStyle}
                placeholder="Digite sua senha"
              />
            </div>

            {error && (
              <div
                className="p-3 rounded-md text-sm"
                style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#b91c1c" }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-md font-medium disabled:opacity-50"
              style={{ background: "#1a1a1a", border: "1px solid #1a1a1a", color: "#ffffff" }}
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        )}

        {magicLinkEnabled && passwordEnabled && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "magic" ? "password" : "magic");
                setError("");
                setSuccess("");
              }}
              className="text-sm hover:underline"
              style={{ color: "#0b4fb3" }}
            >
              {mode === "magic" ? "Entrar com usuário e senha" : "Entrar com link por email"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
