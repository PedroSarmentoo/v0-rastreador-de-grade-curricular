// Dados de exemplo (baseados em src/data/disciplinasSI.ts) compartilhados pelos 3 protótipos.
// status: concluida | cursando | disponivel | bloqueada
window.DISC = [
  // 1º
  { id: 'adm', n: 'Administração', s: 1, st: 'concluida', nota: 88, ch: 60 },
  { id: 'aed1', n: 'Algoritmos e Estruturas de Dados I', s: 1, st: 'concluida', nota: 95, ch: 90 },
  { id: 'comp_soc', n: 'Computação e Sociedade', s: 1, st: 'concluida', nota: 91, ch: 30 },
  { id: 'fsi', n: 'Fundamentos de Sistemas de Informação', s: 1, st: 'concluida', nota: 84, ch: 60 },
  { id: 'ing1', n: 'Inglês Instrumental I', s: 1, st: 'concluida', nota: 97, ch: 30 },
  { id: 'intro', n: 'Introdução à Computação', s: 1, st: 'concluida', nota: 90, ch: 60 },
  { id: 'matc', n: 'Matemática Computacional', s: 1, st: 'concluida', nota: 73, ch: 90 },
  { id: 'port', n: 'Português Instrumental', s: 1, st: 'concluida', nota: 86, ch: 30 },
  // 2º
  { id: 'aed2', n: 'Algoritmos e Estruturas de Dados II', s: 2, st: 'concluida', nota: 81, ch: 60 },
  { id: 'arq', n: 'Arquitetura de Computadores', s: 2, st: 'concluida', nota: 77, ch: 60 },
  { id: 'calc1', n: 'Cálculo Diferencial e Integral', s: 2, st: 'concluida', nota: 65, ch: 90 },
  { id: 'gaal', n: 'Geometria Analítica e Álgebra Linear', s: 2, st: 'concluida', nota: 70, ch: 60 },
  { id: 'ing2', n: 'Inglês Instrumental II', s: 2, st: 'concluida', nota: 93, ch: 30 },
  { id: 'metc', n: 'Metodologia Científica', s: 2, st: 'concluida', nota: 89, ch: 30 },
  { id: 'prob', n: 'Probabilidade e Estatística', s: 2, st: 'concluida', nota: 74, ch: 60 },
  { id: 'tgs', n: 'Teoria Geral dos Sistemas', s: 2, st: 'concluida', nota: 85, ch: 60 },
  // 3º
  { id: 'bd1', n: 'Banco de Dados I', s: 3, st: 'cursando', ch: 60, pre: ['aed2', 'matc'] },
  { id: 'cnum', n: 'Cálculo Numérico', s: 3, st: 'cursando', ch: 60, pre: ['calc1', 'gaal'] },
  { id: 'es1', n: 'Engenharia de Software I', s: 3, st: 'cursando', ch: 60, pre: ['aed1'] },
  { id: 'gic', n: 'Gestão da Informação e do Conhecimento', s: 3, st: 'concluida', nota: 82, ch: 60 },
  { id: 'grafos', n: 'Grafos Computacionais', s: 3, st: 'cursando', ch: 30, pre: ['aed2', 'matc'] },
  { id: 'prog1', n: 'Programação I', s: 3, st: 'cursando', ch: 60, pre: ['aed2'] },
  { id: 'sig', n: 'Sistemas de Informação Gerencial', s: 3, st: 'disponivel', ch: 60 },
  { id: 'tcomp', n: 'Teoria da Computação', s: 3, st: 'disponivel', ch: 60, pre: ['matc'] },
  // 4º
  { id: 'bd2', n: 'Banco de Dados II', s: 4, st: 'bloqueada', ch: 60, pre: ['bd1'] },
  { id: 'es2', n: 'Engenharia de Software II', s: 4, st: 'bloqueada', ch: 60, pre: ['es1'] },
  { id: 'gfin', n: 'Gestão Financeira e Contábil', s: 4, st: 'disponivel', ch: 60 },
  { id: 'ihc', n: 'Interação Humano-Computador', s: 4, st: 'disponivel', ch: 60 },
  { id: 'mkt', n: 'Marketing em Informática', s: 4, st: 'disponivel', ch: 30 },
  { id: 'prog2', n: 'Programação II', s: 4, st: 'bloqueada', ch: 60, pre: ['prog1'] },
];

window.STATUS_LABEL = { concluida: 'Concluída', cursando: 'Cursando', disponivel: 'Disponível', bloqueada: 'Bloqueada' };

window.stats = function () {
  const d = window.DISC;
  const conc = d.filter(x => x.st === 'concluida');
  const comNota = conc.filter(x => x.nota != null);
  const crPond = comNota.reduce((a, x) => a + x.nota * x.ch, 0) / comNota.reduce((a, x) => a + x.ch, 0);
  return {
    total: d.length,
    concluidas: conc.length,
    cursando: d.filter(x => x.st === 'cursando').length,
    disponiveis: d.filter(x => x.st === 'disponivel').length,
    bloqueadas: d.filter(x => x.st === 'bloqueada').length,
    pct: Math.round((conc.length / d.length) * 100),
    cr: crPond.toFixed(1),
    horas: conc.reduce((a, x) => a + x.ch, 0),
    horasTotal: d.reduce((a, x) => a + x.ch, 0),
    acc: 112, accMeta: 200,
  };
};
window.nomeDisc = id => (window.DISC.find(x => x.id === id) || {}).n || id;
