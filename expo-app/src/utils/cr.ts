import { Disciplina } from '../types';
import { aprovadoPorNota, getMediaAprovacao, parsePeriodo } from './regrasAprovacao';

// Cálculo do CR (Coeficiente de Rendimento) no mesmo critério do portal da universidade:
//   CR = Σ(nota × carga horária) / Σ(carga horária)
// considerando TODAS as tentativas do período — aprovações e reprovações (por nota ou por falta).
// Matrículas canceladas não entram. O portal arredonda para inteiro.

const CH_PADRAO = 60; // usada quando a disciplina não tem carga horária cadastrada

export interface CRSemestre {
  periodo: string; // ex: "2025.2"
  cr: number;      // arredondado
  crExato: number;
  cargaHoraria: number;
  tentativas: number;
}

export interface ResultadoCR {
  porSemestre: CRSemestre[];
  acumulado: number | null;
  tentativas: number;           // tentativas usadas na conta
  semNota: number;              // reprovações sem nota — ficam de fora
  semPeriodo: number;           // notas sem semestre — contam no acumulado, mas não aparecem por semestre
}

interface Tentativa { periodo?: string; ch: number; nota: number }

export function calcularCR(disciplinas: Disciplina[]): ResultadoCR {
  const tentativas: Tentativa[] = [];
  let semNota = 0;

  for (const d of disciplinas) {
    const ch = d.cargaHoraria && d.cargaHoraria > 0 ? d.cargaHoraria : CH_PADRAO;

    // Nota final só vale quando a disciplina está concluída (nota de quem ainda cursa é parcial)
    if (d.status === 'concluida' && d.notaFinal !== undefined) {
      tentativas.push({ periodo: parsePeriodo(d.periodoAprovacao) ? d.periodoAprovacao : undefined, ch, nota: d.notaFinal });
    }

    for (const r of d.reprovacoes ?? []) {
      if (r.nota === undefined) { semNota++; continue; }
      tentativas.push({ periodo: parsePeriodo(r.periodo) ? r.periodo : undefined, ch, nota: r.nota });
    }
  }

  const soma = (lista: Tentativa[]) => {
    const pontos = lista.reduce((a, t) => a + t.nota * t.ch, 0);
    const horas = lista.reduce((a, t) => a + t.ch, 0);
    return { horas, exato: horas > 0 ? pontos / horas : 0 };
  };

  const grupos = new Map<string, Tentativa[]>();
  let semPeriodo = 0;
  for (const t of tentativas) {
    if (!t.periodo) { semPeriodo++; continue; }
    grupos.set(t.periodo, [...(grupos.get(t.periodo) ?? []), t]);
  }

  const porSemestre: CRSemestre[] = [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodo, lista]) => {
      const { horas, exato } = soma(lista);
      return { periodo, cr: Math.round(exato), crExato: exato, cargaHoraria: horas, tentativas: lista.length };
    });

  const total = soma(tentativas);
  return {
    porSemestre,
    acumulado: tentativas.length > 0 ? Math.round(total.exato) : null,
    tentativas: tentativas.length,
    semNota,
    semPeriodo,
  };
}

// ---------------------------------------------------------------------------
// Simulação: "e se eu tirar X nestas matérias, qual será meu CR?"
// ---------------------------------------------------------------------------

export interface SimulacaoCR {
  acumuladoAtual: number | null;
  acumuladoProjetado: number | null;
  /** projetado - atual (0 se algum dos dois não existir) */
  delta: number;
  /** CR do próprio período simulado (só com as notas hipotéticas) */
  crDoPeriodo: number | null;
}

/**
 * Projeta o CR acrescentando notas hipotéticas (id da disciplina -> nota 0..100) no `periodo`.
 * A nota conta como aprovação (se atinge a média do período) ou como reprovação — o CR do portal
 * inclui as duas. Disciplinas sem carga horária usam o padrão de 60h, como em calcularCR.
 * Não altera a lista original.
 */
export function simularCR(
  disciplinas: Disciplina[],
  notas: Record<string, number>,
  periodo: string,
): SimulacaoCR {
  const atual = calcularCR(disciplinas).acumulado;
  const simuladas: Disciplina[] = disciplinas.map((d) => {
    const nota = notas[d.id];
    if (nota === undefined || !Number.isFinite(nota) || nota < 0 || nota > 100) return d;
    if (aprovadoPorNota(nota, periodo)) {
      return { ...d, status: 'concluida', notaFinal: nota, periodoAprovacao: periodo };
    }
    return {
      ...d,
      reprovacoes: [...(d.reprovacoes ?? []), { id: `sim-${d.id}`, motivo: 'nota', nota, periodo }],
    };
  });
  const r = calcularCR(simuladas);
  const doPeriodo = r.porSemestre.find((s) => s.periodo === periodo);
  return {
    acumuladoAtual: atual,
    acumuladoProjetado: r.acumulado,
    delta: atual !== null && r.acumulado !== null ? r.acumulado - atual : 0,
    crDoPeriodo: doPeriodo ? doPeriodo.cr : null,
  };
}

// ---------------------------------------------------------------------------
// Alerta de risco
// ---------------------------------------------------------------------------

export type NivelRisco = 'ok' | 'atencao' | 'risco';

export interface RiscoCR {
  nivel: NivelRisco;
  mensagem: string;
}

/** Diferença (em pontos) entre o CR do último semestre e o acumulado que dispara o aviso de queda. */
const QUEDA_ALERTA = 5;

/**
 * Compara o CR acumulado com a média de aprovação do semestre mais recente e vê se o último
 * semestre está puxando o acumulado para baixo.
 */
export function avaliarRiscoCR(disciplinas: Disciplina[]): RiscoCR {
  const r = calcularCR(disciplinas);
  if (r.acumulado === null || r.porSemestre.length === 0) {
    return { nivel: 'ok', mensagem: 'Cadastre notas com semestre para acompanhar seu CR.' };
  }
  const ultimo = r.porSemestre[r.porSemestre.length - 1];
  const media = getMediaAprovacao(ultimo.periodo);
  if (r.acumulado < media) {
    return {
      nivel: 'risco',
      mensagem: `Seu CR acumulado (${r.acumulado}) está abaixo da média de aprovação (${media}).`,
    };
  }
  if (r.porSemestre.length > 1 && ultimo.cr <= r.acumulado - QUEDA_ALERTA) {
    return {
      nivel: 'atencao',
      mensagem: `O CR de ${ultimo.periodo} (${ultimo.cr}) está ${r.acumulado - ultimo.cr} pontos abaixo do acumulado (${r.acumulado}) e puxa a média para baixo.`,
    };
  }
  return { nivel: 'ok', mensagem: `CR acumulado ${r.acumulado}, acima da média de aprovação (${media}).` };
}
