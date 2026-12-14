import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseHistorico,
  mapearParaGrade,
  aplicarImportacao,
} from '../importarHistorico';
import { calcularCR } from '../cr';
import { disciplinasIniciais } from '../../data/disciplinas';
import {
  TEXTO_TSV,
  TEXTO_GRUDADO,
  ESPERADO_ID_POR_LINHA,
} from './fixtureHistoricoPortal';

test('parseHistorico(TEXTO_TSV) devolve 53 tentativas com linhas-chave corretas', () => {
  const comCabecalho = `Ano/Sem\tPeríodo\tDisciplina\tCH\tFaltas\tMédia\tSituação\n\n${TEXTO_TSV}\nLinha ignorável qualquer`;
  const tentativas = parseHistorico(comCabecalho);
  assert.equal(tentativas.length, 53);

  // Primeira linha
  assert.deepEqual(tentativas[0], {
    periodo: '2022.2',
    nome: 'Algoritmos e Estruturas de Dados I',
    cargaHoraria: 72,
    faltas: 0,
    media: 71,
    situacao: 'aprovado',
  });

  // Linha de 'Reprovado por Falta' (índice 17: TETA 2023/2)
  assert.deepEqual(tentativas[17], {
    periodo: '2023.2',
    nome: 'Técnicas de Elaboração de Trabalhos Acadêmicos',
    cargaHoraria: 36,
    faltas: 0,
    media: 0,
    situacao: 'reprovado_falta',
  });

  // Linha de 'Matrícula cancelada' (índice 47: Eletrônica 2026/2)
  assert.deepEqual(tentativas[47], {
    periodo: '2026.2',
    nome: 'Eletrônica',
    cargaHoraria: 72,
    faltas: 0,
    media: 0,
    situacao: 'cancelado',
  });
});

test('parseHistorico(TEXTO_GRUDADO) bate com TEXTO_TSV e marca linha ambígua', () => {
  const tsv = parseHistorico(TEXTO_TSV);
  const grudado = parseHistorico(TEXTO_GRUDADO);

  assert.equal(grudado.length, tsv.length);

  for (let i = 0; i < tsv.length; i++) {
    assert.deepEqual(
      {
        periodo: grudado[i].periodo,
        nome: grudado[i].nome,
        cargaHoraria: grudado[i].cargaHoraria,
        faltas: grudado[i].faltas,
        media: grudado[i].media,
        situacao: grudado[i].situacao,
      },
      {
        periodo: tsv[i].periodo,
        nome: tsv[i].nome,
        cargaHoraria: tsv[i].cargaHoraria,
        faltas: tsv[i].faltas,
        media: tsv[i].media,
        situacao: tsv[i].situacao,
      },
      `Divergência na linha ${i} (${tsv[i].nome})`
    );
  }

  // Cálculo I em 2023/2 (índice 11): '1081073,0' -> CH 108, faltas 10, média 73 e ambigua: true
  assert.equal(grudado[11].periodo, '2023.2');
  assert.equal(grudado[11].nome, 'Cálculo Integral e Diferencial I');
  assert.equal(grudado[11].cargaHoraria, 108);
  assert.equal(grudado[11].faltas, 10);
  assert.equal(grudado[11].media, 73);
  assert.equal(grudado[11].ambigua, true);
});

test('mapearParaGrade casa todas as linhas do oráculo (cancelado -> null)', () => {
  const tentativas = parseHistorico(TEXTO_TSV);
  const mapeado = mapearParaGrade(tentativas, disciplinasIniciais);

  const esperadoComCanceladoNull = ESPERADO_ID_POR_LINHA.map((id, i) =>
    tentativas[i].situacao === 'cancelado' ? null : id
  );

  assert.deepEqual(
    mapeado.map((item) => item.id),
    esperadoComCanceladoNull
  );
});

test('fim a fim: importar histórico e calcular CR bate com o portal (2026.2 = 83)', () => {
  const tentativas = parseHistorico(TEXTO_TSV);
  const mapeado = mapearParaGrade(tentativas, disciplinasIniciais);
  const resultado = aplicarImportacao(disciplinasIniciais, mapeado);

  const cr = calcularCR(resultado.disciplinas);
  const obtido: Record<string, number> = {};
  for (const s of cr.porSemestre) {
    obtido[s.periodo] = s.cr;
  }

  // O portal mostrava 80 em 2026.2 (provavelmente antes de todas as notas fecharem),
  // enquanto o app calcula 83 pela média ponderada de todas as notas lançadas no semestre.
  assert.deepEqual(obtido, {
    '2022.2': 62,
    '2023.1': 83,
    '2023.2': 76,
    '2024.1': 55,
    '2024.2': 64,
    '2025.1': 62,
    '2025.2': 61,
    '2026.1': 74,
    '2026.2': 83,
  });
  assert.equal(cr.acumulado, 69);
  assert.equal(cr.tentativas, 52);
});

test('aplicarImportacao é idempotente e não muta a entrada', () => {
  const snapshotOriginal = structuredClone(disciplinasIniciais);
  const mapeado = mapearParaGrade(parseHistorico(TEXTO_TSV), disciplinasIniciais);

  const primeira = aplicarImportacao(disciplinasIniciais, mapeado);
  assert.deepEqual(disciplinasIniciais, snapshotOriginal);

  const segunda = aplicarImportacao(primeira.disciplinas, mapeado);
  assert.deepEqual(segunda.disciplinas, primeira.disciplinas);
  assert.equal(segunda.aprovadasNovas, 0);
  assert.equal(segunda.reprovacoesNovas, 0);
});

test('aplicarImportacao não sobrescreve notaFinal já existente', () => {
  const comNotaManual = disciplinasIniciais.map((d) =>
    d.id === 'aed1'
      ? { ...d, status: 'concluida' as const, notaFinal: 95, periodoAprovacao: '2022.1' }
      : d
  );

  const mapeado = mapearParaGrade(parseHistorico(TEXTO_TSV), comNotaManual);
  const resultado = aplicarImportacao(comNotaManual, mapeado);

  const aed1 = resultado.disciplinas.find((d) => d.id === 'aed1');
  assert.ok(aed1);
  assert.equal(aed1.notaFinal, 95);
  assert.equal(aed1.periodoAprovacao, '2022.1');
});
