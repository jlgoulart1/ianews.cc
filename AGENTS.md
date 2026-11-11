# IA News — guia para agentes

Newsletter **diária** e **gratuita**, em português, sobre inteligência artificial. Público-alvo: **pessoas leigas, empresários e profissionais** que não têm tempo de ler tudo sobre IA mas querem se manter informados. Cada edição traz as 3 a 5 notícias mais importantes do dia. Não é uma newsletter para público técnico.

Site: https://www.ianews.cc (deploy na Vercel, branch `main`).

## Linha editorial (vale para qualquer texto gerado)

- Linguagem simples. Toda sigla ou termo técnico é explicado na primeira vez (ex.: "RLHF" nunca aparece sem explicação).
- Cada pauta responde "o que mudou" (campo `summary`) e "o que isso muda para mim ou para minha empresa" (campo `whyItMatters`).
- Preferir poucas pautas com contexto a muitas pautas resumidas.
- Resumos 100% originais, nunca copiar frases da fonte. Sempre linkar a fonte original.
- Priorizar impacto real em mercado, trabalho e sociedade; incluir regulação e notícias do Brasil.
- Seções da edição: notícias, "No Meu Radar" (opinião ou observação do editor) e "Curiosidade" (um conceito de IA explicado de forma didática). A rodapé diz "curadoria feita por humanos": a curadoria é manual, o conteúdo não é gerado automaticamente.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Estilo | Tailwind CSS 4, tema "retro amber" (fundo escuro, âmbar `#ffb000`, fonte mono) |
| Banco | PostgreSQL via Prisma 5 (`prisma/schema.prisma`) |
| Email | Resend, remetente `IA News <newsletter@ianews.cc>` |
| Deploy | Vercel, cron em `vercel.json` |
| Curadoria | `rss-parser` em `src/scripts/fetch-news.ts` + comando `/curadoria` |

## Comandos

```bash
npm run dev          # servidor local em http://localhost:3000
npm run build        # prisma generate && next build
npm run lint         # eslint
npx tsc --noEmit     # typecheck
npx tsx src/scripts/fetch-news.ts   # gera src/rascunhos/curadoria-YYYY-MM-DD.md a partir dos feeds RSS
npx prisma studio    # inspecionar o banco
```

Antes de dar uma tarefa por concluída: `npx tsc --noEmit` e `npm run lint` devem passar.

## Variáveis de ambiente

Nunca commitar `.env*`. Necessárias:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Postgres |
| `RESEND_API_KEY` | envio de email |
| `UNSUBSCRIBE_SECRET` | assina o token HMAC do link de cancelamento |
| `CRON_SECRET` | obrigatória; a Vercel a envia como `Authorization: Bearer` no cron de `/api/newsletter/send` |
| `EMAIL_DRY_RUN` | opcional; com `1`, o envio só registra no log (desenvolvimento local) |
| `NEXT_PUBLIC_SITE_URL` | base dos links no email (ex.: `https://www.ianews.cc`) |

## Estrutura

```
src/app/
  page.tsx                 landing com formulário de inscrição
  newsletter/              página de inscrição
  arquivo/, arquivo/[id]/  edições públicas (status "sent" e isPublished)
  unsubscribe/             cancelamento via token na URL
  feedback/                formulário que envia email ao editor
  admin/(auth)/login       login do painel
  admin/(dashboard)/       dashboard, edições, assinantes, notícias (sessão em cookie httpOnly)
  api/newsletter/          subscribe, unsubscribe, send (cron diário)
  api/admin/               auth, editions, editions/[id]/send, editions/[id]/test, news, subscribers, metrics, sections
src/lib/                   prisma, resend, admin-auth, unsubscribe-token, validation, rate-limit,
                           email-template (único renderizador do email), send-edition (envio, teste, notícias da edição)
src/components/            NewsletterForm, RetroGrid, FeedbackButton, admin/AdminSidebar
src/scripts/fetch-news.ts  coleta RSS -> markdown
src/rascunhos/             rascunhos de curadoria e de edições (markdown)
emails/WeeklyDigest.tsx    template react-email (atualmente NÃO usado pelo envio)
prisma/                    schema e migrations
docs/scraper-diario.md     projeto da coleta automática diária e conta de infraestrutura
.claude/commands/curadoria.md  fluxo de curadoria diária
```

## Modelo de dados (resumo)

- `News`: notícia curada (título, resumo original, `whyItMatters`, fonte, URL única, `publishedAt`). Pertence a no máximo uma edição (`newsletterId`), na ordem `position`.
- `Subscriber`: email único, `active`.
- `Newsletter`: uma edição (`editionNumber`, `status` draft/scheduled/sending/sent, `scheduledFor`, `isPublished`, `sentAt`, textos de radar e curiosidade).
- `NewsletterSection`: seções globais, legado sem uso.
- `AdminUser` / `AdminSession`: painel.

Edições antigas (a #1) não têm notícias vinculadas; para elas `getEditionNews` usa a regra antiga de janela de 7 dias.

## Fluxo de uma edição

1. Curadoria: `npx tsx src/scripts/fetch-news.ts` + `/curadoria` (manual, hoje) ou a coleta automática descrita em `docs/scraper-diario.md` (futuro).
2. Cadastrar as notícias em `/admin/news`.
3. Criar a edição em `/admin/editions/new`, escolher e ordenar as notícias, preencher radar e curiosidade (opcionais).
4. "Enviar teste para mim" e conferir no email.
5. "Agendar envio" (o cron diário das 10h UTC, 7h de Brasília, envia a edição agendada mais antiga cujo horário já passou) ou "Enviar agora".

O envio trava a edição em `sending`, manda em lotes de 100 pelo Resend, marca `sent` e publica no `/arquivo`. Se o provedor recusar tudo, a edição volta ao status anterior.

## Segurança e privacidade (não regredir)

- Emails são enviados um a um; nunca colocar vários assinantes em `to`, `cc` ou `bcc`.
- Todo conteúdo dinâmico no HTML do email passa por `escapeHtml` e `sanitizeUrl` de `src/lib/validation.ts`.
- Unsubscribe não revela se o email existe.
- Rotas `api/admin/*` exigem `isAuthenticated()`. O cron exige `CRON_SECRET`; o header `x-vercel-cron` não é aceito como prova (é forjável).
- Todo email leva `List-Unsubscribe` com cancelamento em um clique.
- Notícias e conteúdo de edição enviada não podem ser alterados.
- Cabeçalhos de segurança estão em `next.config.ts`.

## Pendências conhecidas (nov/2026)

Resolvido em 11/11/2026: unsubscribe no Next 16, cron (aceitava só POST e nunca rodou), cadastro de notícias, relação explícita edição-notícia, migration de alinhamento, template de email único, envio em lotes com `List-Unsubscribe`.

Em aberto, em ordem de prioridade:

1. **Aplicar a migration em produção.** `20261111120000_edicoes_e_relacao_noticias` é idempotente. Se o banco de produção nunca usou `migrate` (foi criado com `db push`), marque as duas primeiras como aplicadas com `prisma migrate resolve --applied <nome>` e depois rode `prisma migrate deploy`.
2. **Configurar `CRON_SECRET` na Vercel**, sem ela o cron devolve 401.
3. **Coleta automática diária**: projeto em `docs/scraper-diario.md`, não implementado.
4. **Senha do admin hardcoded** (hash bcrypt) em `src/lib/admin-auth.ts`. Mover para variável de ambiente.
5. **Confirmação de inscrição por email e email de boas-vindas** não existem.
6. **Sem registro de entrega por assinante.** Falha parcial de lote aparece só no log e na resposta do envio; reenviar a edição não é possível depois de `sent`.
7. **Rate limit em memória** (`src/lib/rate-limit.ts`) não funciona em serverless.
8. **Código morto**: `Header`, `Footer`, `NewsCard`, `ParticleNetwork`, `DataStream` (os dois últimos puxam `three`), `emails/WeeklyDigest.tsx`, tela e API de `sections`, modelo `NewsletterSection`, `prisma/dev.db` commitado.
9. **Rodapé "curadoria feita por humanos"** precisa ser revisto quando a redação automática entrar.

## Convenções

- Textos de interface, comentários e commits em português.
- Componentes de página são Server Components por padrão; `"use client"` só onde há estado ou efeitos.
- Rotas de API devolvem `NextResponse.json` com `{ error }` em falhas e nunca vazam detalhes internos.
- Não adicionar dependências sem necessidade; o projeto é propositalmente pequeno.
- Commits pequenos e descritivos, no padrão já usado no histórico (`feat:`, `fix:`, `security:`, `refactor:`).

## Ferramentas

- Chrome e o servidor MCP `chrome-devtools` estão configurados em `.mcp.json` para testar as páginas no navegador (`npm run dev` primeiro).
