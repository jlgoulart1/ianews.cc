# Plano mestre da retomada do IA News

Atualizado em 11/11/2026. Este é o documento vivo do projeto: marque `[x]` ao concluir e registre a data. Itens com 🧑 dependem do João (acesso a produção, credenciais ou decisão).

**Objetivo:** newsletter diária e gratuita com as 3 a 5 notícias de IA mais importantes do dia, em linguagem simples, para quem não tem tempo de acompanhar tudo.

**Como implementar cada item:** `docs/PLANO-IMPLEMENTACAO.md` (ordem de execução, banco, arquivos, testes e dependências).

**Como trabalhamos:** desenvolvimento na branch `retomada`, em commits pequenos. `main` é produção (deploy automático na Vercel). Nada vai para `main` sem a Fase 0 concluída.

## Fase 0 — Colocar no ar o que já está pronto

O código do novo fluxo de edição e envio está pronto e testado localmente. Falta produção.

- [ ] 🧑 Aplicar as migrations no banco de produção. Se o banco nunca usou `migrate`: `npx prisma migrate resolve --applied 20251227012747_init`, o mesmo para `20251228183651_add_admin_and_sections`, e então `npx prisma migrate deploy`. As migrations novas são idempotentes.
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
- [ ] 🧑 2.2 Criar o segredo `ANTHROPIC_API_KEY` no GitHub e validar uma triagem real: `npm run rank`, conferir se as 5 sugeridas fazem sentido e ajustar o prompt em `src/pipeline/triage.ts` se preciso
- [ ] 2.3 Redação e verificação contra as fontes (Claude Opus 5.5), rascunho automático da edição às 5h45 e aviso ao editor
- [ ] 2.4 Botão "Aprovar e agendar para hoje" e avisos da verificação no painel
- [ ] 🧑 Decidir o texto do rodapé quando a redação automática entrar

## Fase 3 — Entregabilidade e medição

- [ ] Confirmação de inscrição por email e email de boas-vindas, com pergunta opcional de cargo e setor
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

- **11/11/2026** Diagnóstico completo. Fluxo de edição e envio reescrito e testado localmente. Projeto do scraper e conta de infra. Fundação técnica, coleta (2.1) e triagem (2.2) implementadas na branch `retomada`. A triagem ainda não rodou com o modelo real, por falta de chave da API no ambiente de desenvolvimento.
