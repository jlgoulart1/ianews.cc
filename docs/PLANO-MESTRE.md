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

- [ ] 🧑 Aplicar as migrations no banco de produção: `npx prisma migrate deploy`, com a conexão direta da Neon (sem `-pooler`). Conferido em 11/11: o banco já está sob controle de migrations, com as duas antigas registradas; faltam as quatro novas, que só adicionam tabelas e colunas. Fazer uma branch do banco na Neon antes.
- [ ] 🧑 Configurar `CRON_SECRET` na Vercel (qualquer valor aleatório longo). Conferir `UNSUBSCRIBE_SECRET`, `RESEND_API_KEY` e `NEXT_PUBLIC_SITE_URL`.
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
- [ ] 🧑 Senha do admin fora do código: definir `ADMIN_PASSWORD_HASH` na Vercel, ou trocar por link mágico por email
- [ ] Aplicar migrations automaticamente no deploy (depende da Fase 0)
- [ ] Alertas: Sentry para erros e aviso quando o cron falhar ou não houver edição agendada
- [ ] Limite de requisições persistente (Upstash Redis) e desafio anti-robô na inscrição
- [ ] Atualizar o Prisma para a versão principal atual; Dependabot

## Fase 2 — Coleta automática de notícias

Detalhes em `docs/scraper-diario.md`.

- [x] 2.1 Coleta: fontes configuradas, itens brutos deduplicados no banco, tela "Radar" no painel com atalho para cadastrar a notícia (11/11)
- [ ] 🧑 2.1 Ativar a coleta agendada: criar o segredo `DATABASE_URL` no repositório do GitHub (Settings, Secrets, Actions)
- [x] 2.2 Agrupamento por história e pontuação de importância (Claude Haiku 5.5), "Top do dia" com reservas no Radar. Testado com modelo simulado (11/11)
- [x] 2.2 Triagem validada com o modelo real: 190 itens viraram 73 histórias em cerca de um minuto, por menos de 1 centavo de dólar (11/11)
- [ ] 🧑 2.2 Criar o segredo `ANTHROPIC_API_KEY` no GitHub para a triagem agendada
- [x] 2.3 Redação e verificação contra as fontes (Claude Opus 5.5), rascunho automático da edição e aviso ao editor. Validado com o modelo real: 5 notícias em cerca de 1 minuto, por US$ 0,28 (11/11)
- [ ] 🧑 2.3 Segredos opcionais no GitHub para o aviso por email: `RESEND_API_KEY` e `EDITOR_EMAIL`
- [ ] 2.3 Ler artigos que só chegam pelo Google Notícias (hoje viram notícia escrita só pela manchete, com aviso)
- [x] 2.4 Painel de revisão: edição em andamento no dashboard, abertura, correção de cada notícia no lugar, avisos da verificação e pré-visualização do email (11/11)
- [ ] 2.4 Botão "Aprovar e agendar para hoje" e troca por reservas na tela da edição
- [x] Rodapé trocado para "selecionado e revisado por humanos, com ajuda de IA" (11/11). 🧑 pode ajustar o texto em `src/lib/email-template.ts`

## Fase 3 — Entregabilidade e medição

- [x] Confirmação de inscrição por email; só confirmados recebem edições (11/11)
- [x] Email de retorno para a base antiga, com tela em `/admin/retorno`: teste, disparo único e contagem de respostas (11/11)
- [ ] Email de boas-vindas e pergunta opcional de cargo e setor
- [ ] Webhooks do Resend: entregas, aberturas, cliques, devoluções e denúncias por assinante; desativação automática
- [ ] Registro de envio por assinante, para retomar envio interrompido sem duplicar
- [ ] Limpeza de inativos com email de reconfirmação
- [ ] Painel de métricas por edição (abertura, cliques por notícia)

## Fase 4 — Crescimento

- [ ] Arquivo pronto para busca: endereço por número da edição, título e descrição próprios, imagem de compartilhamento, sitemap e RSS
- [ ] Analytics do site sem cookies
- [ ] Programa de indicação: link pessoal e contagem
- [ ] Texto pronto para LinkedIn e canal do WhatsApp gerado junto com a edição
- [ ] 🧑 Criar o canal no WhatsApp e a rotina de publicação no LinkedIn

## Fase 5 — Monetização

- [ ] Seção "ferramenta da semana" com link de afiliado sinalizado
- [ ] Espaço de patrocínio no template (bloco marcado como publicidade) e página "Anuncie"
- [ ] 🧑 Vercel Pro quando houver receita
- [ ] 🧑 Definir o primeiro produto próprio a partir dos dados de cargo e setor

## Decisões em aberto

| Decisão | Recomendação |
| --- | --- |
| Enviar em fim de semana | Só dias úteis no início |
| Rodapé "curadoria feita por humanos" | "Selecionado e revisado por humanos, com ajuda de IA" quando a 2.3 entrar |
| Envio sem aprovação humana | Não. Reavaliar após 30 edições |
| Migrar envio para Amazon SES | Acima de 3 mil assinantes |

## Registro

- **11/11/2026 (modelo de leitura)** João escolheu o modelo "Direto" entre três propostas, com foco em legibilidade. Aplicado aos emails de edição, retorno e confirmação. Em seguida o mesmo modelo foi levado ao site e ao painel, e a home passou a abrir com "Notícias sobre IA para quem não tem tempo de acompanhar".
- **11/11/2026 (noite)** Modelo final do email, painel de revisão, rascunho automático, confirmação de inscrição e email de retorno implementados e testados localmente com envio simulado. Nada aplicado em produção, por decisão do João.
- **11/11/2026** Diagnóstico completo. Fluxo de edição e envio reescrito e testado localmente. Projeto do scraper e conta de infra. Fundação técnica, coleta (2.1) e triagem (2.2) implementadas na branch `retomada`. A triagem foi validada com o modelo real.
