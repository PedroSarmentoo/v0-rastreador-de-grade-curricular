import { Disciplina } from '../../types';

// Histórico real (52 tentativas) usado como oráculo dos testes do CR.
// [periodo, cargaHorariaOficial, nota, aprovado]
// Valores esperados do portal da universidade: ver cr.test.ts
const T: [string, number, number, 0 | 1][] = [
  ['2022.2', 72, 71, 1], ['2022.2', 108, 20, 0], ['2022.2', 72, 70, 1], ['2022.2', 54, 80, 1], ['2022.2', 36, 89, 1], ['2022.2', 36, 100, 1],
  ['2023.1', 72, 70, 1], ['2023.1', 36, 82, 1], ['2023.1', 72, 85, 1], ['2023.1', 36, 96, 1], ['2023.1', 72, 87, 1],
  ['2023.2', 108, 73, 1], ['2023.2', 36, 79, 1], ['2023.2', 72, 78, 1], ['2023.2', 72, 95, 1], ['2023.2', 72, 89, 1], ['2023.2', 36, 89, 1], ['2023.2', 36, 0, 0],
  ['2024.1', 72, 71, 1], ['2024.1', 72, 80, 1], ['2024.1', 36, 85, 1], ['2024.1', 72, 14, 0], ['2024.1', 72, 40, 0],
  ['2024.2', 72, 3, 0], ['2024.2', 72, 60, 0], ['2024.2', 36, 82, 1], ['2024.2', 72, 90, 1], ['2024.2', 72, 80, 1], ['2024.2', 36, 87, 1],
  ['2025.1', 72, 72, 1], ['2025.1', 72, 73, 1], ['2025.1', 72, 20, 0], ['2025.1', 36, 83, 1], ['2025.1', 36, 88, 1], ['2025.1', 72, 42, 0], ['2025.1', 36, 95, 1],
  ['2025.2', 72, 72, 1], ['2025.2', 72, 0, 0], ['2025.2', 72, 84, 1], ['2025.2', 72, 87, 1],
  ['2026.1', 72, 90, 1], ['2026.1', 72, 17, 0], ['2026.1', 72, 79, 1], ['2026.1', 72, 90, 1], ['2026.1', 72, 95, 1],
  ['2026.2', 72, 75, 1], ['2026.2', 108, 93, 1], ['2026.2', 36, 88, 1], ['2026.2', 72, 100, 1], ['2026.2', 72, 78, 1], ['2026.2', 72, 69, 1], ['2026.2', 72, 73, 1],
];

/** Uma disciplina por tentativa: aprovadas viram "concluída", reprovadas viram reprovação. */
export const historicoReal: Disciplina[] = T.map(([periodo, ch, nota, aprovado], i) =>
  aprovado
    ? { id: `d${i}`, nome: `D${i}`, semestre: 1, preRequisitos: [], status: 'concluida', cargaHoraria: ch, notaFinal: nota, periodoAprovacao: periodo }
    : { id: `d${i}`, nome: `D${i}`, semestre: 1, preRequisitos: [], status: 'disponivel', cargaHoraria: ch, reprovacoes: [{ id: `r${i}`, motivo: 'nota', nota, periodo }] },
);
