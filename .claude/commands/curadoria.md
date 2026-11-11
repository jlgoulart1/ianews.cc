# Curadoria de Notícias IA

Execute a curadoria diária de notícias de inteligência artificial. O leitor é leigo, empresário ou profissional sem tempo: poucas notícias, linguagem simples.

## Instruções

1. **Primeiro**, execute o script de busca de notícias:
   ```bash
   npx tsx src/scripts/fetch-news.ts
   ```

2. **Depois**, leia o arquivo de curadoria mais recente em `src/rascunhos/curadoria-YYYY-MM-DD.md`

3. **Analise** todas as notícias do arquivo e selecione as **3 a 5 mais importantes do dia** para o público brasileiro não técnico. O script traz 7 dias de notícias; priorize as últimas 24 a 48 horas e ignore o que já saiu em edição anterior.

4. **Para cada notícia selecionada**, crie um resumo **100% ORIGINAL** em português seguindo estas regras:
   - **PROIBIDO PLAGIAR**: Não copie frases do texto original
   - Reescreva com suas próprias palavras
   - Mantenha o tom informativo e direto
   - Máximo de 2-3 frases por resumo, dizendo o que aconteceu
   - Explique qualquer sigla ou termo técnico
   - Escreva à parte uma frase "O que isso muda para você" (campo `whyItMatters`)

5. **Apresente o resultado** no seguinte formato:

```
## NOTÍCIAS DO DIA

### 1. [Título reescrito em português]
**Fonte:** [Nome da fonte] | **Data:** [DD/MM]
**Link:** [URL original]

[Seu resumo original de 2-3 frases]

**O que isso muda para você:** [1 ou 2 frases práticas]

---

[Repetir para cada notícia]
```

6. **Aguarde minha validação.** Depois de validadas, as notícias são cadastradas em `/admin/news` e escolhidas na edição em `/admin/editions`.

## Critérios de Seleção
- Priorize notícias com impacto real no mercado/sociedade
- Evite notícias muito técnicas, de nicho ou só sobre investimento
- Prefira novidades sobre grandes players (OpenAI, Google, Meta, etc)
- Inclua regulamentações importantes
- Balance entre produtos, pesquisa e negócios
