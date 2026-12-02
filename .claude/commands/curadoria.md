# Curadoria de Notícias IA

Execute a curadoria diária de notícias de inteligência artificial. O leitor é leigo, empresário ou profissional sem tempo: poucas notícias, linguagem simples.

## Instruções

1. **Primeiro**, liste o que as fontes publicaram:
   ```bash
   npm run collect -- --dry
   ```
   Se houver banco configurado (`DATABASE_URL`), rode `npm run collect` e consulte a tabela `RawItem`, que traz todos os itens das últimas 72 horas.

2. **Depois**, para as candidatas mais fortes, leia o artigo original antes de resumir.

3. **Analise** todas as notícias coletadas e selecione as **3 a 5 mais importantes do dia** para o público brasileiro não técnico. Priorize as últimas 24 a 48 horas e ignore o que já saiu em edição anterior.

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

6. **Aguarde minha validação.** Depois de validadas, as notícias são cadastradas em `/admin/news` (o botão "Usar" em `/admin/radar` preenche título, link e fonte) e escolhidas na edição em `/admin/editions`.

## Critérios de Seleção
- Priorize notícias com impacto real no mercado/sociedade
- Evite notícias muito técnicas, de nicho ou só sobre investimento
- Prefira novidades sobre grandes players (OpenAI, Google, Meta, etc)
- Inclua regulamentações importantes
- Balance entre produtos, pesquisa e negócios
