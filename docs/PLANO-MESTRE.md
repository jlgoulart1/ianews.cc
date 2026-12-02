# Plano mestre da retomada do IA News

Atualizado em 11/11/2026. Este é o documento vivo do projeto: marque `[x]` ao concluir e registre a data. Itens com 🧑 dependem do João (acesso a produção, credenciais ou decisão).

**Objetivo:** newsletter diária e gratuita com as 3 a 5 notícias de IA mais importantes do dia, em linguagem simples, para quem não tem tempo de acompanhar tudo.

**Como implementar cada item:** `docs/PLANO-IMPLEMENTACAO.md` (ordem de execução, banco, arquivos, testes e dependências).

**Como trabalhamos:** desenvolvimento na branch `retomada`, em commits pequenos. `main` é produção (deploy automático na Vercel). Nada vai para `main` sem a Fase 0 concluída.

## Decisão de 11/11: nada vai ao ar antes de três coisas

1. O modelo do email e o painel de revisão aprovados pelo João.
2. O email de retorno enviado à base antiga, perguntando se quer continuar recebendo.
3. Só então a primeira edição diária. Só recebe quem respondeu "sim" ou confirmou a inscrição.

Ordem para ir ao ar: aprovar modelo e painel na branch, Fase 0 (migrations e merge), enviar teste do email de retorno para si, disparar o email de retorno em `/admin/retorno`, esperar as respostas, agendar a primeira edição.

## Fase 0 — Colocar no ar o que já está pronto

O código do novo fluxo de edição e envio está pronto e testado localmente. Falta produção.

- [ ] 🧑 Aplicar as migrations no banco de produção: `npx prisma migrate deploy`, com a conexão direta da Neon (sem `-pooler`). Conferido em 11/11: o banco já está sob controle de migrations, com as duas antigas registradas; faltam as seis novas, que só adicionam tabelas e colunas. Fazer uma branch do banco na Neon antes.
- [ ] 🧑 Configurar na Vercel: `CRON_SECRET` (qualquer valor aleatório longo), `EDITOR_EMAIL` (recebe os alertas) e `RESEND_WEBHOOK_SECRET`. Conferir `UNSUBSCRIBE_SECRET`, `RESEND_API_KEY` e `NEXT_PUBLIC_SITE_URL`.
- [ ] 🧑 No Resend: criar o webhook para `https://www.ianews.cc/api/webhooks/resend` (eventos delivered, opened, clicked, bounced, complained), copiar o segredo para `RESEND_WEBHOOK_SECRET` e ligar o rastreamento de aberturas e cliques no domínio.
- [ ] 🧑 Conferir SPF, DKIM e DMARC do domínio no painel do Resend.
- [x] Branch `retomada` enviada ao GitHub, com integração contínua rodando (11/11)
- [ ] 🧑 Revisar a branch `retomada`, fazer o merge em `main` e conferir o deploy.
- [ ] 🧑 Criar uma edição de teste no painel, usar "Enviar teste para mim" e validar o link de cancelamento.

## Fase 1 — Fundação técnica

- [x] Branch `retomada` com o trabalho de 11/11 commitado (11/11)
- [x] Remover código morto: componentes sem uso, three.js, react-email, tela e API de seções, SQLite commitado (11/11)
- [x] Testes automatizados das partes críticas: token de cancelamento, validação, template de email, envio (11/11)
- [x] Integração contínua no GitHub Actions: typecheck, lint, testes e build a cada push (11/11)
- [x] README real e `.env.example` (11/11)
- [ ] 🧑 Senha do admin fora do código: link mágico implementado em 02/12; definir `ADMIN_EMAILS` (ou `ADMIN_PASSWORD_HASH`) na Vercel para desativar a senha legada
- [ ] Aplicar migrations automaticamente no deploy (depende da Fase 0)
- [x] Alertas por email ao editor: cron sem edição agendada, envio com falha e falha da coleta no GitHub Actions (12/11)
- [ ] Sentry para erros de aplicação
- [x] Limite de requisições persistente, guardado no próprio Postgres, e campo-isca contra robôs na inscrição (12/11). Upstash e desafio visual ficam para quando houver abuso real
- [ ] Atualizar o Prisma para a versão principal atual (Dependabot já configurado em 02/12)

## Fase 2 — Coleta automática de notícias

Detalhes em `docs/scraper-diario.md`.

- [x] 2.1 Coleta: fontes configuradas, itens brutos deduplicados no banco, tela "Radar" no painel com atalho para cadastrar a notícia (11/11)
- [ ] 🧑 2.1 Ativar a coleta agendada: criar o segredo `DATABASE_URL` no repositório do GitHub (Settings, Secrets, Actions)
- [x] 2.2 Agrupamento por história e pontuação de importância (Claude Haiku 5.5), "Top do dia" com reservas no Radar. Testado com modelo simulado (11/11)
- [x] 2.2 Triagem validada com o modelo real: 190 itens viraram 73 histórias em cerca de um minuto, por menos de 1 centavo de dólar (11/11)
- [ ] 🧑 2.2 Criar o segredo `ANTHROPIC_API_KEY` no GitHub para a triagem agendada
- [x] 2.3 Redação e verificação contra as fontes (Claude Opus 5.5), rascunho automático da edição e aviso ao editor. Validado com o modelo real: 5 notícias em cerca de 1 minuto, por US$ 0,28 (11/11)
- [ ] 🧑 2.3 Segredos opcionais no GitHub para o aviso por email: `RESEND_API_KEY` e `EDITOR_EMAIL`
- [x] 2.3 Ler artigos que só chegam pelo Google Notícias: o link é resolvido para o endereço do veículo antes da leitura. Validado com o rascunho real (12/11). O caminho não é documentado pelo Google; se parar de funcionar, a notícia volta a ser escrita só pela manchete, com aviso
- [x] 2.4 Painel de revisão: edição em andamento no dashboard, abertura, correção de cada notícia no lugar, avisos da verificação e pré-visualização do email (11/11)
- [x] 2.4 Botão "Aprovar e agendar para hoje" (depois das 7h vira "Aprovar e enviar agora") e reservas já escritas na tela da edição (12/11)
- [x] Rodapé trocado para "selecionado e revisado por humanos, com ajuda de IA" (11/11). 🧑 pode ajustar o texto em `src/lib/email-template.ts`

## Fase 3 — Entregabilidade e medição

- [x] Confirmação de inscrição por email; só confirmados recebem edições (11/11)
- [x] Email de retorno para a base antiga, com tela em `/admin/retorno`: teste, disparo único e contagem de respostas (11/11)
- [x] Email de boas-vindas e pergunta opcional de cargo e setor (12/11)
- [x] Webhooks do Resend: entregas, aberturas, cliques, devoluções e denúncias por assinante; desativação automática (12/11)
- [x] Registro de envio por assinante, para retomar envio interrompido sem duplicar (12/11)
- [x] Limpeza de inativos com email de reconfirmação (02/12) — 60 dias sem abrir -> aviso; +7 dias sem resposta -> pausa; só roda quando há dados de abertura do webhook
- [x] Painel de métricas por edição (abertura, cliques por notícia) (12/11)

## Fase 4 — Crescimento

- [x] Arquivo pronto para busca: endereço por número da edição, título e descrição próprios, imagem de compartilhamento, sitemap e RSS (12/11)
- [ ] Analytics do site sem cookies
- [x] Programa de indicação: link pessoal no rodapé de cada edição e nas boas-vindas, contagem na tela de assinantes (12/11). Recompensas ficam para depois
- [x] Texto pronto para LinkedIn e canal do WhatsApp na tela da edição, montado sem chamada a modelo (12/11)
- [ ] 🧑 Criar o canal no WhatsApp e a rotina de publicação no LinkedIn

## Fase 5 — Monetização

- [x] Seção "ferramenta da semana" com link de afiliado sinalizado (12/11)
- [x] Espaço de patrocínio no template (bloco marcado como publicidade) e página "Anuncie" (12/11)
- [ ] 🧑 Vercel Pro quando houver receita
- [ ] 🧑 Definir o primeiro produto próprio a partir dos dados de cargo e setor

## Decisões em aberto

| Decisão | Recomendação |
| --- | --- |
| Enviar em fim de semana | Todos os dias (decisão de 01/12) |
| Rodapé "curadoria feita por humanos" | "Selecionado e revisado por humanos, com ajuda de IA" quando a 2.3 entrar |
| Envio sem aprovação humana | Não. Reavaliar após 30 edições |
| Migrar envio para Amazon SES | Acima de 3 mil assinantes |

## Registro

- **01/12/2026** Auditoria pré-lançamento e melhorias na branch `retomada`: modo escuro acessível e versão em texto puro nos emails, tempo de leitura e link "Ler no site", `replyTo` para o editor, correção do corte da base antiga e pausa de lotes no email de retorno, correção de IP no login e tema/honeypot/dry-run no feedback; novas fontes (Anthropic, Meta AI, Hugging Face, ANPD, Techmeme, Google Notícias EN), filtro de termos ampliado, deduplicação de assuntos entre dias, redação automática da seção "Curiosidade", promoção de reservas e concorrência controlada no rascunho. Nada aplicado em produção.

- **12/11/2026** Implementado o que faltava no código das fases 2 a 5: leitura de artigos do Google Notícias, reservas já escritas, aprovação em um clique, alertas ao editor, registro de envio por assinante com retomada, webhook e métricas do Resend, boas-vindas com pergunta de cargo e setor, indicação, limite de requisições no banco, arquivo pronto para busca (endereço por número, sitemap, RSS, imagem de compartilhamento), texto para redes, ferramenta da semana, patrocínio e página "Anuncie". Testado localmente com envio simulado. Uma migration nova, só aditiva. Nada aplicado em produção.

- **11/11/2026 (modelo de leitura)** João escolheu o modelo "Direto" entre três propostas, com foco em legibilidade. Aplicado aos emails de edição, retorno e confirmação. Em seguida o mesmo modelo foi levado ao site e ao painel, e a home passou a abrir com "Notícias sobre IA para quem não tem tempo de acompanhar".
- **11/11/2026 (noite)** Modelo final do email, painel de revisão, rascunho automático, confirmação de inscrição e email de retorno implementados e testados localmente com envio simulado. Nada aplicado em produção, por decisão do João.
- **11/11/2026** Diagnóstico completo. Fluxo de edição e envio reescrito e testado localmente. Projeto do scraper e conta de infra. Fundação técnica, coleta (2.1) e triagem (2.2) implementadas na branch `retomada`. A triagem foi validada com o modelo real.
