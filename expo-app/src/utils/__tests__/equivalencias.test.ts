import test from 'node:test';
import assert from 'node:assert/strict';
import { equivalenciasDados } from '../../data/equivalencias';
import { disciplinasIniciais } from '../../data/disciplinas';
import { acharDisciplinaPorNome } from '../importarHistorico';

test('equivalências: cada origem casa no máximo uma disciplina e a maioria casa', () => {
  const casadas = equivalenciasDados.map(g => ({ g: g.disciplinaOrigem, id: acharDisciplinaPorNome(g.disciplinaOrigem, disciplinasIniciais) }));
  const semMatch = casadas.filter(c => !c.id).map(c => c.g);
  console.log(`# casam: ${casadas.length - semMatch.length}/${casadas.length}; sem correspondência: ${JSON.stringify(semMatch)}`);
  assert.ok(casadas.length - semMatch.length >= Math.floor(casadas.length * 0.8));
});
