# O que fazer para voltar ao ar

Lista do João, na ordem. Tudo o que é código já está na branch `retomada`. Ao abrir uma sessão nova com o Claude, peça: "leia docs/AMANHA.md e me ajude a seguir".

## 1. Revisar e aprovar (local)

- [ ] Subir o servidor local e olhar a home, o painel e a edição em rascunho
- [ ] Ler o email na pré-visualização da edição. Ajustar o que não gostar
- [ ] Ler o email de retorno em "Email de retorno" no painel
- [ ] Revisar o texto da página `/anuncie`
- [ ] Decidir: manter as 3 reservas por dia (rascunho custa cerca de US$ 0,45) ou reduzir

## 2. Preparar os serviços

- [ ] **Anthropic:** trocar a chave da API (a atual apareceu na conversa) e atualizar o segredo `ANTHROPIC_API_KEY` no GitHub e o `.env` local
- [ ] **Neon:** criar uma branch do banco como backup
- [ ] **Vercel**, variáveis de ambiente:
  - `CRON_SECRET`: valor aleatório longo
  - `ADMIN_PASSWORD_HASH`: hash bcrypt da senha nova do painel
  - `EDITOR_EMAIL`: seu email, para receber os alertas
  - `RESEND_WEBHOOK_SECRET`: vem do passo do Resend abaixo
  - conferir `UNSUBSCRIBE_SECRET`, `RESEND_API_KEY`, `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`
- [ ] **Resend:**
  - conferir SPF, DKIM e DMARC do domínio
  - criar o webhook para `https://www.ianews.cc/api/webhooks/resend` com os eventos delivered, opened, clicked, bounced e complained
  - ligar o rastreamento de aberturas e cliques no domínio
- [ ] **GitHub**, segredos do repositório: conferir `DATABASE_URL` e `ANTHROPIC_API_KEY`; criar `RESEND_API_KEY` e `EDITOR_EMAIL`

## 3. Colocar no ar

- [ ] Aplicar as 5 migrations em produção: `npx prisma migrate deploy` com a conexão direta da Neon, sem `-pooler`. Só adicionam tabelas e colunas. O Claude pode rodar, com a sua autorização
- [ ] Fazer o merge de `retomada` em `main` e conferir o deploy na Vercel
- [ ] Entrar no painel de produção com a senha nova

## 4. Email de retorno

- [ ] Em "Email de retorno", enviar o teste para você e conferir os dois links (sim e não)
- [ ] Disparar para a base antiga (6 assinantes)
- [ ] Acompanhar as respostas na mesma tela

## 5. Primeira edição

- [ ] Rodar a coleta manualmente no GitHub Actions (workflow "Coleta de notícias", botão "Run workflow") e conferir que o rascunho apareceu no painel
- [ ] Revisar, usar "Enviar teste para mim" e conferir no email, inclusive o link de cancelamento
- [ ] "Aprovar". Antes das 7h agenda para o dia; depois das 7h envia na hora
- [ ] No dia seguinte, conferir o resultado (entregas, aberturas, cliques) na tela da edição

## Depois

- Escolher o analytics do site. Sugestão: Vercel Analytics, sem cookies
- Criar o canal no WhatsApp e a rotina de LinkedIn. O texto pronto está na tela de cada edição
- O restante está em `docs/PLANO-MESTRE.md`

## Como subir o servidor local

```bash
docker start ianews-pg
export DATABASE_URL="postgresql://postgres:dev@localhost:5432/ianews" UNSUBSCRIBE_SECRET=local-secret CRON_SECRET=local-cron EMAIL_DRY_RUN=1 NEXT_PUBLIC_SITE_URL="http://localhost:3000"
export ADMIN_PASSWORD_HASH="$(node -e 'require("bcrypt").hash("ianews-local",10).then(h=>process.stdout.write(h))')"
npm run build && npx next start -p 3000
```

Login local: `admin` e `ianews-local`. Nenhum email real sai com `EMAIL_DRY_RUN=1`.
