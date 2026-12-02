"use client";

import { useState } from "react";
import { TokenAction } from "@/components/TokenAction";
import { ROLE_LABELS } from "@/lib/profile";

/** Pergunta opcional, mostrada depois da confirmação. Ajuda a escolher as pautas. */
function ProfileQuestion({ token }: { token: string }) {
  const [role, setRole] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  if (status === "done") {
    return <p className="mt-8 text-green-800">Obrigado. Isso ajuda a escolher o que entra em cada edição.</p>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, role, sector }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  };

  const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 outline-none focus:border-neutral-900";

  return (
    <form onSubmit={submit} className="mt-10">
      <h2 className="text-[21px] font-bold leading-tight">Uma pergunta, se você quiser responder</h2>
      <p className="mt-2 text-[15px] text-[#6b6b6b]">
        Saber quem lê ajuda a escolher as notícias. É opcional.
      </p>
      <label className="mt-5 block text-[15px]">
        O que você faz?
        <select value={role} onChange={(e) => setRole(e.target.value)} className={input}>
          <option value="">Escolha uma opção</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 block text-[15px]">
        Em que área ou setor?
        <input
          type="text"
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          maxLength={80}
          placeholder="Ex.: varejo, saúde, advocacia, educação"
          className={input}
        />
      </label>
      <button
        type="submit"
        disabled={status === "loading" || (!role && !sector.trim())}
        className="mt-5 rounded-lg bg-neutral-900 px-6 py-3 font-semibold text-white disabled:opacity-50"
      >
        {status === "loading" ? "Enviando..." : "Enviar resposta"}
      </button>
      {status === "error" && (
        <p role="status" className="mt-3 text-[15px] text-red-700">
          Não foi possível salvar. Tente de novo.
        </p>
      )}
    </form>
  );
}

export function ConfirmClient({ token }: { token: string | null }) {
  return (
    <TokenAction
      token={token}
      endpoint="/api/newsletter/confirm"
      loading={{ title: "Confirmando...", text: "Só um instante." }}
      success={{
        title: "Inscrição confirmada",
        text: "Você vai receber o IA News todas as manhãs.",
      }}
      error={{
        title: "Link inválido",
        text: "Não foi possível confirmar. Tente se inscrever de novo na página inicial.",
      }}
    >
      {token && <ProfileQuestion token={token} />}
    </TokenAction>
  );
}
