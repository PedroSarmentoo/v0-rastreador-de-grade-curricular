export type StatusDisciplina = 'concluida' | 'disponivel' | 'bloqueada' | 'cursando';

export interface Reprovacao {
  id: string;
  motivo: 'nota' | 'falta' | 'ambos';
  nota?: number;
  periodo?: string; // ex: 2023.1
}

export interface Disciplina {
  id: string;
  nome: string;
  semestre: number;
  preRequisitos: string[];
  status: StatusDisciplina;
  notaFinal?: number;
  periodoAprovacao?: string; // ex: 2026.1 — define qual média de aprovação vale (ver utils/regrasAprovacao)
  reprovacoes?: Reprovacao[];
  cargaHoraria?: number;
}

export interface DisciplinaNode extends Disciplina {
  dependentes: DisciplinaNode[]; // Disciplinas que ramificam a partir desta (que a exigem como pré-requisito)
}

export interface AtividadeItem {
  id: string;
  titulo: string;
  horas: number;
  nomeDocumento?: string;
  uriDocumento?: string;
  modalidadeId?: string;       // ID da regra de ACC, caso selecione da lista
  quantidadeOriginal?: number; // Para mostrar o valor antes da conversão
}

export interface Arquivo {
  id: string;
  disciplinaId: string;
  nome: string;
  uri: string;
  tipo?: string;
  tamanho?: number;
  dataAdicao: number;
}

export type ArquivosPorDisciplina = Record<string, Arquivo[]>;

export interface AtividadesComplementares {
  temAiex: boolean;
  listaAcc: AtividadeItem[];
  listaAiex: AtividadeItem[];
}
