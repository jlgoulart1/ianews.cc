import { describe, expect, it } from "vitest";
import {
  signConfirmToken,
  signUnsubscribeToken,
  verifyConfirmToken,
  verifyUnsubscribeToken,
} from "@/lib/unsubscribe-token";
import { escapeHtml, isValidEmail, sanitizeUrl } from "@/lib/validation";
import { parseNewsInput } from "@/lib/news-input";
import {
  applyDarkPreview,
  estimateReadingMinutes,
  renderAdminMagicLinkEmail,
  renderAdminMagicLinkText,
  renderConfirmEmail,
  renderConfirmText,
  renderEditionEmail,
  renderEditionText,
  renderReconfirmEmail,
  renderReconfirmText,
  renderReturnEmail,
  renderReturnText,
  renderWelcomeText,
} from "@/lib/email-template";
import { findInactiveEmails } from "@/lib/inactive";
import { getAdminEmails, hashLoginToken, isLegacyPasswordActive, isMagicLinkEnabled } from "@/lib/admin-auth";
import { oldBaseFilter } from "@/lib/subscriber-email";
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

  it("inclui modo escuro, tempo de leitura, link para o site e versão em texto puro", () => {
    const withSite = renderEditionEmail({
      edition: { editionNumber: 7, curiosidadeTitle: "Curiosidade: tokens", curiosidadeContent: "Explicação simples." },
      news,
      unsubscribeUrl: "https://www.ianews.cc/unsubscribe?token=abc",
      siteUrl: "https://www.ianews.cc",
    });
    expect(withSite).toContain("prefers-color-scheme: dark");
    expect(withSite).toContain("#7cb3ff");
    expect(withSite).toContain("1 min");
    expect(withSite).toContain("https://www.ianews.cc/arquivo/7");
    expect(withSite).toContain("Ler no site");
    expect(applyDarkPreview(withSite)).toContain("background-color: #121212 !important;");

    expect(estimateReadingMinutes({ editionNumber: 1, intro: "palavra ".repeat(420) }, news)).toBe(2);

    const text = renderEditionText({
      edition: { editionNumber: 7, curiosidadeTitle: "Curiosidade: tokens", curiosidadeContent: "Explicação simples." },
      news,
      unsubscribeUrl: "https://www.ianews.cc/unsubscribe?token=abc",
      siteUrl: "https://www.ianews.cc",
    });
    expect(text).toContain("Para você: Muda tudo");
    expect(text).toContain("Curiosidade: tokens");
    expect(text).toContain("Ler no site: https://www.ianews.cc/arquivo/7");
    expect(text).toContain("Cancelar inscrição: https://www.ianews.cc/unsubscribe?token=abc");
    expect(renderConfirmText({ confirmUrl: "https://x/c", unsubscribeUrl: "https://x/u" })).toContain("https://x/c");
    expect(renderReturnText({ confirmUrl: "https://x/c", unsubscribeUrl: "https://x/u" })).toContain("https://x/c");
    expect(renderWelcomeText({ archiveUrl: "https://x/a", unsubscribeUrl: "https://x/u" })).toContain("https://x/a");
  });
});

describe("corte da base antiga para email de retorno", () => {
  it("usa 24h por padrão e respeita RELAUNCH_DATE quando configurada", () => {
    const prev = process.env.RELAUNCH_DATE;
    delete process.env.RELAUNCH_DATE;
    const now = new Date("2026-12-01T12:00:00Z");
    expect(oldBaseFilter(now).subscribedAt.lt.toISOString()).toBe("2026-11-30T12:00:00.000Z");

    process.env.RELAUNCH_DATE = "2026-12-01T00:00:00Z";
    expect(oldBaseFilter(now).subscribedAt.lt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    if (prev === undefined) delete process.env.RELAUNCH_DATE;
    else process.env.RELAUNCH_DATE = prev;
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
    expect(isAboutAI("Senado vota PL 2338 hoje")).toBe(true);
    expect(isAboutAI("DeepSeek lança novo modelo")).toBe(true);
    expect(isAboutAI("ANPD abre consulta sobre dados")).toBe(true);
    expect(isAboutAI("Empresas adotam agentes de IA")).toBe(true);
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

import { createHmac } from "crypto";
import { verifyWebhook } from "@/lib/resend-webhook";
import { linkedinText, whatsappText } from "@/lib/social-text";
import { renderEditionEmail as renderEdition, renderWelcomeEmail } from "@/lib/email-template";

describe("webhook do Resend", () => {
  const secret = "whsec_" + Buffer.from("chave-de-teste").toString("base64");
  const now = 1_800_000_000_000;
  const timestamp = String(now / 1000);
  const body = '{"type":"email.opened"}';
  const sign = (content: string) =>
    createHmac("sha256", Buffer.from("chave-de-teste")).update(content).digest("base64");
  const signature = `v1,${sign(`msg_1.${timestamp}.${body}`)}`;

  it("aceita assinatura válida, inclusive entre várias", () => {
    expect(verifyWebhook(secret, { id: "msg_1", timestamp, signature }, body, now)).toBe(true);
    expect(verifyWebhook(secret, { id: "msg_1", timestamp, signature: `v1,errada ${signature}` }, body, now)).toBe(true);
  });

  it("recusa corpo alterado, cabeçalho ausente e evento antigo", () => {
    expect(verifyWebhook(secret, { id: "msg_1", timestamp, signature }, body + " ", now)).toBe(false);
    expect(verifyWebhook(secret, { id: null, timestamp, signature }, body, now)).toBe(false);
    expect(verifyWebhook(secret, { id: "msg_1", timestamp, signature }, body, now + 10 * 60 * 1000)).toBe(false);
  });
});

describe("blocos comerciais, indicação e redes", () => {
  const news = [1, 2, 3].map((i) => ({
    title: `Notícia ${i}`,
    originalUrl: `https://x.com/${i}`,
    source: "Fonte",
    summary: "Resumo",
    whyItMatters: `Impacto ${i}`,
    publishedAt: new Date(),
  }));
  const base = { editionNumber: 3 };

  it("não mostra patrocínio nem ferramenta quando vazios", () => {
    const html = renderEdition({ edition: base, news, unsubscribeUrl: "https://x.com/u" });
    expect(html).not.toContain("Publicidade");
    expect(html).not.toContain("Ferramenta da semana");
    expect(html).not.toContain("Envie o seu link");
  });

  it("marca o patrocínio como publicidade, depois da segunda notícia, e avisa link de afiliado", () => {
    const html = renderEdition({
      edition: {
        ...base,
        sponsorName: "Acme <b>",
        sponsorText: "Texto do anúncio",
        sponsorUrl: "javascript:alert(1)",
        toolName: "Ferramenta X",
        toolText: "Serve para Y",
        toolUrl: "https://x.com/tool",
        toolAffiliate: true,
      },
      news,
      unsubscribeUrl: "https://x.com/u",
      referralUrl: "https://www.ianews.cc/?ref=abc123",
    });
    expect(html).toContain("Publicidade · Acme &lt;b&gt;");
    expect(html).not.toContain("javascript:");
    expect(html.indexOf("Notícia 2</h2>")).toBeLessThan(html.indexOf("Publicidade"));
    expect(html.indexOf("Publicidade")).toBeLessThan(html.indexOf("Notícia 3</h2>"));
    expect(html).toContain("Link de afiliado");
    expect(html).toContain("?ref=abc123");
  });

  it("boas-vindas traz arquivo, indicação e cancelamento", () => {
    const html = renderWelcomeEmail({
      unsubscribeUrl: "https://x.com/u",
      archiveUrl: "https://x.com/arquivo",
      referralUrl: "https://x.com/?ref=abc",
    });
    expect(html).toContain("https://x.com/arquivo");
    expect(html).toContain("?ref=abc");
    expect(html).toContain("Cancelar inscrição");
  });

  it("monta os textos para LinkedIn e WhatsApp", () => {
    const when = new Date("2026-11-12T12:00:00Z");
    const linkedin = linkedinText(news, "https://x.com/arquivo/3", when);
    expect(linkedin).toContain("As 3 notícias de IA que importam hoje, 12 de novembro");
    expect(linkedin).toContain("1. Notícia 1\nImpacto 1");
    expect(linkedin).toContain("https://x.com/arquivo/3");
    expect(whatsappText(news, "https://x.com/arquivo/3", when)).toContain("• Notícia 2");
  });
});

describe("limpeza de inativos e login por link mágico", () => {
  it("identifica apenas assinantes com envios suficientes e zero aberturas ou cliques", () => {
    const mk = (email: string, opened = false, clicked = false) => ({
      email,
      openedAt: opened ? new Date() : null,
      clickedAt: clicked ? new Date() : null,
    });
    const deliveries = [
      ...Array.from({ length: 10 }, () => mk("inativo@x.com")),
      ...Array.from({ length: 9 }, () => mk("poucos@x.com")),
      ...Array.from({ length: 9 }, () => mk("abriu@x.com")),
      mk("abriu@x.com", true),
      ...Array.from({ length: 9 }, () => mk("clicou@x.com")),
      mk("clicou@x.com", false, true),
    ];
    expect(
      findInactiveEmails(["inativo@x.com", "poucos@x.com", "abriu@x.com", "clicou@x.com"], deliveries, 10)
    ).toEqual(["inativo@x.com"]);
  });

  it("renderiza emails de reconfirmação e link mágico em HTML e texto puro", () => {
    const reconfirmHtml = renderReconfirmEmail({
      confirmUrl: "https://x/confirmar?token=1",
      unsubscribeUrl: "https://x/unsubscribe?token=2",
    });
    expect(reconfirmHtml).toContain("Quero continuar recebendo");
    expect(reconfirmHtml).toContain("prefers-color-scheme: dark");
    expect(
      renderReconfirmText({ confirmUrl: "https://x/confirmar?token=1", unsubscribeUrl: "https://x/u" })
    ).toContain("https://x/confirmar?token=1");

    const magicHtml = renderAdminMagicLinkEmail({
      loginUrl: "https://x/api/admin/auth/verify?token=abc",
      expiresMinutes: 15,
    });
    expect(magicHtml).toContain("Entrar no painel");
    expect(magicHtml).toContain("15 minutos");
    expect(
      renderAdminMagicLinkText({ loginUrl: "https://x/api/admin/auth/verify?token=abc", expiresMinutes: 15 })
    ).toContain("https://x/api/admin/auth/verify?token=abc");
  });

  it("controla ADMIN_EMAILS, desativa senha legada quando configurado e gera hash estável", () => {
    const prevEmails = process.env.ADMIN_EMAILS;
    const prevHash = process.env.ADMIN_PASSWORD_HASH;
    delete process.env.ADMIN_EMAILS;
    delete process.env.ADMIN_PASSWORD_HASH;

    expect(isMagicLinkEnabled()).toBe(false);
    expect(isLegacyPasswordActive()).toBe(true);

    process.env.ADMIN_EMAILS = " Joao@Ianews.cc , outro@exemplo.com ";
    expect(getAdminEmails()).toEqual(["joao@ianews.cc", "outro@exemplo.com"]);
    expect(isMagicLinkEnabled()).toBe(true);
    expect(isLegacyPasswordActive()).toBe(false);

    expect(hashLoginToken("segredo")).toHaveLength(64);
    expect(hashLoginToken("segredo")).toBe(hashLoginToken("segredo"));
    expect(hashLoginToken("segredo")).not.toBe(hashLoginToken("outro"));

    if (prevEmails === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = prevEmails;
    if (prevHash === undefined) delete process.env.ADMIN_PASSWORD_HASH;
    else process.env.ADMIN_PASSWORD_HASH = prevHash;
  });
});
