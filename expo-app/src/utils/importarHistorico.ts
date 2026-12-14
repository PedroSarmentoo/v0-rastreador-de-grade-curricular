import { Disciplina } from '../types';

export type SituacaoHistorico =
  | 'aprovado'
  | 'reprovado_nota'
  | 'reprovado_falta'
  | 'cancelado'
  | 'outro';

export interface TentativaImportada {
  periodo: string;            // 'YYYY.S', ex.: '2022.2' (vem de 2022/2)
  nome: string;               // nome exato do histórico
  cargaHoraria: number;       // horas oficiais (72, 108, 36...)
  faltas: number;
  media: number;              // 0..100 (71,0 -> 71)
  situacao: SituacaoHistorico;
  ambigua?: boolean;          // true se a linha 'grudada' tinha mais de uma divisão possível
}

export interface ItemImportacao {
  tentativa: TentativaImportada;
  id: string | null;
}

const CHS_CONHECIDAS = [18, 30, 36, 45, 54, 60, 72, 90, 108, 120, 144];

const ABREVIACOES: Record<string, string> = {
  eng: 'engenharia',
  fund: 'fundamentos',
  tec: 'tecnicas',
  met: 'metodos',
};

const STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'a', 'o', 'ao', 'na', 'no',
]);

const ROMANOS: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10' };

const REGEX_NUMERAL_FINAL = /^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x|\d+)$/;

function removerAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseSituacao(raw: string): SituacaoHistorico {
  const norm = removerAcentos(raw)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');

  if (norm === 'aprovado') return 'aprovado';
  if (norm === 'reprovado por nota') return 'reprovado_nota';
  if (norm === 'reprovado por falta' || norm === 'reprovado por faltas') return 'reprovado_falta';
  if (norm === 'matricula cancelada' || norm === 'trancado') return 'cancelado';
  return 'outro';
}

function parseLinhaColunas(linha: string): TentativaImportada | null {
  const partes = linha.includes('\t')
    ? linha.split(/\t+/).map((p) => p.trim())
    : linha.split(/\s{2,}/).map((p) => p.trim());

  if (partes.length !== 7) return null;

  const [anoSemStr, periodoCursoStr, nome, chStr, faltasStr, mediaStr, situacaoStr] = partes;

  const anoSemMatch = /^(\d{4})[/.]([12])$/.exec(anoSemStr);
  if (!anoSemMatch) return null;

  if (!/^\d{1,2}$/.test(periodoCursoStr)) return null;
  if (!nome) return null;

  const chMatch = /^(\d+)\s*h?$/i.exec(chStr);
  if (!chMatch) return null;

  if (!/^\d+$/.test(faltasStr)) return null;

  const mediaMatch = /^(\d+(?:[,.]\d+)?)$/.exec(mediaStr);
  if (!mediaMatch) return null;

  const media = Number(mediaMatch[1].replace(',', '.'));
  if (!Number.isFinite(media) || media < 0 || media > 100) return null;

  if (!situacaoStr) return null;

  return {
    periodo: `${anoSemMatch[1]}.${anoSemMatch[2]}`,
    nome,
    cargaHoraria: Number(chMatch[1]),
    faltas: Number(faltasStr),
    media,
    situacao: parseSituacao(situacaoStr),
  };
}

interface DivisaoBloco {
  cargaHoraria: number;
  faltas: number;
  media: number;
  ambigua: boolean;
}

function dividirBlocoNumerico(bloco: string, dec: string): DivisaoBloco | null {
  const candidatos: { ch: number; faltas: number; media: number }[] = [];

  for (const ch of CHS_CONHECIDAS) {
    const chStr = String(ch);
    if (!bloco.startsWith(chStr)) continue;

    const resto = bloco.slice(chStr.length);
    for (let i = 1; i < resto.length; i++) {
      const faltasStr = resto.slice(0, i);
      const notaIntStr = resto.slice(i);

      if (faltasStr.length > 1 && faltasStr[0] === '0') continue;
      if (notaIntStr.length > 1 && notaIntStr[0] === '0') continue;

      const notaInt = Number(notaIntStr);
      if (notaInt < 0 || notaInt > 100) continue;

      const media = Number(`${notaIntStr}.${dec}`);
      if (!Number.isFinite(media) || media < 0 || media > 100) continue;

      candidatos.push({
        ch,
        faltas: Number(faltasStr),
        media,
      });
    }
  }

  if (candidatos.length === 0) return null;

  candidatos.sort((a, b) => a.faltas - b.faltas || b.ch - a.ch);
  const melhor = candidatos[0];

  return {
    cargaHoraria: melhor.ch,
    faltas: melhor.faltas,
    media: melhor.media,
    ambigua: candidatos.length > 1,
  };
}

function parseLinhaGrudada(linha: string): TentativaImportada | null {
  const m = /^(\d{4})\/([12])(\d{1,2})(\D.*?)(\d+)[,.](\d+)\s*([^\d\s][^\d]*)$/.exec(linha);
  if (!m) return null;

  const [, ano, sem, , nomeBruto, bloco, dec, situacaoStr] = m;
  const nome = nomeBruto.trim();
  if (!nome) return null;

  const divisao = dividirBlocoNumerico(bloco, dec);
  if (!divisao) return null;

  const tentativa: TentativaImportada = {
    periodo: `${ano}.${sem}`,
    nome,
    cargaHoraria: divisao.cargaHoraria,
    faltas: divisao.faltas,
    media: divisao.media,
    situacao: parseSituacao(situacaoStr),
  };

  if (divisao.ambigua) {
    tentativa.ambigua = true;
  }

  return tentativa;
}

export function parseHistorico(texto: string): TentativaImportada[] {
  const resultado: TentativaImportada[] = [];
  const linhas = texto.split(/\r?\n/);

  for (const linhaBruta of linhas) {
    const linha = linhaBruta.trim();
    if (!linha) continue;

    const tentativa = parseLinhaColunas(linha) ?? parseLinhaGrudada(linha);
    if (tentativa) {
      resultado.push(tentativa);
    }
  }

  return resultado;
}

function normalizarTokens(nome: string): string[] {
  const semAcento = removerAcentos(nome).toLowerCase();
  const semPontuacao = semAcento.replace(/[^a-z0-9]+/g, ' ').trim();
  if (!semPontuacao) return [];

  const brutos = semPontuacao.split(/\s+/);
  const expandidos = brutos.map((token, idx) =>
    // Numeral romano no fim vira arabico (I -> 1), para casar 'Dados I' com 'Dados 1'
    idx === brutos.length - 1 && idx > 0 && ROMANOS[token] ? ROMANOS[token] : (ABREVIACOES[token] ?? token),
  );

  return expandidos.filter((token, idx) => {
    if (!STOPWORDS.has(token)) return true;
    // Preserva discriminador final de letra única (ex.: "Equações Diferenciais A")
    return idx === expandidos.length - 1 && token.length === 1;
  });
}

function normalizarNome(nome: string): string {
  return normalizarTokens(nome).join(' ');
}

/** Acha a disciplina da grade que corresponde a um nome (mesma regra da importação). */
export function acharDisciplinaPorNome(nome: string, grade: Pick<Disciplina, 'id' | 'nome'>[]): string | null {
  return mapearParaGrade(
    [{ periodo: '0000.0', nome, cargaHoraria: 0, faltas: 0, media: 0, situacao: 'outro' }],
    grade,
  )[0].id;
}

export function mapearParaGrade(
  tentativas: TentativaImportada[],
  grade: Pick<Disciplina, 'id' | 'nome'>[]
): ItemImportacao[] {
  const indiceGrade = new Map<string, string[]>();

  for (const d of grade) {
    const chave = normalizarNome(d.nome);
    if (!chave) continue;
    const ids = indiceGrade.get(chave) ?? [];
    ids.push(d.id);
    indiceGrade.set(chave, ids);
  }

  const buscarUnico = (chave: string): string | null => {
    const ids = indiceGrade.get(chave);
    return ids && ids.length === 1 ? ids[0] : null;
  };

  return tentativas.map((tentativa) => {
    if (tentativa.situacao === 'cancelado') {
      return { tentativa, id: null };
    }

    const tokens = normalizarTokens(tentativa.nome);
    if (tokens.length === 0) {
      return { tentativa, id: null };
    }

    const idDireto = buscarUnico(tokens.join(' '));
    if (idDireto !== null) {
      return { tentativa, id: idDireto };
    }

    const ultimo = tokens[tokens.length - 1];
    if (tokens.length > 1 && REGEX_NUMERAL_FINAL.test(ultimo)) {
      const idSemNumeral = buscarUnico(tokens.slice(0, -1).join(' '));
      if (idSemNumeral !== null) {
        return { tentativa, id: idSemNumeral };
      }
    }

    return { tentativa, id: null };
  });
}

export interface ResultadoImportacao {
  disciplinas: Disciplina[];
  aprovadasNovas: number;
  reprovacoesNovas: number;
  ignoradas: number;
}

export function aplicarImportacao(
  disciplinas: Disciplina[],
  itens: ItemImportacao[]
): ResultadoImportacao {
  const novaLista: Disciplina[] = disciplinas.map((d) => ({
    ...d,
    ...(d.reprovacoes ? { reprovacoes: d.reprovacoes.map((r) => ({ ...r })) } : {}),
  }));

  const porId = new Map<string, Disciplina>();
  for (const d of novaLista) {
    porId.set(d.id, d);
  }

  let aprovadasNovas = 0;
  let reprovacoesNovas = 0;
  let ignoradas = 0;

  for (const item of itens) {
    const { id, tentativa } = item;
    if (
      id === null ||
      tentativa.situacao === 'cancelado' ||
      tentativa.situacao === 'outro'
    ) {
      ignoradas++;
      continue;
    }

    const disc = porId.get(id);
    if (!disc) {
      ignoradas++;
      continue;
    }

    if (tentativa.situacao === 'aprovado') {
      if (disc.notaFinal !== undefined) {
        ignoradas++;
        continue;
      }

      disc.status = 'concluida';
      disc.notaFinal = tentativa.media;
      disc.periodoAprovacao = tentativa.periodo;
      aprovadasNovas++;
    } else if (
      tentativa.situacao === 'reprovado_nota' ||
      tentativa.situacao === 'reprovado_falta'
    ) {
      const motivo: 'nota' | 'falta' =
        tentativa.situacao === 'reprovado_nota' ? 'nota' : 'falta';
      const lista = disc.reprovacoes ?? [];
      const jaExiste = lista.some(
        (r) =>
          r.periodo === tentativa.periodo &&
          r.motivo === motivo &&
          r.nota === tentativa.media
      );

      if (jaExiste) {
        ignoradas++;
        continue;
      }

      disc.reprovacoes = [
        ...lista,
        {
          id: `imp-${disc.id}-${tentativa.periodo}-${motivo}-${tentativa.media}`,
          motivo,
          nota: tentativa.media,
          periodo: tentativa.periodo,
        },
      ];
      reprovacoesNovas++;
    }
  }

  return {
    disciplinas: novaLista,
    aprovadasNovas,
    reprovacoesNovas,
    ignoradas,
  };
}
