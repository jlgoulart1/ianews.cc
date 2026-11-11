# Planejamento de implementação

Atualizado em 11/11/2026. Complementa o `docs/PLANO-MESTRE.md`: lá está **o que** fazer e o estado de cada item; aqui está **como** fazer cada um. Cada pacote abaixo é um conjunto de commits pequenos na branch `retomada`, entregue com testes, e só é marcado no plano mestre depois de `npm run typecheck`, `npm run lint`, `npm test` e `npm run build` passarem.

Tamanho: **P** até meio dia de trabalho, **M** um a dois dias, **G** três a cinco dias. 🧑 marca o que só o João pode fazer.

## 1. Ordem de execução

A ordem equilibra três coisas: destravar produção, reduzir o tempo diário do editor e só depois crescer.

| Ordem | Pacote | Tamanho | Depende de | Resultado |
| --- | --- | --- | --- | --- |
| 1 | A. Ir ao ar | P | 🧑 acesso a produção | Fluxo novo em produção, coleta rodando |
| 2 | B. Triagem e Top do dia | M | chave da API no ambiente | Radar ordenado por importância |
| 3 | C. Rascunho automático | G | B | Edição pronta às 5h45 para revisar |
| 4 | D. Segurança e operação | M | A | Login sem senha no código, alertas, limite real |
| 5 | E. Inscrição confirmada e boas-vindas | M | A | Base limpa, perfil do leitor |
| 6 | F. Métricas de entrega | M | A, 🧑 webhook no Resend | Aberturas e cliques por edição |
| 7 | G. Arquivo para busca | M | A | Tráfego orgânico |
| 8 | H. Indicação e redes | M | E, F | Crescimento por indicação |
| 9 | I. Monetização | M | F | Afiliados e patrocínio |
| 10 | J. Manutenção | P | A | Prisma atualizado, migrations no deploy |

B e C vêm antes de D a F porque são o que torna o envio diário sustentável para uma pessoa só. D, E e F podem ser feitos em paralelo com C se houver tempo.

```
A ──┬── B ── C
    ├── D
    ├── E ──┐
    ├── F ──┼── H
    │       └── I
    ├── G
    └── J
```

## 2. Regras para todos os pacotes

- **Migrations** sempre escritas à mão, idempotentes (`IF NOT EXISTS`), e validadas com `prisma migrate diff` contra um Postgres local até o diff ficar vazio.
- **Nada destrutivo** em tabela de produção sem pedido explícito do João.
- **Email**: todo template novo passa por `src/lib/email-template.ts` ou um arquivo irmão, com `escapeHtml` e `sanitizeUrl`. Teste local sempre com `EMAIL_DRY_RUN=1`.
- **IA**: SDK oficial `@anthropic-ai/sdk`, saída em JSON com esquema, texto de fonte tratado como dado e nunca como instrução. Todas as chamadas passam por um único módulo, que registra tokens e custo.
- **Segredos** nunca no código nem em commits: Vercel para o site, segredos do GitHub Actions para o pipeline.

---

## Pacote A — Ir ao ar (P) 🧑

Não há código a escrever; é a Fase 0 do plano mestre. Roteiro:

1. `git push -u origin retomada` e conferir se o workflow de CI passa no GitHub.
2. Backup do banco de produção (no Neon, criar uma branch do banco leva segundos).
3. Com a `DATABASE_URL` de produção no terminal:
   ```bash
   npx prisma migrate status
   ```
   Se disser que o banco não está sob controle de migrations:
   ```bash
   npx prisma migrate resolve --applied 20251227012747_init
   npx prisma migrate resolve --applied 20251228183651_add_admin_and_sections
   ```
   Depois, em qualquer caso: `npx prisma migrate deploy`.
4. Na Vercel: criar `CRON_SECRET`; conferir `UNSUBSCRIBE_SECRET`, `RESEND_API_KEY` e `NEXT_PUBLIC_SITE_URL=https://www.ianews.cc`.
5. No Resend: conferir SPF, DKIM e DMARC do domínio.
6. Merge de `retomada` em `main`; conferir o deploy.
7. No GitHub: criar o segredo `DATABASE_URL` e rodar o workflow "Coleta de notícias" manualmente uma vez.
8. Validação em produção: abrir `/admin/radar`, cadastrar uma notícia, criar uma edição, "Enviar teste para mim", clicar em "Cancelar inscrição" no email recebido.

**Pronto quando:** o teste chega na caixa de entrada, o cancelamento funciona e o Radar mostra itens.

**Se algo falhar:** a Vercel permite voltar ao deploy anterior em um clique; as migrations só adicionam colunas e tabelas, então o código antigo continua funcionando com o banco novo.

---

## Pacote B — Triagem e Top do dia (M)

Fase 2.2. Transforma 200 a 400 itens brutos em uma lista curta de histórias ordenadas por importância.

**Banco** (migration `historias`):

```prisma
model Story {
  id          String    @id @default(cuid())
  day         DateTime  @db.Date          // dia de referência (Brasília)
  headline    String                      // manchete neutra em português
  category    String                      // produto, regulacao, negocios, trabalho, seguranca, ciencia
  relevance   Int                         // 0 a 10, nota do modelo para o nosso público
  score       Float                       // pontuação final
  sourceCount Int
  status      String    @default("candidate") // candidate | selected | used | discarded
  items       RawItem[]
  createdAt   DateTime  @default(now())
  @@index([day, score])
}
// RawItem ganha: storyId String?, story Story? @relation(...)
model PipelineRun {
  id, stage, startedAt, finishedAt, itemsIn, itemsOut, inputTokens, outputTokens, costUsd, error?
}
```

**Arquivos novos:**

| Arquivo | Papel |
| --- | --- |
| `src/pipeline/llm.ts` | Cliente único da API: chamada com esquema JSON, repetição em erro transitório, registro de tokens e custo |
| `src/pipeline/triage.ts` | Monta os lotes de itens, chama o Haiku 5.5, valida a resposta |
| `src/pipeline/score.ts` | Função pura: sinais de uma história → pontuação. Pesos em constantes nomeadas |
| `src/pipeline/select.ts` | Função pura: histórias pontuadas → 5 selecionadas + reservas, com regras de diversidade |
| `src/scripts/rank.ts` | Orquestra: lê itens sem história das últimas 36 h, tria, agrupa, pontua, grava |
| `tests/score.test.ts`, `tests/select.test.ts` | Testes das funções puras |

**Como funciona a triagem:** os itens vão em lotes de cerca de 80, só com número, fonte e título. O modelo devolve, para cada item, um identificador de grupo (itens sobre o mesmo fato recebem o mesmo), categoria e nota de relevância segundo a rubrica de `docs/scraper-diario.md`. Uma segunda chamada curta recebe as manchetes dos grupos de todos os lotes e funde os que tratam do mesmo fato. Título e fonte bastam nessa etapa, o que mantém o custo em centavos.

**Pontuação** (função pura, testável): fontes independentes 35%, relevância 30%, peso das fontes 15%, recência 10%, repercussão 10%. Itens "via Google Notícias" contam como fonte independente pelo nome do veículo, com teto para um único agregador não dominar.

**Seleção:** no máximo uma história por empresa, ao menos uma do grupo `brasil` ou `regulacao` quando houver com nota mínima, nada cuja URL ou manchete já esteja em `News` dos últimos 7 dias.

**Painel:** `/admin/radar` ganha a seção "Top do dia" no topo: as histórias selecionadas e reservas, com pontuação, número de fontes e os links agrupados. O botão "Usar" continua levando ao cadastro. A lista bruta atual fica abaixo, recolhida.

**Agendamento:** novo passo no workflow de coleta das 5h (08h UTC), depois de `collect`. Segredo novo no GitHub: `ANTHROPIC_API_KEY` 🧑.

**Testes:** pontuação e seleção com casos fixos (empate, dia fraco, repetição de empresa, história já publicada). A triagem é testada com a resposta do modelo simulada, incluindo resposta malformada.

**Pronto quando:** rodando sobre a coleta de um dia real, as 5 primeiras histórias são defensáveis para o editor e o custo registrado em `PipelineRun` fica abaixo de 5 centavos de dólar.

**Risco:** agrupamento errado junta fatos diferentes. Mitigação: o editor vê os links de cada grupo no Radar, e a fusão entre lotes é conservadora (só funde com manchetes claramente equivalentes).

---

## Pacote C — Rascunho automático (G)

Fases 2.3 e 2.4. O editor acorda com a edição escrita.

**Banco** (migration `rascunho_automatico`): `News` ganha `storyId String?` e `reviewNotes String? @db.Text` (avisos da verificação). `Newsletter` ganha `generated Boolean @default(false)`.

**Arquivos novos:**

| Arquivo | Papel |
| --- | --- |
| `src/pipeline/article.ts` | Baixa a página da fonte e extrai o texto principal (`@mozilla/readability` + `linkedom`), com limite de tempo e de tamanho |
| `src/pipeline/write.ts` | Redação: Opus 5.5 recebe até 3 textos da história e a linha editorial; devolve `title`, `summary`, `whyItMatters`, fonte principal |
| `src/pipeline/verify.ts` | Verificação: segunda chamada lista cada afirmação do resumo e se ela tem respaldo nos textos; o que não tiver vira `reviewNotes` |
| `src/scripts/draft.ts` | Orquestra: para cada história selecionada, baixa, redige, verifica, confere o link, cria `News` e a `Newsletter` em rascunho, avisa o editor |
| `src/lib/notify.ts` | Email simples ao editor (rascunho pronto, falha de pipeline) |

**Regras de redação no prompt:** linha editorial do `AGENTS.md`; só fatos presentes nos textos fornecidos; siglas explicadas; título de até 80 caracteres; nunca copiar frases; fonte principal preferencialmente em português. O texto das fontes vai delimitado e declarado como dado.

**Falhas previstas:** página com paywall ou bloqueio usa só título e trecho do feed e marca "fonte não lida" em `reviewNotes`; história sem nenhuma fonte legível é trocada pela próxima reserva; se a redação falhar para todas, nenhum rascunho é criado e o editor recebe o aviso de falha.

**Painel:**

- Em `/admin/editions/[id]`, notícia com `reviewNotes` aparece com faixa vermelha e o texto do aviso.
- Botão "Aprovar e agendar para hoje às 7h", que salva e agenda em um clique.
- Lista de reservas da mesma data para trocar uma notícia sem sair da tela.

**Agendamento:** passo `draft` logo após `rank`, às 5h. O email ao editor sai por volta de 5h45 com o link do rascunho. Variável nova: `EDITOR_EMAIL`.

**Rodapé:** trocar "curadoria feita por humanos" por "selecionado e revisado por humanos, com ajuda de IA" em `email-template.ts` e nas páginas, depois da confirmação do João 🧑.

**Testes:** extração de texto com HTML de exemplo; redação e verificação com respostas simuladas; `draft` de ponta a ponta contra Postgres local com o modelo simulado. Uma execução real com a API antes de marcar como pronto.

**Pronto quando:** em cinco dias seguidos de execução real, o rascunho exige menos de 10 minutos de revisão e nenhuma afirmação sem respaldo passa sem aviso.

---

## Pacote D — Segurança e operação (M)

**D1. Login por link mágico** (substitui a senha no código). Variável `ADMIN_EMAILS` com os endereços autorizados. Tabela `LoginToken` (hash do token, email, validade de 15 minutos, uso único). Rotas `POST /api/admin/auth/request` (sempre responde igual, para não revelar quem é admin) e `GET /api/admin/auth/verify`. A tabela `AdminSession` e o cookie atuais são reaproveitados. Remove `bcrypt` e o hash de `admin-auth.ts`. 🧑 definir `ADMIN_EMAILS` na Vercel.

**D2. Limite de requisições persistente.** `@upstash/ratelimit` com Redis da Upstash (plano gratuito) atrás da mesma assinatura de `rateLimit()`. Sem as variáveis da Upstash, cai no limite em memória atual, para o desenvolvimento local não depender do serviço. Aplicar também em `/api/feedback`, que hoje não tem limite. 🧑 criar o banco na Upstash.

**D3. Anti-robô na inscrição.** Cloudflare Turnstile no `NewsletterForm` e verificação do token em `/api/newsletter/subscribe`. 🧑 criar o site no Turnstile.

**D4. Alertas.** Sentry (`@sentry/nextjs`) para erros do site. Um passo às 6h30 no GitHub Actions que avisa o editor se não houver edição agendada para o dia. O cron de envio passa a avisar por email quando falha.

**D5. Tratamento de falha parcial no envio.** Resolvido junto com o pacote F (registro por assinante).

---

## Pacote E — Inscrição confirmada e boas-vindas (M)

**Banco:** `Subscriber` ganha `confirmedAt DateTime?`, `role String?`, `sector String?`, `source String?`. A migration preenche `confirmedAt = subscribedAt` para quem já está ativo, para ninguém da base atual precisar reconfirmar.

**Fluxo:** a inscrição cria o assinante sem `confirmedAt` e envia o email de confirmação, com token assinado no mesmo esquema do cancelamento mais validade de 7 dias. A página `/confirmar` valida, marca `confirmedAt`, dispara o email de boas-vindas e mostra duas perguntas opcionais: cargo e setor. O envio de edições passa a filtrar `active` **e** `confirmedAt` preenchido.

**Arquivos:** `src/lib/subscribe-token.ts`, `src/lib/transactional-email.ts` (confirmação e boas-vindas), `src/app/confirmar/`, ajustes em `subscribe/route.ts` e `send-edition.ts`.

**Limpeza:** passo diário que apaga quem não confirmou em 7 dias.

**Testes:** token expirado e adulterado; reinscrição de quem cancelou; envio ignora não confirmados.

---

## Pacote F — Métricas de entrega (M)

**Banco:**

```prisma
model Delivery {       // um por assinante por edição
  id, newsletterId, subscriberId, resendId @unique, status, sentAt
  @@unique([newsletterId, subscriberId])
}
model EmailEvent {     // delivered, opened, clicked, bounced, complained
  id, deliveryId, type, url?, occurredAt
}
```

**Envio:** `send-edition.ts` grava uma `Delivery` por email com o identificador devolvido pelo Resend. Isso também permite **retomar um envio interrompido**: ao reenviar uma edição em `sending`, só recebem os assinantes sem `Delivery`.

**Webhook:** `POST /api/webhooks/resend`, com verificação da assinatura. Devolução permanente ou denúncia de spam desativa o assinante na hora. 🧑 cadastrar o webhook e ligar o rastreio de abertura e clique no Resend.

**Painel:** na edição enviada, taxa de entrega, abertura e cliques por notícia. No dashboard, evolução das últimas 30 edições e crescimento da base.

**Inativos:** quem não abre há 60 dias recebe um email de reconfirmação; sem resposta em 7 dias, é desativado.

**Retroalimentação:** cliques por categoria passam a ajustar os pesos da pontuação do pacote B (fase 4 do scraper).

---

## Pacote G — Arquivo pronto para busca (M)

- Endereço `/edicao/[numero]` com redirecionamento permanente do `/arquivo/[id]` atual.
- `generateMetadata` com título e descrição a partir da primeira notícia; imagem de compartilhamento gerada com `next/og` no tema âmbar.
- `sitemap.ts`, `robots.ts` e `feed.xml` (RSS das edições).
- Dados estruturados `NewsArticle` em cada edição.
- Chamada de inscrição no meio e no fim de cada edição.
- Analytics sem cookies (Vercel Analytics ou Plausible) com origem da inscrição gravada em `Subscriber.source`.

---

## Pacote H — Indicação e redes (M)

**Indicação:** `Subscriber` ganha `referralCode` único e `referredById`. O link `ianews.cc/?ref=CODIGO` grava a indicação na confirmação da inscrição (só conta indicado confirmado). O rodapé do email mostra o link pessoal e a contagem. Página `/indique` com as recompensas, a definir 🧑.

**Redes:** o pacote C passa a gerar também o texto do post de LinkedIn e o resumo de três linhas para o canal do WhatsApp, exibidos na tela da edição com botão de copiar. A publicação continua manual 🧑.

---

## Pacote I — Monetização (M)

- **Afiliados:** tabela `Tool` (nome, descrição, link de afiliado). Seção opcional "Ferramenta da semana" na edição, renderizada com o selo "link de afiliado".
- **Patrocínio:** tabela `Sponsor` e campo `sponsorId` na edição. Bloco no topo do template marcado como "Patrocinado". Página `/anuncie` com os números do pacote F.
- **Cliques rastreados** para relatório ao patrocinador, via pacote F.
- 🧑 Vercel Pro ao fechar o primeiro patrocínio.

---

## Pacote J — Manutenção (P)

- Atualizar o Prisma para a versão principal atual, seguindo o guia de migração, com a suíte de testes como rede de segurança.
- `prisma migrate deploy` no build da Vercel, só depois do pacote A.
- Dependabot semanal para npm e GitHub Actions.
- Banco separado para as prévias da Vercel 🧑.
- Remover o modelo legado `NewsletterSection` 🧑 confirmar que os dados não importam.

---

## 3. O que o João precisa providenciar, em um só lugar

| Quando | O quê |
| --- | --- |
| Agora (pacote A) | Push da branch, migrations em produção, `CRON_SECRET`, segredo `DATABASE_URL` no GitHub, merge |
| Antes do B | `ANTHROPIC_API_KEY` como segredo no GitHub e disponível no Codespace para testes |
| Antes do C | `EDITOR_EMAIL`; decisão sobre o texto do rodapé |
| Antes do D | `ADMIN_EMAILS`; contas na Upstash, no Turnstile e no Sentry |
| Antes do F | Webhook e rastreio ligados no Resend |
| H e I | Recompensas de indicação, canal do WhatsApp, parceiros de afiliados |

## 4. Marcos

| Marco | Pacotes | O que muda para o editor e o leitor |
| --- | --- | --- |
| **M1. No ar** | A | Newsletter diária funcionando com curadoria manual assistida pelo Radar |
| **M2. Curadoria em 10 minutos** | B, C | Rascunho pronto toda manhã |
| **M3. Operação confiável** | D, E, F, J | Base limpa, falhas avisadas, números por edição |
| **M4. Crescimento** | G, H | Busca orgânica e indicação trazendo assinantes |
| **M5. Receita** | I | Afiliados e primeiro patrocínio |
