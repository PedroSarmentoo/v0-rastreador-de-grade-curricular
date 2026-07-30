export interface DisciplinaEquivalente {
  nome: string;
  curso: string;
  chs: number | null;
  periodo: string | null;
}

export interface GrupoEquivalencia {
  id: string;
  disciplinaOrigem: string;
  periodoOrigem: string;
  chsOrigem: number;
  opcoes: DisciplinaEquivalente[];
}

export const equivalenciasDados: GrupoEquivalencia[] = [
  {
    id: "alg-est-dados-1",
    disciplinaOrigem: "Algoritmos e Estruturas de Dados 1",
    periodoOrigem: "1º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Algoritmos e Estruturas de Dados 1", curso: "Sistemas de Informação", chs: 72, periodo: "1º" }
    ]
  },
  {
    id: "calc-1",
    disciplinaOrigem: "Cálculo Integral e Diferencial 1",
    periodoOrigem: "1º",
    chsOrigem: 108,
    opcoes: [
      { nome: "Cálculo Integral e Diferencial I", curso: "Sistemas de Informação", chs: 108, periodo: "2º" },
      { nome: "Cálculo Diferencial e Integral 1", curso: "Eng. Civil", chs: 90, periodo: "1º" },
      { nome: "Cálculo Diferencial e Integral I", curso: "Matemática Licenciatura", chs: 108, periodo: "2º" }
    ]
  },
  {
    id: "geo-analitica-alg-linear",
    disciplinaOrigem: "Geometria Analitica e Algebra Linear",
    periodoOrigem: "1º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Geometria Analitica", curso: "Matemática Licenciatura", chs: 90, periodo: "1º" },
      { nome: "Algebra Linear 1", curso: "Matemática Licenciatura", chs: 54, periodo: "2º" },
      { nome: "Algebra Linear II", curso: "Matemática Licenciatura", chs: 54, periodo: "3º" },
      { nome: "Geometria Analitica e Algebra Linear", curso: "Eng. Civil", chs: 72, periodo: "1º" }
    ]
  },
  {
    id: "sis-digitais",
    disciplinaOrigem: "Sistemas Digitais",
    periodoOrigem: "1º",
    chsOrigem: 54,
    opcoes: [
      { nome: "Introdução à Computação", curso: "Sistemas de Informação", chs: 72, periodo: "1º" }
    ]
  },
  {
    id: "alg-est-dados-2",
    disciplinaOrigem: "Algoritmos e Estruturas de Dados II",
    periodoOrigem: "2º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Algoritmos e Estruturas de Dados II", curso: "Sistemas de Informação", chs: 72, periodo: "2º" }
    ]
  },
  {
    id: "banco-de-dados",
    disciplinaOrigem: "Banco de Dados",
    periodoOrigem: "2º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Banco de Dados 1", curso: "Sistemas de Informação", chs: 72, periodo: "3º" }
    ]
  },
  {
    id: "calc-2",
    disciplinaOrigem: "Cálculo Integral e Diferencial II",
    periodoOrigem: "2º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Cálculo Diferencial e Integral II", curso: "Matemática Licenciatura", chs: 72, periodo: "4º" },
      { nome: "Cálculo Diferencial e Integral II", curso: "Eng. Civil", chs: 90, periodo: "2º" }
    ]
  },
  {
    id: "fund-mecanica",
    disciplinaOrigem: "Fundamentos de Mecânica",
    periodoOrigem: "2º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Fisica I", curso: "Matemática Licenciatura", chs: 54, periodo: "3º" },
      { nome: "Fundamentos de Mecânica", curso: "Eng. Civil", chs: 72, periodo: "3º" }
    ]
  },
  {
    id: "calc-3",
    disciplinaOrigem: "Cálculo Integral e Diferencial III",
    periodoOrigem: "3º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Cálculo Diferencial e Integral III", curso: "Matemática Licenciatura", chs: 72, periodo: "6º" },
      { nome: "Cálculo Diferencial e Integral III", curso: "Eng. Civil", chs: 90, periodo: "3º" }
    ]
  },
  {
    id: "eq-diferenciais-a",
    disciplinaOrigem: "Equações Diferenciais A",
    periodoOrigem: "3º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Introdução à Equações Diferenciais Ordinárias", curso: "Matemática Licenciatura", chs: 72, periodo: "7º" }
    ]
  },
  {
    id: "fund-eletromagnetismo",
    disciplinaOrigem: "Fundamentos de Eletromagnetismo",
    periodoOrigem: "3º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Fisica III", curso: "Matemática Licenciatura", chs: 72, periodo: "6º" },
      { nome: "Fisica III", curso: "Eng. Civil", chs: 72, periodo: "3º" }
    ]
  },
  {
    id: "analise-numerica",
    disciplinaOrigem: "Análise Numérica",
    periodoOrigem: "3º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Cálculo Numérico", curso: "Sistemas de Informação", chs: 72, periodo: "3º" },
      { nome: "Cálculo Numérico", curso: "Eng. Civil", chs: 72, periodo: "2º" },
      { nome: "Cálculo Numérico", curso: "Matemática Licenciatura", chs: 54, periodo: "6º" }
    ]
  },
  {
    id: "inic-filosofica",
    disciplinaOrigem: "Iniciação Filosófica",
    periodoOrigem: "3º",
    chsOrigem: 36,
    opcoes: [
      { nome: "Filosofia e Ética", curso: "Sistemas de Informação", chs: 36, periodo: "8º" }
    ]
  },
  {
    id: "prog-orientada-objetos",
    disciplinaOrigem: "Programação Orientada a Objetos",
    periodoOrigem: "4º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Programação I", curso: "Sistemas de Informação", chs: 72, periodo: "3º" }
    ]
  },
  {
    id: "estatistica-probabilidade",
    disciplinaOrigem: "Estatistica e Probabilidade",
    periodoOrigem: "4º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Probabilidade e Estatistica", curso: "Sistemas de Informação", chs: 72, periodo: "2º" },
      { nome: "Estatistica para Eng. Civil.", curso: "Eng. Civil", chs: 90, periodo: "2º" }
    ]
  },
  {
    id: "fund-termodinamica",
    disciplinaOrigem: "Fundamentos de Termodinâmica",
    periodoOrigem: "4º",
    chsOrigem: 36,
    opcoes: [
      { nome: "Fisica II", curso: "Matemática Licenciatura", chs: 36, periodo: "6º" },
      { nome: "Fisica 1", curso: "Eng. Civil", chs: 72, periodo: "2º" }
    ]
  },
  {
    id: "eng-software",
    disciplinaOrigem: "Engenharia de Software",
    periodoOrigem: "5º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Engenharia de Software I", curso: "Sistemas de Informação", chs: 72, periodo: "3º" }
    ]
  },
  {
    id: "proj-assist-computador",
    disciplinaOrigem: "Projeto Assistido por Computador",
    periodoOrigem: "5º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Programação II", curso: "Sistemas de Informação", chs: 72, periodo: "4º" }
    ]
  },
  {
    id: "com-dados-1",
    disciplinaOrigem: "Comunicação de Dados 1",
    periodoOrigem: "6º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Comunicacão de Dados", curso: "Sistemas de Informação", chs: 72, periodo: "5º" }
    ]
  },
  {
    id: "pesq-operacional",
    disciplinaOrigem: "Pesquisa Operacional",
    periodoOrigem: "6º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Pesquisa Operacional", curso: "Sistemas de Informação", chs: 72, periodo: "5º" }
    ]
  },
  {
    id: "inteligencia-comp",
    disciplinaOrigem: "Inteligência Computacional",
    periodoOrigem: "6º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Inteligência Artificial", curso: "Sistemas de Informação", chs: null, periodo: null }
    ]
  },
  {
    id: "gestao-projetos",
    disciplinaOrigem: "Gestão de Projetos",
    periodoOrigem: "6º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Gestão de Projetos", curso: "Administração", chs: null, periodo: null }
    ]
  },
  {
    id: "com-dados-2",
    disciplinaOrigem: "Comunicação de Dados II",
    periodoOrigem: "7º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Redes de Computadores", curso: "Sistemas de Informação", chs: 72, periodo: "4º" }
    ]
  },
  {
    id: "tec-trabalhos-acad",
    disciplinaOrigem: "Técnicas de Elaboração de Trabalhos Académicos",
    periodoOrigem: "8º",
    chsOrigem: 36,
    opcoes: [
      { nome: "Metodologia Científica", curso: "Sistemas de Informação", chs: 36, periodo: "2º" }
    ]
  },
  {
    id: "processos-criativos",
    disciplinaOrigem: "Processos Criativos e Empreendedorismo",
    periodoOrigem: "9º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Empreendedorismo em Informática", curso: "Sistemas de Informação", chs: 72, periodo: "7º" }
    ]
  },
  {
    id: "sist-distribuidos",
    disciplinaOrigem: "Sistemas Distribuidos.",
    periodoOrigem: "9º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Sistemas Distribuidos II", curso: "Sistemas de Informação", chs: null, periodo: null }
    ]
  },
  {
    id: "eco-engenheiros",
    disciplinaOrigem: "Economia para Engenheiros",
    periodoOrigem: "10º",
    chsOrigem: 36,
    opcoes: [
      { nome: "Economia para Empresas de Engenharia", curso: "Eng Civil", chs: 54, periodo: "10º" },
      { nome: "Economia e Finanças", curso: "Sistemas de Informação", chs: 72, periodo: null }
    ]
  },
  {
    id: "libras",
    disciplinaOrigem: "Libras",
    periodoOrigem: "10º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Libras", curso: "Letras Português", chs: null, periodo: null },
      { nome: "Libras 1", curso: "Pedagogia-Licenciatura", chs: null, periodo: "5º" }
    ]
  },
  {
    id: "gestao-rh",
    disciplinaOrigem: "Gestão de Recursos Humanos",
    periodoOrigem: "10º",
    chsOrigem: 72,
    opcoes: [
      { nome: "Administração de Recursos Humanos", curso: "Administração", chs: null, periodo: null }
    ]
  }
];
