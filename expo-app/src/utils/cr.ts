import { Disciplina } from '../types';
import { parsePeriodo } from './regrasAprovacao';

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
