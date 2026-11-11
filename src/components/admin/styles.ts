import type { CSSProperties } from "react";

// Estilos compartilhados do painel (tema retro amber)
export const card: CSSProperties = {
  background: "rgba(255, 176, 0, 0.05)",
  border: "1px solid rgba(255, 176, 0, 0.15)",
};
export const field: CSSProperties = {
  background: "rgba(255, 176, 0, 0.1)",
  border: "1px solid rgba(255, 176, 0, 0.3)",
  color: "#e8e0c8",
};
export const amberButton: CSSProperties = {
  background: "rgba(255, 176, 0, 0.2)",
  border: "1px solid rgba(255, 176, 0, 0.4)",
  color: "#ffb000",
};
export const greenButton: CSSProperties = {
  background: "rgba(34, 197, 94, 0.2)",
  border: "1px solid rgba(34, 197, 94, 0.4)",
  color: "#22c55e",
};
export const redButton: CSSProperties = {
  background: "rgba(239, 68, 68, 0.1)",
  border: "1px solid rgba(239, 68, 68, 0.3)",
  color: "#ef4444",
};
export const neutralButton: CSSProperties = {
  background: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  color: "rgba(232, 224, 200, 0.6)",
};
export const text = "#e8e0c8";
export const muted = "rgba(232, 224, 200, 0.6)";
export const faint = "rgba(232, 224, 200, 0.5)";

export function messageBox(type: "success" | "error"): CSSProperties {
  const rgb = type === "success" ? "34, 197, 94" : "239, 68, 68";
  return {
    background: `rgba(${rgb}, 0.1)`,
    border: `1px solid rgba(${rgb}, 0.3)`,
    color: type === "success" ? "#22c55e" : "#ef4444",
  };
}
