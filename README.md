# IA News

Newsletter diária e gratuita com as notícias de inteligência artificial que importam, em linguagem simples. Site: https://www.ianews.cc

- **Plano do projeto:** [`docs/PLANO-MESTRE.md`](docs/PLANO-MESTRE.md)
- **Guia técnico e editorial (para pessoas e agentes):** [`AGENTS.md`](AGENTS.md)
- **Projeto da coleta automática e custos:** [`docs/scraper-diario.md`](docs/scraper-diario.md)

## Rodando localmente

```bash
docker run -d --name ianews-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=ianews -p 5432:5432 postgres:16-alpine
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev
```

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor local |
| `npm test` | testes |
| `npm run typecheck` e `npm run lint` | verificações |
| `npm run collect` | coleta as notícias das fontes para o banco |
| `npm run collect -- --dry` | mostra o que seria coletado, sem banco |
