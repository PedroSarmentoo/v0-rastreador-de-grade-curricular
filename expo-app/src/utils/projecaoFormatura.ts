import { Disciplina } from '../types';
import { parsePeriodo } from './regrasAprovacao';
import { equivalenciasDados } from '../data/equivalencias';
import { acharDisciplinaPorNome } from './importarHistorico';

// Projeção até a formatura: quantos semestres ainda faltam e quando o curso termina,
// dado um ritmo (disciplinas por semestre) e a cadeia de pré-requisitos.

export const RITMO_PADRAO = 6;
export const RITMO_MIN = 2;
export const RITMO_MAX = 10;

export interface SemestreProjetado {
  periodo: string;
  tipo: 'andamento' | 'planejado' | 'formatura';
  disciplinas: number;
}

export interface ProjecaoFormatura {
  restantes: number;          // disciplinas ainda não concluídas (inclui as em curso)
  planejadas: number;         // não concluídas e não em curso
  ritmo: number;
  caminhoCritico: number;     // maior cadeia de pré-requisitos pendentes (em semestres)
  semestresRestantes: number; // contando o semestre em andamento, se houver
  periodoFormatura: string | null;
  linha: SemestreProjetado[];
}

export function proximoPeriodo(periodo: string): string {
  const p = parsePeriodo(periodo);
  if (!p) return periodo;
  return p.semestre === 1 ? `${p.ano}.2` : `${p.ano + 1}.1`;
}

export function periodoDe(data: Date): string {
  return `${data.getFullYear()}.${data.getMonth() <= 5 ? 1 : 2}`;
}

/** Diz se a disciplina é ofertada em determinado período (ex.: "2027.1"). */
export type Oferta = (d: Disciplina, periodo: string) => boolean;
export const ofertaSempre: Oferta = () => true;

// Períodos da matriz de Eng. de Sistemas ofertados no 2º semestre do ano; os demais, no 1º.
const SEMESTRES_OFERTADOS_NO_SEGUNDO = [1, 3, 5, 6, 8, 10];

/** Mesma regra que o cálculo original: Sistemas de Informação oferta todo semestre; os demais, uma vez por ano. */
export function ofertaDoCurso(nomeCurso: string, disciplinas: Disciplina[] = []): Oferta {
  if (nomeCurso === 'Sistemas de Informação') return ofertaSempre;
  // Disciplinas com equivalência em outros cursos podem ser cursadas lá: contam como ofertadas todo semestre.
  const comEquivalencia = new Set<string>();
  if (nomeCurso === 'Engenharia de Sistemas') {
    for (const g of equivalenciasDados) {
      const id = acharDisciplinaPorNome(g.disciplinaOrigem, disciplinas);
      if (id) comEquivalencia.add(id);
    }
  }
  return (d, periodo) => {
    if (comEquivalencia.has(d.id)) return true;
    const p = parsePeriodo(periodo);
    if (!p) return true;
    const segundo = SEMESTRES_OFERTADOS_NO_SEGUNDO.includes(d.semestre);
    return segundo ? p.semestre === 2 : p.semestre === 1;
  };
}

/** Período do índice idx do plano (1 = próximo semestre se há curso em andamento; senão, o atual). */
export function periodoDoIndice(periodoAtual: string, emCurso: boolean, idx: number): string {
  let p = periodoAtual;
  for (let i = 0; i < (emCurso ? idx : idx - 1); i++) p = proximoPeriodo(p);
  return p;
}

/**
 * Semestre que serve de ponto de partida para projeções.
 * Dezembro em diante: o 2º semestre já terminou, então o próximo é o primeiro "futuro" e as
 * disciplinas ainda marcadas como cursando entram como concluídas (assume aprovação).
 */
export function visaoDoSemestre(disciplinas: Disciplina[], data: Date = new Date()) {
  const encerrado = data.getMonth() === 11;
  const atual = periodoDe(data);
  if (!encerrado) return { disciplinas, periodoAtual: atual, encerrado, periodoEncerrado: null as string | null };
  return {
    disciplinas: disciplinas.map((d) => (d.status === 'cursando' ? { ...d, status: 'concluida' as const } : d)),
    periodoAtual: proximoPeriodo(atual),
    encerrado,
    periodoEncerrado: atual,
  };
}

/** Maior sequência de pré-requisitos ainda pendentes (cada disciplina pendente conta 1 semestre). */
export function caminhoCritico(disciplinas: Disciplina[]): number {
  const porId = new Map(disciplinas.map((d) => [d.id, d]));
  const memo = new Map<string, number>();
  const visitando = new Set<string>();
  const prof = (id: string): number => {
    const d = porId.get(id);
    if (!d || d.status === 'concluida') return 0;
    const salvo = memo.get(id);
    if (salvo !== undefined) return salvo;
    if (visitando.has(id)) return 1; // ciclo inesperado: não trava
    visitando.add(id);
    let melhor = 0;
    for (const p of d.preRequisitos ?? []) melhor = Math.max(melhor, prof(p));
    visitando.delete(id);
    memo.set(id, melhor + 1);
    return melhor + 1;
  };
  let max = 0;
  for (const d of disciplinas) max = Math.max(max, prof(d.id));
  return max;
}

/** Ritmo médio já praticado: disciplinas concluídas por semestre com data conhecida. */
export function ritmoHistorico(disciplinas: Disciplina[]): number {
  const porPeriodo = new Map<string, number>();
  for (const d of disciplinas) {
    if (d.status !== 'concluida' || !parsePeriodo(d.periodoAprovacao)) continue;
    const k = d.periodoAprovacao as string;
    porPeriodo.set(k, (porPeriodo.get(k) ?? 0) + 1);
  }
  if (porPeriodo.size === 0) return RITMO_PADRAO;
  const total = [...porPeriodo.values()].reduce((a, b) => a + b, 0);
  return Math.min(RITMO_MAX, Math.max(RITMO_MIN, Math.round(total / porPeriodo.size)));
}

/**
 * Ritmo usado por padrão nas projeções: o seu ritmo médio, mas nunca abaixo de 6 disciplinas por semestre
 * (o teto que o cálculo original já assumia). Média baixa por semestres leves no histórico não deve
 * empurrar a formatura; quem quiser simular um ritmo menor ajusta manualmente.
 */
export function ritmoSugerido(disciplinas: Disciplina[]): number {
  return Math.max(RITMO_PADRAO, ritmoHistorico(disciplinas));
}

export function projetarFormatura(
  disciplinas: Disciplina[],
  ritmo: number,
  periodoAtual: string,
  oferta: Oferta = ofertaSempre,
): ProjecaoFormatura {
  const r = Math.min(RITMO_MAX, Math.max(RITMO_MIN, Math.round(ritmo)));
  const emCurso = disciplinas.filter((d) => d.status === 'cursando').length;
  const pend = disciplinas.filter((d) => d.status !== 'concluida' && d.status !== 'cursando');
  const planejadas = pend.length;
  const restantes = emCurso + planejadas;
  const critico = caminhoCritico(disciplinas);

  if (restantes === 0) {
    return { restantes, planejadas, ritmo: r, caminhoCritico: 0, semestresRestantes: 0, periodoFormatura: null, linha: [] };
  }

  const linha: SemestreProjetado[] = [];
  if (emCurso > 0) linha.push({ periodo: periodoAtual, tipo: 'andamento', disciplinas: emCurso });

  // Semestre a semestre: entram as disciplinas ofertadas no período, com pré-requisitos já
  // cumpridos em semestres anteriores; priorizam-se as que liberam mais disciplinas.
  const porId = new Map(disciplinas.map((d) => [d.id, d]));
  const dependentes = (id: string) => pend.filter((x) => (x.preRequisitos ?? []).includes(id)).length;
  const colocada = new Map<string, number>();
  let pool = [...pend];
  let periodo = emCurso > 0 ? proximoPeriodo(periodoAtual) : periodoAtual;
  for (let rodada = 1; pool.length > 0 && rodada <= 60; rodada++) {
    const liberadas = pool
      .filter((d) => oferta(d, periodo) && (d.preRequisitos ?? []).every((p) => {
        const x = porId.get(p);
        if (!x || x.status === 'concluida' || x.status === 'cursando') return true;
        const c = colocada.get(p);
        return c !== undefined && c < rodada;
      }))
      .sort((a, b) => dependentes(b.id) - dependentes(a.id) || a.semestre - b.semestre)
      .slice(0, r);
    for (const d of liberadas) colocada.set(d.id, rodada);
    pool = pool.filter((d) => !colocada.has(d.id));
    linha.push({ periodo, tipo: pool.length === 0 ? 'formatura' : 'planejado', disciplinas: liberadas.length });
    periodo = proximoPeriodo(periodo);
  }
  const ultimo = linha[linha.length - 1];
  if (ultimo.tipo === 'andamento') ultimo.tipo = 'formatura';

  return {
    restantes,
    planejadas,
    ritmo: r,
    caminhoCritico: critico,
    semestresRestantes: linha.length,
    periodoFormatura: ultimo.periodo,
    linha,
  };
}

// ---------------------------------------------------------------------------
// Simulador de formatura: "se eu cursar estas disciplinas, quando eu formo?"
// plano: id da disciplina -> índice do semestre (1 = próximo semestre após o atual).
// As disciplinas em curso contam como concluídas ao fim do semestre atual (índice 0).
// ---------------------------------------------------------------------------

export type Plano = Record<string, number>;

export function semestreMinimo(d: Disciplina, plano: Plano, porId: Map<string, Disciplina>): number | null {
  // menor índice em que a disciplina pode entrar; null se algum pré-requisito não está planejado
  let min = 1;
  for (const p of d.preRequisitos ?? []) {
    const pre = porId.get(p);
    if (!pre || pre.status === 'concluida' || pre.status === 'cursando') continue;
    const idx = plano[p];
    if (idx === undefined) return null;
    min = Math.max(min, idx + 1);
  }
  return min;
}

export function podeColocar(d: Disciplina, idx: number, plano: Plano, porId: Map<string, Disciplina>): boolean {
  const min = semestreMinimo(d, plano, porId);
  return min !== null && idx >= min;
}

/** Remove a disciplina e, em cascata, as que dependem dela e ficariam inválidas. */
export function removerDoPlano(id: string, plano: Plano, disciplinas: Disciplina[]): Plano {
  const porId = new Map(disciplinas.map((d) => [d.id, d]));
  const novo = { ...plano };
  delete novo[id];
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const k of Object.keys(novo)) {
      const d = porId.get(k);
      if (d && !podeColocar(d, novo[k], novo, porId)) { delete novo[k]; mudou = true; }
    }
  }
  return novo;
}

/** Disciplinas que ainda não foram concluídas nem estão em curso. */
export function pendentes(disciplinas: Disciplina[]): Disciplina[] {
  return disciplinas.filter((d) => d.status !== 'concluida' && d.status !== 'cursando');
}

/**
 * Monta um plano guloso: a cada semestre, as que liberam mais disciplinas primeiro, até `ritmo`,
 * respeitando a oferta do semestre. `base` mantém um plano parcial e `inicio` é o primeiro índice a preencher.
 */
export function planoAutomatico(
  disciplinas: Disciplina[],
  ritmo: number,
  oferta: Oferta = ofertaSempre,
  periodoDoIdx: (idx: number) => string = () => '',
  base: Plano = {},
  inicio = 1,
): Plano {
  const porId = new Map(disciplinas.map((d) => [d.id, d]));
  const pend = pendentes(disciplinas);
  const libera = (id: string) => pend.filter((x) => (x.preRequisitos ?? []).includes(id)).length;
  const plano: Plano = { ...base };
  const r = Math.min(RITMO_MAX, Math.max(RITMO_MIN, Math.round(ritmo)));
  for (let idx = inicio; idx <= 60 && Object.keys(plano).length < pend.length; idx++) {
    const periodo = periodoDoIdx(idx);
    const fila = pend
      .filter((d) => plano[d.id] === undefined && podeColocar(d, idx, plano, porId) && oferta(d, periodo))
      .sort((a, b) => libera(b.id) - libera(a.id) || a.semestre - b.semestre)
      .slice(0, r);
    for (const d of fila) plano[d.id] = idx;
  }
  return plano;
}

export interface ResultadoPlano {
  semestres: number;              // quantos semestres após o atual o plano usa
  naoAlocadas: number;            // pendentes sem semestre definido
  periodoFormatura: string | null; // se o plano estiver completo
  periodoEstimado: string | null;  // se faltar alocar: previsão levando as restantes no ritmo
}

export function resultadoDoPlano(
  disciplinas: Disciplina[],
  plano: Plano,
  ritmo: number,
  periodoAtual: string,
  oferta: Oferta = ofertaSempre,
): ResultadoPlano {
  const pend = pendentes(disciplinas);
  const emCurso = disciplinas.some((d) => d.status === 'cursando');
  const usados = pend.map((d) => plano[d.id]).filter((i): i is number => i !== undefined);
  const ultimo = usados.length ? Math.max(...usados) : 0;
  const naoAlocadas = pend.length - usados.length;
  const periodoIdx = (i: number) => periodoDoIndice(periodoAtual, emCurso, i);
  const fimPlano = ultimo > 0 ? periodoIdx(ultimo) : (emCurso ? periodoAtual : null);
  if (naoAlocadas === 0) return { semestres: ultimo, naoAlocadas, periodoFormatura: fimPlano, periodoEstimado: null };
  // As que faltam são completadas automaticamente depois do último semestre do plano.
  const completo = planoAutomatico(disciplinas, ritmo, oferta, periodoIdx, plano, ultimo + 1);
  const total = Math.max(ultimo, ...Object.values(completo));
  return { semestres: ultimo, naoAlocadas, periodoFormatura: null, periodoEstimado: periodoIdx(total) };
}
