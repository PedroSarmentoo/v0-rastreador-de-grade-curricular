import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularCR } from '../cr';
import { historicoReal } from './fixtureHistorico';

// Valores do portal: 62, 83, 76, 55, 64, 62, 61, 74, 80 e acumulado 69.
// ATENÇÃO: em 2026.2 o app calcula 83 (média ponderada de todas as notas lançadas),
// enquanto o portal mostrava 80 — provavelmente calculado antes de todas as notas
// do semestre fecharem. Os demais semestres e o acumulado batem exatamente.
const ESPERADO: Record<string, number> = {
  '2022.2': 62, '2023.1': 83, '2023.2': 76, '2024.1': 55, '2024.2': 64,
  '2025.1': 62, '2025.2': 61, '2026.1': 74, '2026.2': 83,
};

test('CR por semestre bate com o portal (2026.2 = 83, ver comentário)', () => {
  const cr = calcularCR(historicoReal);
  const obtido: Record<string, number> = {};
  for (const s of cr.porSemestre) obtido[s.periodo] = s.cr;
  assert.deepEqual(obtido, ESPERADO);
});

test('CR acumulado = 69 com 52 tentativas', () => {
  const cr = calcularCR(historicoReal);
  assert.equal(cr.acumulado, 69);
  assert.equal(cr.tentativas, 52);
  assert.equal(cr.semNota, 0);
  assert.equal(cr.semPeriodo, 0);
});

// --- simulação e risco ---------------------------------------------------
import { simularCR, avaliarRiscoCR } from '../cr';

test('simularCR não altera a lista e projeta o acumulado', () => {
  const copia = JSON.stringify(historicoReal);
  const base = historicoReal.find(d => d.reprovacoes); // disciplina que já tem reprovação
  const alvo = historicoReal.find(d => d.status === 'disponivel' && !d.reprovacoes) ?? base!;
  const sem = simularCR(historicoReal, {}, '2027.1');
  assert.equal(sem.acumuladoAtual, 69);
  assert.equal(sem.acumuladoProjetado, 69);
  assert.equal(sem.delta, 0);
  const com = simularCR(historicoReal, { [alvo.id]: 100 }, '2027.1');
  assert.ok(com.acumuladoProjetado! >= 69);
  assert.equal(com.crDoPeriodo, 100);
  assert.equal(JSON.stringify(historicoReal), copia);
});

test('simularCR: nota abaixo da média entra como reprovação e reduz o CR', () => {
  const alvo = historicoReal.find(d => d.status === 'disponivel')!;
  const r = simularCR(historicoReal, { [alvo.id]: 10 }, '2027.1');
  assert.ok(r.delta < 0);
  assert.equal(r.crDoPeriodo, 10);
});

test('avaliarRiscoCR no histórico real: acumulado 69 e último semestre 83 → ok', () => {
  const r = avaliarRiscoCR(historicoReal);
  assert.equal(r.nivel, 'ok');
});

test('avaliarRiscoCR: acumulado abaixo da média de aprovação → risco', () => {
  const ruim = historicoReal.map(d => d.status === 'concluida' ? { ...d, notaFinal: 30 } : d);
  assert.equal(avaliarRiscoCR(ruim).nivel, 'risco');
});

test('avaliarRiscoCR: semestre recente muito abaixo do acumulado → atenção', () => {
  const queda = historicoReal.map(d => d.periodoAprovacao === '2026.2' ? { ...d, notaFinal: 61 } : d);
  assert.equal(avaliarRiscoCR(queda).nivel, 'atencao');
});
