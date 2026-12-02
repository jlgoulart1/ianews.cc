import type { CSSProperties } from "react";

// Estilos compartilhados do painel, no mesmo modelo de leitura dos emails:
// fundo branco, texto quase preto, bordas cinza. Cor só em links e em estados.
export const card: CSSProperties = { background: "#ffffff", border: "1px solid #e5e5e5" };
export const field: CSSProperties = { background: "#ffffff", border: "1px solid #cfcfcf", color: "#1a1a1a" };
/** Ação principal da tela (uma por tela, de preferência) */
export const primaryButton: CSSProperties = { background: "#1a1a1a", border: "1px solid #1a1a1a", color: "#ffffff" };
/** Ações secundárias */
export const button: CSSProperties = { background: "#ffffff", border: "1px solid #cfcfcf", color: "#1a1a1a" };
export const redButton: CSSProperties = { background: "#ffffff", border: "1px solid #e3b4b4", color: "#b91c1c" };
export const neutralButton: CSSProperties = { background: "#ffffff", border: "1px solid #e5e5e5", color: "#6b6b6b" };
export const text = "#1a1a1a";
export const muted = "#6b6b6b";
export const faint = "#6b6b6b";
export const link = "#0b4fb3";

export function messageBox(type: "success" | "error"): CSSProperties {
  return type === "success"
    ? { background: "#f0f7f2", border: "1px solid #b9dcc5", color: "#15603a" }
    : { background: "#fdf3f3", border: "1px solid #e3b4b4", color: "#9b1c1c" };
}
