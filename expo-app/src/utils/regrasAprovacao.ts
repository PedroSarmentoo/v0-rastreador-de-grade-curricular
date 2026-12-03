// Regras de aprovação por média.
//
// Até o 2º semestre de 2025 a média mínima para aprovação era 70.
// A partir do 1º semestre de 2026 (2026.1) passou a ser 60.
//
// Todo o app deve consultar estas funções em vez de usar 60/70 fixos no código.

export const MEDIA_ANTIGA = 70;
export const MEDIA_ATUAL = 60;
export const PERIODO_INICIO_MEDIA_ATUAL = '2026.1';

/** Converte "2025.2" em { ano: 2025, semestre: 2 }. Retorna null se inválido. */
export function parsePeriodo(periodo?: string | null): { ano: number; semestre: 1 | 2 } | null {
  if (!periodo) return null;
  const m = /^(\d{4})\.([12])$/.exec(periodo.trim());
  if (!m) return null;
  return { ano: Number(m[1]), semestre: Number(m[2]) as 1 | 2 };
}

/**
 * Média mínima para aprovação no período informado.
 * Sem período conhecido, vale a regra atual.
 */
export function getMediaAprovacao(periodo?: string | null): number {
  const p = parsePeriodo(periodo);
  if (!p) return MEDIA_ATUAL;
  const inicio = parsePeriodo(PERIODO_INICIO_MEDIA_ATUAL)!;
  const antes = p.ano < inicio.ano || (p.ano === inicio.ano && p.semestre < inicio.semestre);
  return antes ? MEDIA_ANTIGA : MEDIA_ATUAL;
}

export function aprovadoPorNota(nota: number, periodo?: string | null): boolean {
  return nota >= getMediaAprovacao(periodo);
}

/**
 * Nota necessária na prova final, considerando
 * média final = (parcial + 2 × final) / 3 ≥ média de aprovação.
 * Retorna null se já está aprovado por média.
 */
export function notaNecessariaNaFinal(notaParcial: number, periodo?: string | null): number | null {
  const media = getMediaAprovacao(periodo);
  if (notaParcial >= media) return null;
  return (3 * media - notaParcial) / 2;
}

/** Texto curto explicando a regra, para mostrar na interface. */
export function descricaoRegra(periodo?: string | null): string {
  const media = getMediaAprovacao(periodo);
  return media === MEDIA_ATUAL
    ? `Média para aprovação: ${MEDIA_ATUAL} (regra vigente desde ${PERIODO_INICIO_MEDIA_ATUAL}).`
    : `Média para aprovação: ${MEDIA_ANTIGA} (regra anterior a ${PERIODO_INICIO_MEDIA_ATUAL}).`;
}
