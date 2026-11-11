import { describe, expect, it } from "vitest";
import {
  signConfirmToken,
  signUnsubscribeToken,
  verifyConfirmToken,
  verifyUnsubscribeToken,
} from "@/lib/unsubscribe-token";
import { escapeHtml, isValidEmail, sanitizeUrl } from "@/lib/validation";
import { parseNewsInput } from "@/lib/news-input";
import { renderConfirmEmail, renderEditionEmail, renderReturnEmail } from "@/lib/email-template";
import { cleanSnippet, isAboutAI, normalizeUrl } from "@/pipeline/normalize";

describe("token de cancelamento", () => {
  it("assina e verifica, normalizando o email", () => {
    const token = signUnsubscribeToken("  Maria@Exemplo.com ");
    expect(verifyUnsubscribeToken(token)).toBe("maria@exemplo.com");
  });

  it("rejeita token adulterado, vazio ou malformado", () => {
    const [payload, signature] = signUnsubscribeToken("a@b.com").split(".");
    const other = Buffer.from("outro@b.com").toString("base64url");
    expect(verifyUnsubscribeToken(`${other}.${signature}`)).toBeNull();
    expect(verifyUnsubscribeToken(`${payload}.${signature}x`)).toBeNull();
    expect(verifyUnsubscribeToken("")).toBeNull();
    expect(verifyUnsubscribeToken("abc")).toBeNull();
  });
});

describe("token de confirmação", () => {
  it("assina e verifica", () => {
    expect(verifyConfirmToken(signConfirmToken("A@b.com"))).toBe("a@b.com");
  });

  it("não aceita token de cancelamento, e vice-versa", () => {
    expect(verifyConfirmToken(signUnsubscribeToken("a@b.com"))).toBeNull();
    expect(verifyUnsubscribeToken(signConfirmToken("a@b.com"))).toBeNull();
  });
});

describe("emails de confirmação e de retorno", () => {
  const urls = { confirmUrl: "https://x/confirmar?token=a&b=1", unsubscribeUrl: "https://x/unsubscribe?token=c" };

  it("trazem os dois caminhos: confirmar e cancelar", () => {
    for (const html of [renderConfirmEmail(urls), renderReturnEmail(urls)]) {
      expect(html).toContain("https://x/confirmar?token=a&amp;b=1");
      expect(html).toContain("https://x/unsubscribe?token=c");
    }
    expect(renderReturnEmail(urls)).toContain("Sim, quero continuar");
    expect(renderReturnEmail(urls)).toContain("Não, obrigado");
  });
});

describe("validação", () => {
  it("valida emails", () => {
    expect(isValidEmail("a@b.com")).toBe(true);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("sem-arroba")).toBe(false);
    expect(isValidEmail(undefined as unknown as string)).toBe(false);
  });

  it("escapa HTML e bloqueia URLs perigosas", () => {
    expect(escapeHtml(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
    expect(sanitizeUrl("javascript:alert(1)")).toBe("#");
    expect(sanitizeUrl(" DATA:text/html,x")).toBe("#");
    expect(sanitizeUrl("exemplo.com/a")).toBe("https://exemplo.com/a");
  });
});

describe("entrada de notícia", () => {
  const valid = { title: "T", originalUrl: "https://x.com/a", source: "S", summary: "R" };

  it("aceita o mínimo e normaliza opcionais", () => {
    const out = parseNewsInput({ ...valid, whyItMatters: "  " });
    expect(typeof out).toBe("object");
    if (typeof out === "object") {
      expect(out.whyItMatters).toBeNull();
      expect(out.publishedAt).toBeInstanceOf(Date);
    }
  });

  it("recusa campos faltando, link perigoso e data inválida", () => {
    expect(typeof parseNewsInput({ ...valid, title: "" })).toBe("string");
    expect(parseNewsInput({ ...valid, originalUrl: "javascript:alert(1)" })).toBe("Link inválido");
    expect(parseNewsInput({ ...valid, publishedAt: "ontem" })).toBe("Data inválida");
  });
});

describe("template do email", () => {
  const news = [
    {
      title: "Título <script>",
      originalUrl: "https://x.com/a?b=1&c=2",
      source: "Fonte",
      summary: "Resumo",
      whyItMatters: "Muda tudo",
      publishedAt: new Date("2026-11-10T12:00:00Z"),
    },
  ];
  const html = renderEditionEmail({
    edition: { editionNumber: 7, curiosidadeContent: "Linha 1\nLinha 2", radarContent: "  " },
    news,
    unsubscribeUrl: "https://www.ianews.cc/unsubscribe?token=abc",
  });

  it("escapa conteúdo dinâmico", () => {
    expect(html).not.toContain("<script>");
    expect(html).toContain("Título &lt;script&gt;");
    expect(html).toContain("https://x.com/a?b=1&amp;c=2");
  });

  it("inclui notícia, impacto, fonte, seção preenchida e cancelamento", () => {
    expect(html).toContain("Para você:");
    expect(html).toContain("Muda tudo");
    expect(html).toContain("Ler no Fonte");
    expect(html).toContain("Curiosidade");
    expect(html).toContain("Linha 2");
    expect(html).toContain("unsubscribe?token=abc");
  });

  it("segue o modelo de leitura: fonte do aparelho, sem monoespaçada, sem caixa alta, sem emoji", () => {
    expect(html).toContain("-apple-system");
    expect(html).not.toMatch(/Menlo|Courier|monospace/);
    expect(html).not.toContain("text-transform");
    expect(html).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it("omite seção vazia", () => {
    expect(html).not.toContain("No meu radar");
  });
});

describe("normalização da coleta", () => {
  it("remove rastreio, fragmento e barra final", () => {
    expect(normalizeUrl("https://Site.com/a/?utm_source=x&id=3#topo")).toBe("https://site.com/a?id=3");
    expect(normalizeUrl("https://site.com/")).toBe("https://site.com/");
    expect(normalizeUrl("https://redir.folha.com.br/redir/online/tec/rss091/*https://www1.folha.uol.com.br/tec/a.shtml")).toBe(
      "https://www1.folha.uol.com.br/tec/a.shtml"
    );
    expect(normalizeUrl("ftp://site.com")).toBeNull();
    expect(normalizeUrl("nada")).toBeNull();
  });

  it("reconhece o que é sobre IA sem falsos positivos óbvios", () => {
    expect(isAboutAI("Governo regula IA no Brasil")).toBe(true);
    expect(isAboutAI("Novo recurso do ChatGPT")).toBe(true);
    expect(isAboutAI("Empresa usa inteligência artificial")).toBe(true);
    expect(isAboutAI("A praia de Maia fica linda")).toBe(false);
    expect(isAboutAI("Ele ia ao mercado")).toBe(false);
    expect(isAboutAI("Novo celular chega ao Brasil")).toBe(false);
  });

  it("limpa e corta o trecho", () => {
    expect(cleanSnippet("<p>Olá   <b>mundo</b></p>")).toBe("Olá mundo");
    expect(cleanSnippet("a".repeat(600))?.length).toBe(500);
    expect(cleanSnippet("  ")).toBeNull();
  });
});
