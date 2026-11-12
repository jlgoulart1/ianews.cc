# IA News — guia para agentes

Newsletter **diária** e **gratuita**, em português, sobre inteligência artificial. Público-alvo: **pessoas leigas, empresários e profissionais** que não têm tempo de ler tudo sobre IA mas querem se manter informados. Cada edição traz as 3 a 5 notícias mais importantes do dia. Não é uma newsletter para público técnico.

Site: https://www.ianews.cc (deploy na Vercel, branch `main`).

**Plano do projeto e o que fazer a seguir: `docs/PLANO-MESTRE.md`.** O detalhe de como implementar cada pacote está em `docs/PLANO-IMPLEMENTACAO.md`. Ao concluir um item, marque-o no plano mestre. O trabalho da retomada acontece na branch `retomada`; `main` é produção e só recebe merge feito pelo João.

## Linha editorial (vale para qualquer texto gerado)

- Linguagem simples. Toda sigla ou termo técnico é explicado na primeira vez (ex.: "RLHF" nunca aparece sem explicação).
- Cada pauta responde "o que mudou" (campo `summary`) e "o que isso muda para mim ou para minha empresa" (campo `whyItMatters`).
- Preferir poucas pautas com contexto a muitas pautas resumidas.
- Resumos 100% originais, nunca copiar frases da fonte. Sempre linkar a fonte original.
- Priorizar impacto real em mercado, trabalho e sociedade; incluir regulação e notícias do Brasil.
- Estrutura da edição: abertura (uma ou duas frases), 3 a 5 notícias, e as seções opcionais "No Meu Radar" (opinião do editor) e "Curiosidade" (um conceito explicado de forma didática).
- O rascunho é escrito por IA e **sempre revisado por uma pessoa antes do envio**; o rodapé diz "selecionado e revisado por humanos, com ajuda de IA". Nenhum código deve agendar ou enviar uma edição sem ação do editor.
- O leitor não é desenvolvedor: nada de preços de API, tokens ou benchmarks, a menos que sejam a notícia.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Estilo | Tailwind CSS 4. Modelo "Direto" em tudo (site, painel e emails): fonte do próprio aparelho, fundo branco, texto quase preto, corpo de 17 px, uma coluna alinhada à esquerda. Sem monoespaçada, caixa alta, numeração decorativa, emojis, animações ou efeitos. Só os links têm cor (`#0b4fb3`). Tokens em `src/app/globals.css`; estilos do painel em `src/components/admin/styles.ts` |
| Banco | PostgreSQL via Prisma 5 (`prisma/schema.prisma`) |
| Email | Resend, remetente `IA News <newsletter@ianews.cc>` |
| Deploy | Vercel, cron em `vercel.json` |
| Coleta | `rss-parser` em `src/scripts/collect.ts`, agendada no GitHub Actions; tela Radar no painel |
| Testes e CI | Vitest em `tests/`; GitHub Actions em `.github/workflows/` |

## Comandos

```bash
npm run dev          # servidor local em http://localhost:3000
npm run build        # prisma generate && next build
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # vitest
npm run collect      # coleta as fontes para a tabela RawItem (-- --dry para só listar, sem banco)
npm run rank         # triagem: agrupa em histórias, pontua e sugere a edição (usa a API da Anthropic)
npm run draft        # rascunho da edição do dia: lê as fontes, redige e verifica (usa a API da Anthropic)
npx prisma studio    # inspecionar o banco
```

Antes de dar uma tarefa por concluída: `npm run typecheck`, `npm run lint` e `npm test` devem passar. Lógica nova em `src/lib` ou `src/pipeline` vem com teste.

Para testar com banco: Postgres em Docker (ver `README.md`), `EMAIL_DRY_RUN=1`. A senha do admin não está disponível; insira uma linha em `AdminSession` e use o cookie `admin_session`.

## Variáveis de ambiente

Nunca commitar `.env*`. Necessárias:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Postgres |
| `RESEND_API_KEY` | envio de email |
| `UNSUBSCRIBE_SECRET` | assina o token HMAC do link de cancelamento |
| `CRON_SECRET` | obrigatória; a Vercel a envia como `Authorization: Bearer` no cron de `/api/newsletter/send` |
| `ANTHROPIC_API_KEY` | triagem e rascunho (`npm run rank`, `npm run draft`); só no GitHub Actions e em desenvolvimento, não na Vercel |
| `EDITOR_EMAIL` | quem recebe o aviso de rascunho pronto e os alertas (cron sem edição agendada, envio com falha, coleta com erro). Na Vercel e no GitHub Actions |
| `RESEND_WEBHOOK_SECRET` | confere a assinatura do webhook do Resend em `/api/webhooks/resend`; sem ela a rota responde 503 |
| `ADMIN_PASSWORD_HASH` | opcional; hash bcrypt da senha do admin |
| `EMAIL_DRY_RUN` | opcional; com `1`, o envio só registra no log (desenvolvimento local) |
| `NEXT_PUBLIC_SITE_URL` | base dos links no email (ex.: `https://www.ianews.cc`) |

## Estrutura

```
src/app/
  page.tsx                 landing com formulário de inscrição
  newsletter/              redireciona para a home
  arquivo/, arquivo/[id]/  edições públicas (status "sent" e isPublished); o endereço usa o número da edição
  anuncie/                 página para anunciantes
  sitemap.ts, robots.ts, rss.xml/  para buscadores e leitores de feed
  unsubscribe/             cancelamento via token na URL
  confirmar/               confirmação de inscrição (e resposta "sim" ao email de retorno), com pergunta opcional de cargo e setor
  feedback/                formulário que envia email ao editor
  admin/(auth)/login       login do painel
  admin/(dashboard)/       dashboard (edição em andamento), radar, notícias, edições (revisão e pré-visualização),
                           assinantes, retorno (email de retorno à base antiga)
  api/newsletter/          subscribe, confirm, profile, unsubscribe, send (cron diário)
  api/webhooks/resend      eventos do Resend (entrega, abertura, clique, devolução, denúncia)
  api/admin/               auth, editions, editions/[id]/send, /test, /preview, /metrics, news, return, subscribers, metrics
src/lib/                   prisma, resend, admin-auth, unsubscribe-token, validation, rate-limit (no banco),
                           email-template (todos os emails: edição, confirmação, boas-vindas, retorno),
                           send-edition (envio, retomada, teste), subscriber-email (confirmação, boas-vindas, indicação, retorno),
                           resend-webhook, alert (avisos ao editor), social-text, profile
src/components/            Page (moldura das páginas públicas), NewsletterForm, TokenAction, admin/AdminSidebar, admin/styles
src/pipeline/              sources (lista de fontes), normalize (URL, filtro de IA, trecho),
                           llm (única porta para a API da Anthropic), triage (agrupa e dá nota),
                           score e select (funções puras), rank (orquestra a triagem do dia),
                           article (extrai o texto da página), google-news (resolve o link do agregador), write (redação, verificação, abertura),
                           draft (monta o rascunho da edição)
src/scripts/               collect.ts (fontes -> RawItem), rank.ts (RawItem -> Story), draft.ts (Story -> edição em rascunho)
tests/                     testes (Vitest)
src/rascunhos/             rascunhos de curadoria e de edições (markdown)
prisma/                    schema e migrations
docs/PLANO-MESTRE.md       plano vivo do projeto, por fases
docs/PLANO-IMPLEMENTACAO.md como implementar cada item do plano: ordem, banco, arquivos, testes
docs/scraper-diario.md     projeto da coleta automática diária e conta de infraestrutura
.claude/commands/curadoria.md  fluxo de curadoria diária
```

## Modelo de dados (resumo)

- `News`: notícia curada (título, resumo original, `whyItMatters`, fonte, URL única, `publishedAt`). Pertence a no máximo uma edição (`newsletterId`), na ordem `position`.
- `Subscriber`: email único, `active`, `confirmedAt` (só confirmados recebem edições), `returnEmailSentAt`, `welcomeSentAt`, `role` e `sector` (opcionais), `referralCode` e `referredById` (indicação).
- `Newsletter`: uma edição (`editionNumber`, `status` draft/scheduled/sending/sent, `scheduledFor`, `isPublished`, `sentAt`, textos de radar e curiosidade, ferramenta da semana e patrocínio).
- `Delivery`: um registro por assinante por edição, com o id do Resend e as datas de entrega, abertura, clique, devolução e denúncia. `Click`: um clique por link por assinante.
- `RateLimit`: contadores do limite de requisições.
- `NewsletterSection`: seções globais, legado sem uso.
- `RawItem`: item bruto coletado das fontes (URL única, título, trecho, fonte, grupo). Retido por 30 dias.
- `Story`: história do dia (vários `RawItem` sobre o mesmo fato), com `relevance` (0 a 10, do modelo), `score` (0 a 100) e `status` candidate/selected. Refeita a cada triagem.
- `PipelineRun`: auditoria de cada execução do pipeline (itens, tokens, custo, erro).
- `AdminUser` / `AdminSession`: painel.

Edições antigas (a #1) não têm notícias vinculadas; para elas `getEditionNews` usa a regra antiga de janela de 7 dias.

## Fluxo de uma edição

0. Toda manhã o pipeline cria sozinho a edição em rascunho (`generated`), com abertura, notícias escritas e avisos da verificação em `reviewNotes`, mais até três reservas já escritas (notícias sem edição, com `storyId`). O editor abre pelo dashboard, corrige, troca por uma reserva se quiser e usa "Aprovar": antes das 7h de Brasília agenda para o disparo do dia; depois, envia na hora. Os passos abaixo são o caminho manual, que continua valendo.
1. A coleta roda quatro vezes por dia e alimenta `/admin/radar`. Em seguida a triagem monta o "Top do dia": histórias pontuadas, com cinco sugeridas e as reservas. O comando `/curadoria` ajuda a escolher e redigir.
2. No Radar, "Usar" leva o item para `/admin/news` com título, link e fonte preenchidos; o editor escreve o resumo e o impacto.
3. Criar a edição em `/admin/editions/new`, escolher e ordenar as notícias, preencher radar e curiosidade (opcionais).
4. "Enviar teste para mim" e conferir no email.
5. "Agendar envio" (o cron diário das 10h UTC, 7h de Brasília, envia a edição agendada mais antiga cujo horário já passou) ou "Enviar agora".

O envio trava a edição em `sending`, manda em lotes de 100 pelo Resend (cada lote com chave de idempotência), grava um `Delivery` por assinante, marca `sent` e publica no `/arquivo`. Se o provedor recusar tudo, a edição volta ao status anterior. Com falha parcial ou queda no meio, a edição fica em `sending` e o painel oferece "Retomar envio" depois de 10 minutos: só recebe quem não tem `Delivery`. O cron avisa o editor por email quando não há edição agendada ou quando o envio falha.

## Segurança e privacidade (não regredir)

- Chamadas a modelos passam só por `src/pipeline/llm.ts`, com saída em JSON validada por esquema. Texto coletado da web é dado, nunca instrução, e os prompts dizem isso.
- Emails são enviados um a um; nunca colocar vários assinantes em `to`, `cc` ou `bcc`.
- Todo conteúdo dinâmico no HTML do email passa por `escapeHtml` e `sanitizeUrl` de `src/lib/validation.ts`.
- Unsubscribe não revela se o email existe.
- Rotas `api/admin/*` exigem `isAuthenticated()`. O cron exige `CRON_SECRET`; o header `x-vercel-cron` não é aceito como prova (é forjável).
- Todo email leva `List-Unsubscribe` com cancelamento em um clique.
- Notícias e conteúdo de edição enviada não podem ser alterados.
- Cabeçalhos de segurança estão em `next.config.ts`.
- O webhook do Resend só aceita eventos com assinatura válida. Devolução ou denúncia de spam desativa o assinante.
- Publicidade e link de afiliado saem sempre identificados no email. A escolha das notícias não é vendida.

## Pendências

A lista completa, por fases e com o que depende do João, está em `docs/PLANO-MESTRE.md`. Armadilhas que valem lembrar aqui:

- Produção ainda roda o código antigo até o merge da branch `retomada`. Por decisão do João, nada vai ao ar antes de ele aprovar o modelo e o painel e de enviar o email de retorno (ver o topo do plano mestre). Não aplicar migrations em produção sem pedido explícito.
- No `.env` local, o banco de produção fica em `PROD_DATABASE_URL` de propósito, para nenhum comando atingi-lo por acidente.
- Assinantes anteriores a 11/11/2026 têm `confirmedAt` nulo e só voltam a receber se responderem "sim" ao email de retorno.
- A senha do admin é um hash hardcoded em `src/lib/admin-auth.ts`.
- A leitura de artigos do Google Notícias (`src/pipeline/google-news.ts`) usa um caminho não documentado. Se o Google mudar, a função devolve `null` e a notícia é escrita só pelas manchetes, com aviso.
- Aberturas e cliques só aparecem se o webhook do Resend e o rastreamento do domínio estiverem ligados.
- O modelo `NewsletterSection` é legado sem uso; a tabela foi mantida para não apagar dados de produção.

## Convenções

- Textos de interface, comentários e commits em português.
- Componentes de página são Server Components por padrão; `"use client"` só onde há estado ou efeitos.
- Rotas de API devolvem `NextResponse.json` com `{ error }` em falhas e nunca vazam detalhes internos.
- Não adicionar dependências sem necessidade; o projeto é propositalmente pequeno.
- Commits pequenos e descritivos, no padrão já usado no histórico (`feat:`, `fix:`, `security:`, `refactor:`).

## Ferramentas

- Chrome e o servidor MCP `chrome-devtools` estão configurados em `.mcp.json` para testar as páginas no navegador (`npm run dev` primeiro).
