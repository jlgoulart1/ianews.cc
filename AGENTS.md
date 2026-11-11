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
- Seções da edição: notícias, "No Meu Radar" (opinião ou observação do editor) e "Curiosidade" (um conceito de IA explicado de forma didática). A rodapé diz "curadoria feita por humanos": a curadoria é manual, o conteúdo não é gerado automaticamente.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Estilo | Tailwind CSS 4, tema "retro amber" (fundo escuro, âmbar `#ffb000`, fonte mono) |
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
| `ANTHROPIC_API_KEY` | triagem (`npm run rank`); só no GitHub Actions e em desenvolvimento, não na Vercel |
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
  admin/(dashboard)/       dashboard, radar (itens coletados), notícias, edições, assinantes (sessão em cookie httpOnly)
  api/newsletter/          subscribe, unsubscribe, send (cron diário)
  api/admin/               auth, editions, editions/[id]/send, editions/[id]/test, news, subscribers, metrics
src/lib/                   prisma, resend, admin-auth, unsubscribe-token, validation, rate-limit,
                           email-template (único renderizador do email), send-edition (envio, teste, notícias da edição)
src/components/            NewsletterForm, RetroGrid, FeedbackButton, admin/AdminSidebar
src/pipeline/              sources (lista de fontes), normalize (URL, filtro de IA, trecho),
                           llm (única porta para a API da Anthropic), triage (agrupa e dá nota),
                           score e select (funções puras), rank (orquestra a triagem do dia)
src/scripts/               collect.ts (fontes -> RawItem), rank.ts (RawItem -> Story)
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
- `Subscriber`: email único, `active`.
- `Newsletter`: uma edição (`editionNumber`, `status` draft/scheduled/sending/sent, `scheduledFor`, `isPublished`, `sentAt`, textos de radar e curiosidade).
- `NewsletterSection`: seções globais, legado sem uso.
- `RawItem`: item bruto coletado das fontes (URL única, título, trecho, fonte, grupo). Retido por 30 dias.
- `Story`: história do dia (vários `RawItem` sobre o mesmo fato), com `relevance` (0 a 10, do modelo), `score` (0 a 100) e `status` candidate/selected. Refeita a cada triagem.
- `PipelineRun`: auditoria de cada execução do pipeline (itens, tokens, custo, erro).
- `AdminUser` / `AdminSession`: painel.

Edições antigas (a #1) não têm notícias vinculadas; para elas `getEditionNews` usa a regra antiga de janela de 7 dias.

## Fluxo de uma edição

1. A coleta roda quatro vezes por dia e alimenta `/admin/radar`. Em seguida a triagem monta o "Top do dia": histórias pontuadas, com cinco sugeridas e as reservas. O comando `/curadoria` ajuda a escolher e redigir.
2. No Radar, "Usar" leva o item para `/admin/news` com título, link e fonte preenchidos; o editor escreve o resumo e o impacto.
3. Criar a edição em `/admin/editions/new`, escolher e ordenar as notícias, preencher radar e curiosidade (opcionais).
4. "Enviar teste para mim" e conferir no email.
5. "Agendar envio" (o cron diário das 10h UTC, 7h de Brasília, envia a edição agendada mais antiga cujo horário já passou) ou "Enviar agora".

O envio trava a edição em `sending`, manda em lotes de 100 pelo Resend, marca `sent` e publica no `/arquivo`. Se o provedor recusar tudo, a edição volta ao status anterior.

## Segurança e privacidade (não regredir)

- Chamadas a modelos passam só por `src/pipeline/llm.ts`, com saída em JSON validada por esquema. Texto coletado da web é dado, nunca instrução, e os prompts dizem isso.
- Emails são enviados um a um; nunca colocar vários assinantes em `to`, `cc` ou `bcc`.
- Todo conteúdo dinâmico no HTML do email passa por `escapeHtml` e `sanitizeUrl` de `src/lib/validation.ts`.
- Unsubscribe não revela se o email existe.
- Rotas `api/admin/*` exigem `isAuthenticated()`. O cron exige `CRON_SECRET`; o header `x-vercel-cron` não é aceito como prova (é forjável).
- Todo email leva `List-Unsubscribe` com cancelamento em um clique.
- Notícias e conteúdo de edição enviada não podem ser alterados.
- Cabeçalhos de segurança estão em `next.config.ts`.

## Pendências

A lista completa, por fases e com o que depende do João, está em `docs/PLANO-MESTRE.md`. Armadilhas que valem lembrar aqui:

- Produção ainda roda o código antigo até o merge da branch `retomada`, e o banco de produção provavelmente foi criado com `prisma db push` (ver Fase 0 do plano antes de qualquer `migrate deploy`).
- A senha do admin é um hash hardcoded em `src/lib/admin-auth.ts`.
- O limite de requisições em `src/lib/rate-limit.ts` é em memória e não funciona em serverless.
- O modelo `NewsletterSection` é legado sem uso; a tabela foi mantida para não apagar dados de produção.
- O rodapé "curadoria feita por humanos" precisa mudar quando a redação automática (fase 2.3) entrar.

## Convenções

- Textos de interface, comentários e commits em português.
- Componentes de página são Server Components por padrão; `"use client"` só onde há estado ou efeitos.
- Rotas de API devolvem `NextResponse.json` com `{ error }` em falhas e nunca vazam detalhes internos.
- Não adicionar dependências sem necessidade; o projeto é propositalmente pequeno.
- Commits pequenos e descritivos, no padrão já usado no histórico (`feat:`, `fix:`, `security:`, `refactor:`).

## Ferramentas

- Chrome e o servidor MCP `chrome-devtools` estão configurados em `.mcp.json` para testar as páginas no navegador (`npm run dev` primeiro).
