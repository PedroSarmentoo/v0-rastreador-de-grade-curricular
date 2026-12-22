# Estado operacional

## Projeto

- Objetivo: UniGrade, app para acompanhar a grade curricular, o CR e a previsão de formatura.
- Produção: https://www.unigrade.com.br (cada push na `main` publica pela Vercel, em 3 a 4 min).
- Código: `expo-app/`.
- Última atualização: 2026-12-22 11:52 BRT.

## Trabalho atual

- Tarefa ativa: Nenhuma.
- Estado: Pronta para iniciar.
- Último progresso (2026-12-22): oferta por semestre corrigida (`0ddc6ea`); botão "Montar plano" removido e cartão "Como funciona" incluído no simulador (`532d834`). Ambos em produção.
- Próximo passo: Pedro conferir a previsão de formatura no simulador com a própria conta.

## Decisões duráveis

- Períodos ímpares da matriz são ofertados sempre no 2º semestre do ano; pares, no 1º (Pedro, 2026-12-22). Regra em `semestreCivilDaOferta`, em `expo-app/src/utils/projecaoFormatura.ts`.
- Disciplinas com equivalência em outro curso continuam liberadas nos dois semestres (Pedro, 2026-12-22).
- Simulador sem montagem automática do plano: a escolha é manual (Pedro, 2026-12-22).

## Riscos ou bloqueios

- Simulador testado só com grade vazia, não com a conta do Pedro.
- Com plano parcial, as disciplinas sem semestre só são estimadas depois do último semestre escolhido, então a previsão pode piorar (no teste, de 2031.2 para 2032.1). Melhoria oferecida, sem decisão do Pedro.

## Últimas verificações

- 2026-12-22: `npm test` 26/26 e `npx tsc --noEmit` sem erros (em `expo-app/`); site em produção conferido após os dois deploys.
