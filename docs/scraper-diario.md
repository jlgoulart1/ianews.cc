# Projeto: coleta diária de notícias e infraestrutura

Status: proposta (nov/2026). Nada deste documento está implementado ainda, exceto o fluxo de edição, agendamento e envio descrito em `AGENTS.md`.

## 1. Objetivo

Entregar toda manhã um email com as 3 a 5 notícias de IA que realmente importam, para quem não tem tempo de acompanhar tudo. O sistema faz o trabalho pesado (ler centenas de fontes, descartar ruído, redigir um rascunho). Uma pessoa revisa e aprova em 5 a 10 minutos.

Princípios:

- **Humano aprova, máquina prepara.** Nenhuma edição sai sem aprovação. Se ninguém aprovar, não há envio naquele dia.
- **Importância se mede, não se adivinha.** Uma história coberta por várias fontes independentes vale mais que um post isolado.
- **Só fatos que estão na fonte.** O texto gerado é checado contra o artigo original antes de chegar ao editor.
- **Respeito às fontes.** RSS e APIs públicas primeiro. Guardamos título, link e trecho; nunca republicamos o artigo. Resumo sempre original, com link.

## 2. Linha do tempo de um dia (horário de Brasília)

| Hora | Etapa | Onde roda |
| --- | --- | --- |
| 00h, 06h, 12h, 18h | Coleta das fontes | GitHub Actions |
| 05h30 | Agrupamento, pontuação, seleção e redação do rascunho | GitHub Actions |
| 05h45 | Aviso ao editor por email com link do rascunho | Resend |
| até 07h | Editor revisa no painel e clica em "Agendar envio" | Painel `/admin` |
| ~07h | Envio da edição agendada | Cron da Vercel (já implementado) |

A coleta e a redação rodam fora da Vercel porque passam do tempo limite de uma função e porque o plano Hobby só permite cron uma vez por dia. GitHub Actions executa o mesmo código TypeScript do repositório, sem servidor para manter.

## 3. Arquitetura

```
 Fontes (RSS, APIs)                Postgres                     Painel / Email
┌──────────────────┐  coleta   ┌──────────────┐
│ blogs oficiais   │──────────▶│ RawItem      │
│ imprensa BR/int. │           │ (bruto,      │
│ regulação        │           │  deduplicado)│
│ agregadores      │           └──────┬───────┘
└──────────────────┘                  │ agrupa por história
                                      ▼
                               ┌──────────────┐  pontua + seleciona
                               │ Story        │────────────┐
                               └──────────────┘            ▼
                                                    ┌──────────────┐  redige + verifica
                                                    │ top 3 a 5    │──────────┐
                                                    └──────────────┘          ▼
                                                                       ┌──────────────┐
                                                                       │ News +       │──▶ editor aprova ──▶ cron envia
                                                                       │ Newsletter   │
                                                                       │ (rascunho)   │
                                                                       └──────────────┘
```

### 3.1 Coleta

Um script (`src/scripts/pipeline/collect.ts`) lê todas as fontes ativas e grava itens novos. Substitui o atual `fetch-news.ts`.

Fontes, por grupo. A URL exata de cada feed deve ser validada na implementação; feeds mudam e alguns sites não têm RSS.

| Grupo | Exemplos | Peso |
| --- | --- | --- |
| Blogs oficiais | OpenAI, Anthropic, Google, Meta, Microsoft, Nvidia | alto (fonte primária) |
| Imprensa brasileira | Folha Tec, G1 Tecnologia, Estadão Link, Tecnoblog, Canaltech, Olhar Digital, MIT Technology Review Brasil | alto (relevância local) |
| Regulação e governo | ANPD, Agência Senado, Agência Câmara, Banco Central | alto quando há novidade |
| Imprensa internacional | TechCrunch, The Verge, Wired, Ars Technica, Reuters Tech | médio |
| Sinais de repercussão | Google News RSS (busca "inteligência artificial"), Hacker News API, Techmeme | usado só para medir repercussão |

Regras de coleta:

- RSS ou API sempre que existir. Raspagem de HTML só como último recurso, respeitando `robots.txt`, com identificação no User-Agent e no máximo uma requisição por fonte por execução.
- Normalizar a URL (remover parâmetros de rastreio) e deduplicar por URL e por hash do título.
- Fonte com erro não derruba a execução; três falhas seguidas geram alerta ao editor.
- Itens brutos com mais de 30 dias são apagados.

### 3.2 Agrupamento e pontuação

Volume esperado: 200 a 400 itens por dia. Quase tudo é ruído para o nosso público (rodadas de investimento, papers, lançamentos de nicho).

1. **Triagem e agrupamento.** Um modelo rápido e barato (Claude Haiku 5.5) recebe título e trecho de cada item e devolve, em JSON estruturado: a qual história o item pertence, categoria, e uma nota de 0 a 10 de relevância para o público.
2. **Pontuação da história.** Combina sinais objetivos com a nota do modelo:

| Sinal | Peso sugerido |
| --- | --- |
| Número de fontes independentes cobrindo a história | 35% |
| Relevância para leigos, empresários e profissionais (nota do modelo) | 30% |
| Peso das fontes (primária e brasileira valem mais) | 15% |
| Recência (últimas 24 horas) | 10% |
| Repercussão em agregadores | 10% |

Rubrica de relevância entregue ao modelo:

- Sobe: muda algo que a pessoa pode usar hoje, afeta emprego ou custo de uma empresa comum, regulação brasileira, golpes e segurança, ferramentas populares (ChatGPT, Gemini, Copilot, WhatsApp).
- Desce: rodada de investimento sem efeito prático, benchmark, paper sem aplicação, disputa interna de empresa, rumor sem fonte.

3. **Seleção.** As 5 melhores histórias, com regras de diversidade: no máximo uma por empresa, ao menos uma do Brasil quando houver, e nada que já saiu em edição dos últimos 7 dias. Em dia fraco, a edição sai com 3. As histórias seguintes ficam como "reservas" para o editor trocar.

### 3.3 Redação e verificação

Para cada história selecionada, o script baixa o texto de até 3 fontes e pede ao modelo de redação (Claude Opus 5.5) um JSON com:

- `title`: título em português, sem jargão, até 80 caracteres.
- `summary`: o que aconteceu, em 2 ou 3 frases.
- `whyItMatters`: o que muda para o leitor ou para a empresa dele, em 1 ou 2 frases.
- `source` e `originalUrl`: a fonte principal, de preferência em português.

O prompt carrega a linha editorial de `AGENTS.md` e uma regra dura: usar apenas fatos presentes nos textos fornecidos.

Depois, uma segunda chamada confere cada afirmação do resumo contra os textos de origem e marca o que não tem respaldo. Item com afirmação sem respaldo chega ao editor sinalizado em vermelho. O script também confere se o link responde.

### 3.4 Rascunho e aprovação

O script cria os registros em `News` já vinculados a uma `Newsletter` em rascunho, com assunto sugerido, e manda um email ao editor com o link do painel. O painel atual já cobre o resto: editar texto, reordenar, trocar notícia, enviar teste, agendar.

Dois ajustes pequenos no painel completam o fluxo:

- Mostrar no rascunho as histórias reservas e os avisos da verificação.
- Um botão "Aprovar e agendar para hoje às 7h".

### 3.5 Modelo de dados novo

```prisma
model Source {        // fonte monitorada
  id, name, feedUrl, group, weight, language, active, failCount, lastFetchedAt
}
model RawItem {       // item bruto coletado
  id, sourceId, url @unique, title, snippet, publishedAt, fetchedAt, storyId?
}
model Story {         // uma história = vários itens sobre o mesmo fato
  id, date, headline, category, score, sourceCount, status  // candidate | selected | used | discarded
}
model PipelineRun {   // auditoria de cada execução
  id, stage, startedAt, finishedAt, itemsIn, itemsOut, costUsd, error?
}
```

`News` ganha `storyId` opcional para rastrear de onde veio cada notícia publicada.

### 3.6 Segurança

- O conteúdo coletado é dado, nunca instrução. O prompt separa claramente texto de fonte e instrução, e a saída é JSON com esquema fixo.
- O script acessa o banco com um usuário próprio. Chaves ficam em segredos do GitHub Actions.
- Limite de gasto mensal configurado na conta da API.

## 4. Fases de entrega

| Fase | Entrega | Resultado para o editor |
| --- | --- | --- |
| 1 | Coleta, deduplicação e tabela de fontes | Lista do dia no painel, ordenada por data |
| 2 | Agrupamento, pontuação e seleção | "Top do dia" com reservas; editor ainda escreve |
| 3 | Redação, verificação e rascunho automático | Rascunho pronto às 5h45; editor só revisa |
| 4 | Métricas (aberturas e cliques via webhooks do Resend) e ajuste dos pesos | Pontuação aprende com o que o público clica |

Cada fase é útil sozinha. A fase 1 já elimina a parte mais demorada do trabalho manual.

## 5. Decisões em aberto

- **Rodapé "curadoria feita por humanos".** Com redação automática, a frase deixa de ser exata. Sugestão: "selecionado e revisado por humanos, com ajuda de IA".
- **Fim de semana.** O cron roda todo dia e só envia se houver edição agendada. Enviar só em dias úteis reduz o volume de email em cerca de 27% e o noticiário de sábado e domingo costuma ser fraco.
- **Envio sem aprovação.** Não recomendado no início. Reavaliar depois de 30 edições sem correção relevante do editor.
- **Confirmação de inscrição por email (double opt-in).** Recomendado antes de crescer: envio diário aumenta o risco de denúncia de spam, e o Gmail penaliza remetentes acima de 0,3% de denúncias.

## 6. Infraestrutura e custo

Valores em dólar, levantados em 11/11/2026. Os preços de Resend, Vercel e Neon vieram de busca na web e de guias de terceiros; confirme nas páginas oficiais antes de contratar.

### 6.1 Componentes

| Componente | Serviço | Plano inicial | Observação |
| --- | --- | --- | --- |
| Site, painel e API | Vercel | Hobby (grátis) | Uso não comercial. Com patrocínio ou anúncio, Pro a US$ 20/mês |
| Disparo diário | Cron da Vercel | incluso | Hobby permite uma execução por dia, em horário aproximado dentro da hora |
| Banco | Postgres (Neon) | Free | Volume de dados é pequeno; ver 6.4 |
| Coleta e redação | GitHub Actions | grátis | Cerca de 150 minutos por mês, dentro da cota gratuita |
| Email | Resend | Free até ~90 assinantes | O volume diário é o que define o custo; ver 6.2 |
| Modelos de IA | API da Anthropic | coberto pelo crédito existente | Sem custo adicional; ver 6.3 |
| Domínio | ianews.cc | já existente | SPF, DKIM e DMARC precisam estar corretos |

### 6.2 Email: o custo que cresce

Envio diário multiplica o volume: emails por mês = assinantes × 30.

| Assinantes | Emails por mês | Plano Resend | Custo mensal |
| --- | --- | --- | --- |
| até 90 | até 2.700 | Free (3.000/mês, limite de 100 por dia) | US$ 0 |
| 500 | 15.000 | Pro 50 mil | US$ 20 |
| 1.600 | 48.000 | Pro 50 mil | US$ 20 |
| 3.300 | 99.000 | Pro 100 mil | US$ 35 |
| 10.000 | 300.000 | faixas superiores | acima de US$ 200 (confirmar) |

O limite de 100 emails por dia do plano gratuito é o primeiro gargalo: com 101 assinantes o envio diário já não cabe. Acima de uns 3 mil assinantes, vale migrar o envio para o Amazon SES, que cobra cerca de US$ 0,10 por mil emails (300 mil emails por cerca de US$ 30). O código de envio está isolado em `src/lib/send-edition.ts`, então a troca é localizada.

### 6.3 Modelos de IA

Estimativa por dia, com preços da API em 11/2026 (Haiku 5.5: US$ 0,10 e US$ 0,50 por milhão de tokens de entrada e saída; Opus 5.5: US$ 4 e US$ 20).

| Etapa | Modelo | Entrada | Saída | Custo por dia |
| --- | --- | --- | --- | --- |
| Triagem de ~300 itens | Haiku 5.5 | ~40 mil tokens | ~10 mil | US$ 0,01 |
| Redação de 5 notícias (3 fontes cada) | Opus 5.5 | ~45 mil | ~15 mil | US$ 0,48 |
| Verificação das 5 notícias | Opus 5.5 | ~45 mil | ~5 mil | US$ 0,28 |
| **Total** | | | | **~US$ 0,77** |

Por mês: cerca de US$ 23 de consumo, independente do número de assinantes.

**Esse valor não entra no custo do projeto.** O editor já tem um crédito mensal de US$ 500 na API da Anthropic, e o pipeline usa menos de 5% dele. Consequências:

- Não há motivo para economizar em modelo. Redação e verificação ficam no Opus 5.5, sem API de lotes, para o rascunho sair rápido.
- Sobra folga para melhorar a qualidade: ler mais fontes por história, redigir as reservas também, ou gerar a seção "Curiosidade". Mesmo triplicando o consumo, fica em torno de US$ 70 dos US$ 500.
- Configurar um limite de gasto próprio para a chave do pipeline (por exemplo US$ 50 por mês), para um erro em loop não consumir o crédito usado em outros projetos.

### 6.4 Banco

| Dado | Volume | Tamanho estimado |
| --- | --- | --- |
| Itens brutos (retidos 30 dias) | ~300 por dia | ~10 MB |
| Notícias publicadas | ~150 por mês | menos de 1 MB por mês |
| Assinantes | 10 mil | ~2 MB |

Cabe com folga no plano gratuito (1 GB por projeto, segundo a documentação da Neon). Não há custo de banco no horizonte previsível.

### 6.5 Custo total por cenário

Custo adicional, já descontada a IA (coberta pelo crédito existente de US$ 500 por mês):

| Cenário | Assinantes | Email | Vercel | Total mensal |
| --- | --- | --- | --- | --- |
| Retomada | até 90 | US$ 0 | US$ 0 | US$ 0 |
| Crescimento | 1.500 | US$ 20 | US$ 0 | ~US$ 20 |
| Consolidado | 3.000 | US$ 35 | US$ 0 a 20 | ~US$ 35 a 55 |
| Escala (com SES) | 10.000 | ~US$ 30 | US$ 20 | ~US$ 50 |

O único custo que cresce é o email.

### 6.6 Custo que não é dinheiro

- **Tempo do editor:** 5 a 10 minutos por dia com o rascunho automático; 30 a 45 minutos sem ele.
- **Reputação de envio:** começar com a base atual e crescer aos poucos. Um salto brusco de volume em domínio parado há 10 meses pode cair em spam.

## Fontes dos preços

- Resend: https://resend.com/pricing
- Vercel, limites de cron: https://vercel.com/docs/cron-jobs/usage-and-pricing
- Neon, plano gratuito: https://neon.com/faqs/free-plan-limits-and-quotas
- API da Anthropic: https://platform.claude.com/docs/en/about-claude/pricing
