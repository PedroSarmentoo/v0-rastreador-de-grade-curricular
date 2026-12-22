import test from 'node:test';
import assert from 'node:assert/strict';
import { caminhoCritico, periodoDe, projetarFormatura, proximoPeriodo, visaoDoSemestre, ofertaDoCurso, ritmoSugerido } from '../projecaoFormatura';
import { Disciplina } from '../../types';

const d = (id: string, status: Disciplina['status'], pre: string[] = []): Disciplina => ({
  id, nome: id, semestre: 1, preRequisitos: pre, status,
});

test('proximoPeriodo e periodoDe', () => {
  assert.equal(proximoPeriodo('2026.1'), '2026.2');
  assert.equal(proximoPeriodo('2026.2'), '2027.1');
  assert.equal(periodoDe(new Date(2026, 11, 20)), '2026.2');
  assert.equal(periodoDe(new Date(2026, 2, 1)), '2026.1');
});

test('caminho crítico ignora concluídas', () => {
  const lista = [d('a', 'concluida'), d('b', 'cursando', ['a']), d('c', 'bloqueada', ['b']), d('e', 'bloqueada', ['c']), d('f', 'disponivel')];
  assert.equal(caminhoCritico(lista), 3);
});

test('projeção: ritmo define semestres e cadeia limita o prazo', () => {
  const lista = [d('a', 'cursando'), d('b', 'bloqueada', ['a']), d('c', 'bloqueada', ['b']), d('e', 'bloqueada', ['c'])];
  // 3 planejadas com ritmo 6 caberiam em 1 semestre, mas a cadeia exige 3 após o atual
  const p = projetarFormatura(lista, 6, '2026.2');
  assert.equal(p.semestresRestantes, 4);
  assert.equal(p.periodoFormatura, '2028.1');
  assert.equal(p.linha[0].tipo, 'andamento');
  assert.equal(p.linha[p.linha.length - 1].tipo, 'formatura');
});

test('projeção: sem pendências não há formatura futura', () => {
  const p = projetarFormatura([d('a', 'concluida')], 6, '2026.2');
  assert.equal(p.periodoFormatura, null);
  assert.equal(p.linha.length, 0);
});

test('projeção: ritmo maior reduz semestres', () => {
  const lista = [d('a', 'cursando'), ...Array.from({ length: 12 }, (_, i) => d('x' + i, 'disponivel'))];
  assert.equal(projetarFormatura(lista, 4, '2026.2').semestresRestantes, 4);
  assert.equal(projetarFormatura(lista, 6, '2026.2').semestresRestantes, 3);
});

import { planoAutomatico, podeColocar, removerDoPlano, resultadoDoPlano } from '../projecaoFormatura';

test('plano: pré-requisito exige semestre anterior e remoção é em cascata', () => {
  const lista = [d('a', 'cursando'), d('b', 'disponivel'), d('c', 'bloqueada', ['b'])];
  const porId = new Map(lista.map((x) => [x.id, x]));
  assert.equal(podeColocar(lista[2], 1, {}, porId), false);
  assert.equal(podeColocar(lista[2], 2, { b: 1 }, porId), true);
  assert.equal(podeColocar(lista[2], 1, { b: 1 }, porId), false);
  assert.deepEqual(removerDoPlano('b', { b: 1, c: 2 }, lista), {});
});

test('resultado do plano: completo vs. estimado', () => {
  const lista = [d('a', 'cursando'), d('b', 'disponivel'), d('c', 'bloqueada', ['b'])];
  const completo = resultadoDoPlano(lista, { b: 1, c: 2 }, 6, '2026.2');
  assert.equal(completo.periodoFormatura, '2027.2');
  const parcial = resultadoDoPlano(lista, { b: 1 }, 6, '2026.2');
  assert.equal(parcial.naoAlocadas, 1);
  assert.equal(parcial.periodoEstimado, '2027.2');
  assert.deepEqual(planoAutomatico(lista, 6), { b: 1, c: 2 });
});

test('em dezembro o semestre atual já encerrou: parte do próximo e conta cursando como concluída', () => {
  const ds = [d('a', 'cursando'), d('b', 'disponivel', ['a'])];
  const v = visaoDoSemestre(ds, new Date(2026, 11, 20));
  assert.equal(v.encerrado, true);
  assert.equal(v.periodoAtual, '2027.1');
  const proj = projetarFormatura(v.disciplinas, 6, v.periodoAtual);
  assert.equal(proj.periodoFormatura, '2027.1');
  assert.ok(proj.linha.every((l) => l.periodo !== '2026.2'));
  const out = visaoDoSemestre(ds, new Date(2026, 9, 5));
  assert.equal(out.periodoAtual, '2026.2');
  assert.equal(out.encerrado, false);
});

test('oferta anual: disciplina só abre em um semestre do ano', () => {
  const oferta = ofertaDoCurso('Engenharia de Sistemas');
  const x: Disciplina = { id: 'x', nome: 'x', semestre: 2, preRequisitos: [], status: 'disponivel' };
  const y: Disciplina = { id: 'y', nome: 'y', semestre: 3, preRequisitos: [], status: 'disponivel' };
  assert.equal(oferta(x, '2027.1'), true);
  assert.equal(oferta(x, '2027.2'), false);
  assert.equal(oferta(y, '2027.2'), true);
  assert.equal(ofertaDoCurso('Sistemas de Informação')(x, '2027.2'), true);
  // y (só no .2) puxa a formatura para 2027.2 mesmo partindo de 2027.1
  assert.equal(projetarFormatura([y], 6, '2027.1', oferta).periodoFormatura, '2027.2');
  assert.equal(projetarFormatura([y], 6, '2027.1').periodoFormatura, '2027.1');
  // pré-requisito no .1 e dependente só no .2 => ambos no mesmo ano; dependente no .1 espera o ano seguinte
  const a: Disciplina = { id: 'a', nome: 'a', semestre: 2, preRequisitos: [], status: 'disponivel' };
  const b: Disciplina = { id: 'b', nome: 'b', semestre: 2, preRequisitos: ['a'], status: 'bloqueada' };
  assert.equal(projetarFormatura([a, b], 6, '2027.1', oferta).periodoFormatura, '2028.1');
});

test('períodos ímpares são ofertados só no 2º semestre do ano; pares, só no 1º', () => {
  const oferta = ofertaDoCurso('Engenharia de Sistemas');
  for (let semestre = 1; semestre <= 10; semestre++) {
    const x: Disciplina = { id: 'x', nome: 'x', semestre, preRequisitos: [], status: 'disponivel' };
    const impar = semestre % 2 === 1;
    assert.equal(oferta(x, '2027.1'), !impar, `${semestre}º período em 2027.1`);
    assert.equal(oferta(x, '2027.2'), impar, `${semestre}º período em 2027.2`);
  }
});

test('disciplinas com equivalência em outros cursos são ofertadas todo semestre', async () => {
  const { disciplinasIniciais } = await import('../../data/disciplinas');
  const { equivalenciasDados } = await import('../../data/equivalencias');
  const { acharDisciplinaPorNome } = await import('../importarHistorico');
  const oferta = ofertaDoCurso('Engenharia de Sistemas', disciplinasIniciais);
  const ids = new Set(equivalenciasDados.map((g) => acharDisciplinaPorNome(g.disciplinaOrigem, disciplinasIniciais)).filter(Boolean));
  assert.ok(ids.size > 10);
  for (const dd of disciplinasIniciais) {
    if (ids.has(dd.id)) assert.ok(oferta(dd, '2027.1') && oferta(dd, '2027.2'), dd.nome);
  }
  // alguma disciplina sem equivalência continua com oferta anual
  assert.ok(disciplinasIniciais.some((dd) => !ids.has(dd.id) && !(oferta(dd, '2027.1') && oferta(dd, '2027.2'))));
});

test('ritmo sugerido nunca fica abaixo de 6, mesmo com histórico leve', () => {
  const leve = [
    { ...d('a', 'concluida'), periodoAprovacao: '2025.1' },
    { ...d('b', 'concluida'), periodoAprovacao: '2025.1' },
    { ...d('c', 'concluida'), periodoAprovacao: '2025.2' },
    { ...d('e', 'concluida'), periodoAprovacao: '2025.2' },
  ]; // média histórica = 2 por semestre
  assert.equal(ritmoSugerido(leve), 6);
  const forte = Array.from({ length: 16 }, (_, i) => ({ ...d(`x${i}`, 'concluida'), periodoAprovacao: i < 8 ? '2025.1' : '2025.2' }));
  assert.equal(ritmoSugerido(forte), 8);
});
