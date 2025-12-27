# Curadoria de Notícias IA

Execute a curadoria semanal de notícias de inteligência artificial.

## Instruções

1. **Primeiro**, execute o script de busca de notícias:
   ```bash
   npx tsx src/scripts/fetch-news.ts
   ```

2. **Depois**, leia o arquivo de curadoria mais recente em `src/rascunhos/curadoria-YYYY-MM-DD.md`

3. **Analise** todas as notícias do arquivo e selecione as **10 mais relevantes e impactantes** para o público brasileiro interessado em IA.

4. **Para cada notícia selecionada**, crie um resumo **100% ORIGINAL** em português seguindo estas regras:
   - **PROIBIDO PLAGIAR**: Não copie frases do texto original
   - Reescreva com suas próprias palavras
   - Mantenha o tom informativo e direto
   - Máximo de 2-3 frases por resumo
   - Destaque o impacto ou relevância da notícia

5. **Apresente o resultado** no seguinte formato:

```
## TOP 10 NOTÍCIAS DA SEMANA

### 1. [Título reescrito em português]
**Fonte:** [Nome da fonte] | **Data:** [DD/MM]
**Link:** [URL original]

[Seu resumo original de 2-3 frases]

---

[Repetir para as 10 notícias]
```

6. **Aguarde minha validação** antes de adicionar ao banco de dados.

## Critérios de Seleção
- Priorize notícias com impacto real no mercado/sociedade
- Evite notícias muito técnicas ou de nicho
- Prefira novidades sobre grandes players (OpenAI, Google, Meta, etc)
- Inclua regulamentações importantes
- Balance entre produtos, pesquisa e negócios
