import React, { createContext, useContext, useState, useCallback, useMemo, ReactNode, useEffect } from 'react';
import { aplicarImportacao, ItemImportacao, ResultadoImportacao } from '../utils/importarHistorico';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Disciplina, DisciplinaNode, StatusDisciplina, AtividadesComplementares, AvaliacoesPorDisciplina, Avaliacao, AvaliacaoTipo } from '../types';

// Importações das grades
import { disciplinasIniciais } from '../data/disciplinas';
import { disciplinasSI } from '../data/disciplinasSI'; 
import { disciplinasCivil } from '../data/disciplinasCivil'; 
import { disciplinasEletrica } from '../data/disciplinasEletrica';
import { disciplinasMatematica } from '../data/disciplinasMatematica'; 
import { limparAnexosOrfaos } from '../utils/anexos';

const ACC_STORAGE_KEY = '@grade_curricular_acc_v2';
const COURSE_NAME_KEY = '@grade_curricular_nome_curso';
const AVALIACOES_KEY = '@grade_curricular_avaliacoes_v1';

const getStorageKeyPorCurso = (curso: string) => {
  if (curso === 'Engenharia de Sistemas') {
    return '@grade_curricular_dados_v1';
  }
  return `@grade_curricular_dados_${curso.replace(/\s+/g, '_')}`;
};

interface DisciplinasContextData {
  disciplinas: Disciplina[];
  arvoresBase: DisciplinaNode[];
  toggleDisciplina: (id: string) => void;
  toggleSemestre: (semestre: number) => void;

  
  nomeCurso: string;
  setNomeCurso: (nome: string) => void;

  atividades: AtividadesComplementares;
  setAtividades: React.Dispatch<React.SetStateAction<AtividadesComplementares>>;

  totalDisciplinas: number;
  disciplinasConcluidas: number;
  disciplinasCursando: number;
  progressoPercentual: number;
  anoEstimadoFormatura: string;
  disciplinasDisponiveis: number;
  disciplinasBloqueadas: number;
  getDisciplinasPorSemestre: (semestre: number) => Disciplina[];
  matricular: (ids: string[]) => void;
  semestres: number[];
  isLoading: boolean;
  importarGrade: (novaGrade: Disciplina[]) => void;
  resetarGrade: () => void;
  avaliacoes: AvaliacoesPorDisciplina;
  addAvaliacao: (disciplinaId: string, avaliacao: Omit<Avaliacao, 'id' | 'dataCriacao'>) => void;
  removeAvaliacao: (disciplinaId: string, avaliacaoId: string) => void;
  editAvaliacao: (disciplinaId: string, avaliacaoId: string, atualizacao: Partial<Omit<Avaliacao, 'id' | 'dataCriacao'>>) => void;
  obterNotaMedia: (disciplinaId: string) => string | null;
  updateDisciplinaData: (id: string, data: Partial<Pick<Disciplina, 'notaFinal' | 'periodoAprovacao' | 'reprovacoes'>>) => void;
  recarregarDados: () => Promise<void>;
  aplicarHistorico: (itens: ItemImportacao[]) => ResultadoImportacao;
}

const DisciplinasContext = createContext<DisciplinasContextData | undefined>(undefined);

export function DisciplinasProvider({ children }: { children: ReactNode }) {
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<AvaliacoesPorDisciplina>({});
  const [nomeCurso, setNomeCursoState] = useState('Engenharia de Sistemas'); 
  const [atividades, setAtividades] = useState<AtividadesComplementares>({
    temAiex: false,
    listaAcc: [],
    listaAiex: []
  });
  const [isLoading, setIsLoading] = useState(true);

  const getGradeBase = useCallback((curso: string) => {
    switch (curso) {
      case 'Sistemas de Informação':
        return disciplinasSI;
      case 'Engenharia Civil':
        return disciplinasCivil;
      case 'Engenharia Elétrica':
        return disciplinasEletrica;
      case 'Matemática':
        return disciplinasMatematica;
      case 'Engenharia de Sistemas':
        return disciplinasIniciais;
      default:
        return disciplinasIniciais;
    }
  }, []);

  const atualizarTodasDisciplinas = useCallback((disciplinasAtuais: Disciplina[]): Disciplina[] => {
    const mapa = new Map<string, Disciplina>();
    disciplinasAtuais.forEach(d => mapa.set(d.id, { ...d }));

    let cascataAcontecendo = true;
    while (cascataAcontecendo) {
      cascataAcontecendo = false;
      
      mapa.forEach((disciplina) => {
        const preReqAtendidos = disciplina.preRequisitos.every(
          reqId => mapa.get(reqId)?.status === 'concluida'
        );

        let novoStatus = disciplina.status;

        if (!preReqAtendidos && novoStatus !== 'concluida' && novoStatus !== 'cursando') {
          novoStatus = 'bloqueada';
        } 
        else if (preReqAtendidos && novoStatus === 'bloqueada') {
          novoStatus = 'disponivel';
        }

        if (disciplina.status !== novoStatus) {
          disciplina.status = novoStatus;
          cascataAcontecendo = true;
        }
      });
    }

    return Array.from(mapa.values());
  }, []);

  // CARREGAR DADOS (também usado para recarregar após restaurar um backup)
  const carregarDados = useCallback(async () => {
      setIsLoading(true);
      try {
        const nomeSalvo = await AsyncStorage.getItem(COURSE_NAME_KEY);
        const cursoAtual = nomeSalvo ?? 'Engenharia de Sistemas';
        setNomeCursoState(cursoAtual);

        const storageKey = getStorageKeyPorCurso(cursoAtual);
        const jsonValue = await AsyncStorage.getItem(storageKey);
        
        if (jsonValue !== null) {
          const dadosSalvos = JSON.parse(jsonValue);
          setDisciplinas(atualizarTodasDisciplinas(dadosSalvos));
        } else {
          setDisciplinas(atualizarTodasDisciplinas(getGradeBase(cursoAtual)));
        }
        
        const accValue = await AsyncStorage.getItem(ACC_STORAGE_KEY);
        const acc: AtividadesComplementares = accValue !== null
          ? JSON.parse(accValue)
          : { temAiex: false, listaAcc: [], listaAiex: [] };
        setAtividades(acc);
        // Apaga do armazenamento os PDFs de atividades que já foram excluídas
        limparAnexosOrfaos(
          [...(acc.listaAcc || []), ...(acc.listaAiex || [])].map(a => a.uriDocumento).filter(Boolean) as string[]
        );

        const avaliacoesValue = await AsyncStorage.getItem(AVALIACOES_KEY);
        setAvaliacoes(avaliacoesValue !== null ? JSON.parse(avaliacoesValue) : {});

      } catch (e) {
        console.error('Erro ao carregar dados:', e);
      } finally {
        setIsLoading(false);
      }
  }, [atualizarTodasDisciplinas, getGradeBase]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // SALVAR DADOS
  useEffect(() => {
    async function salvarDados() {
      if (!isLoading && disciplinas.length > 0) {
        try {
          const storageKey = getStorageKeyPorCurso(nomeCurso);
          const jsonValue = JSON.stringify(disciplinas);
          await AsyncStorage.setItem(storageKey, jsonValue);
          
          const accValue = JSON.stringify(atividades);
          await AsyncStorage.setItem(ACC_STORAGE_KEY, accValue);
          
          const avaliacoesValue = JSON.stringify(avaliacoes);
          await AsyncStorage.setItem(AVALIACOES_KEY, avaliacoesValue);
        } catch (e) {
          console.error('Erro ao salvar dados:', e);
        }
      }
    }
    salvarDados();
  }, [disciplinas, atividades, avaliacoes, isLoading, nomeCurso]);

  // TROCAR CURSO
  const handleSetNomeCurso = useCallback(async (novoCurso: string) => {
    try {
      setIsLoading(true);
      setNomeCursoState(novoCurso); 
      await AsyncStorage.setItem(COURSE_NAME_KEY, novoCurso);

      const storageKey = getStorageKeyPorCurso(novoCurso);
      const jsonValue = await AsyncStorage.getItem(storageKey);

      if (jsonValue !== null) {
        setDisciplinas(atualizarTodasDisciplinas(JSON.parse(jsonValue)));
      } else {
        setDisciplinas(atualizarTodasDisciplinas(getGradeBase(novoCurso)));
      }
    } catch (e) {
      console.error('Erro ao trocar curso:', e);
    } finally {
      setIsLoading(false);
    }
  }, [atualizarTodasDisciplinas, getGradeBase]);

  const toggleDisciplina = useCallback((id: string) => {
    setDisciplinas((prev) => {
      const disciplina = prev.find((d) => d.id === id);
      if (!disciplina) return prev;

      let novoStatus: StatusDisciplina;
      if (disciplina.status === 'disponivel' || disciplina.status === 'bloqueada') {
        novoStatus = 'cursando';
      } else if (disciplina.status === 'cursando') {
        novoStatus = 'concluida';
      } else {
        novoStatus = 'disponivel';
      }

      const novaLista = prev.map((d) =>
        d.id === id ? { ...d, status: novoStatus } : d
      );

      return atualizarTodasDisciplinas(novaLista);
    });
  }, [atualizarTodasDisciplinas]);

  const toggleSemestre = useCallback((semestre: number) => {
    setDisciplinas((prev) => {
      const discSemestre = prev.filter(d => d.semestre === semestre);
      if (discSemestre.length === 0) return prev;

      const todasCursando = discSemestre.every(d => d.status === 'cursando');
      const todasConcluidas = discSemestre.every(d => d.status === 'concluida');
      
      const novaLista = prev.map(d => {
        if (d.semestre === semestre) {
          let nextStatus: StatusDisciplina = 'cursando';
          if (todasConcluidas) {
            nextStatus = 'disponivel';
          } else if (todasCursando) {
            nextStatus = 'concluida';
          } else {
            nextStatus = 'cursando';
          }
          return { ...d, status: nextStatus };
        }
        return d;
      });

      return atualizarTodasDisciplinas(novaLista);
    });
  }, [atualizarTodasDisciplinas]);

  // ---> AQUI ESTÁ A FUNÇÃO MATRICULAR QUE ESTAVA FALTANDO <---
  const matricular = useCallback((ids: string[]) => {
    setDisciplinas((prev) => {
      const novaLista = prev.map((d) =>
        ids.includes(d.id) ? { ...d, status: 'cursando' as StatusDisciplina } : d
      );
      return atualizarTodasDisciplinas(novaLista);
    });
  }, [atualizarTodasDisciplinas]);

  const importarGrade = useCallback((novaGrade: Partial<Disciplina>[]) => {
    try {
      if (!Array.isArray(novaGrade)) throw new Error('Grade deve ser um array');
      
      const gradeMapeada: Disciplina[] = novaGrade.map((d, index) => {
        if (!d.id || !d.nome || d.semestre === undefined) {
          throw new Error(`Disciplina inválida no índice ${index}`);
        }
        const preReqs = Array.isArray(d.preRequisitos) ? d.preRequisitos : [];
        return {
          id: d.id,
          nome: d.nome,
          semestre: d.semestre,
          preRequisitos: preReqs,
          status: d.status || (preReqs.length === 0 ? 'disponivel' : 'bloqueada')
        };
      });

      setDisciplinas(atualizarTodasDisciplinas(gradeMapeada));
    } catch (error) {
      console.error('Erro ao importar grade:', error);
      throw error;
    }
  }, [atualizarTodasDisciplinas]);

  // IMPORTAR HISTÓRICO DO PORTAL (merge: não sobrescreve notas já lançadas)
  const aplicarHistorico = useCallback((itens: ItemImportacao[]): ResultadoImportacao => {
    const r = aplicarImportacao(disciplinas, itens);
    setDisciplinas(atualizarTodasDisciplinas(r.disciplinas));
    return r;
  }, [disciplinas, atualizarTodasDisciplinas]);

  // RESETAR GRADE
  const resetarGrade = useCallback(() => {
    setDisciplinas(atualizarTodasDisciplinas(getGradeBase(nomeCurso)));
  }, [atualizarTodasDisciplinas, getGradeBase, nomeCurso]);

  const totalDisciplinas = disciplinas.length;
  
  const arvoresBase = useMemo(() => {
    const mapa = new Map<string, DisciplinaNode>();
    
    disciplinas.forEach((d) => {
      mapa.set(d.id, { ...d, dependentes: [] });
    });

    disciplinas.forEach((d) => {
      d.preRequisitos.forEach((preReqId) => {
        const preReqNode = mapa.get(preReqId);
        const atualNode = mapa.get(d.id);

        if (preReqNode && atualNode) {
          preReqNode.dependentes.push(atualNode);
        }
      });
    });

    const raizes: DisciplinaNode[] = [];
    mapa.forEach((node) => {
      if (node.preRequisitos.length === 0) {
        raizes.push(node);
      }
    });

    return raizes;
  }, [disciplinas]);

  const disciplinasConcluidas = useMemo(
    () => disciplinas.filter((d) => d.status === 'concluida').length,
    [disciplinas]
  );

  const disciplinasCursando = useMemo(
    () => disciplinas.filter((d) => d.status === 'cursando').length,
    [disciplinas]
  );

  const disciplinasDisponiveis = useMemo(
    () => disciplinas.filter((d) => d.status === 'disponivel').length,
    [disciplinas]
  );

  const disciplinasBloqueadas = useMemo(
    () => disciplinas.filter((d) => d.status === 'bloqueada').length,
    [disciplinas]
  );

  const progressoPercentual = useMemo(
    () => totalDisciplinas > 0 ? Math.round((disciplinasConcluidas / totalDisciplinas) * 100) : 0,
    [disciplinasConcluidas, totalDisciplinas]
  );

  const anoEstimadoFormatura = useMemo(() => {
    const pendentes = disciplinas.filter((d) => d.status !== 'concluida');
    if (pendentes.length === 0) return "Formado!";

    const agora = new Date();
    const anoAtual = agora.getFullYear();
    const mesAtual = agora.getMonth(); 
    const semestreCivilAtual = mesAtual <= 5 ? 1 : 2;

    const pendentesFuturas = disciplinas.filter((d) => d.status === 'disponivel' || d.status === 'bloqueada');

    if (pendentesFuturas.length === 0) {
      return `${anoAtual}.${semestreCivilAtual}`;
    }

    const semestresOfertaDois = [1, 3, 5, 6, 8, 10];
    
    const isOferecidaNesteSemestre = (semestreDaMatriz: number, civilSem: number) => {
      if (nomeCurso === 'Sistemas de Informação') return true;
      const eSegundoSemestre = semestresOfertaDois.includes(semestreDaMatriz);
      return (eSegundoSemestre && civilSem === 2) || (!eSegundoSemestre && civilSem === 1);
    };

    const semesterPlan = new Map<string, number>();

    disciplinas.filter(d => d.status === 'cursando').forEach(d => {
      semesterPlan.set(d.id, 0);
    });

    let semestreIndex = 1; 
    let poolParaPlanejar = [...pendentesFuturas];
    const MAX_MATERIAS_POR_SEMESTRE = 6;
    let safelock = 100;

    while (poolParaPlanejar.length > 0 && safelock > 0) {
      safelock--;
      const semCivilDaRodada = (semestreCivilAtual + semestreIndex - 1) % 2 + 1;

      const disciplinasLiberadas = poolParaPlanejar.filter(d => {
        if (!isOferecidaNesteSemestre(d.semestre, semCivilDaRodada)) return false;

        const preReqResolvido = d.preRequisitos.every(prId => {
          const pr = disciplinas.find(x => x.id === prId);
          if (pr?.status === 'concluida') return true;
          
          const indexEscalonadoDoPai = semesterPlan.get(prId);
          return indexEscalonadoDoPai !== undefined && indexEscalonadoDoPai < semestreIndex;
        });

        return preReqResolvido;
      });

      disciplinasLiberadas.sort((a, b) => {
        const dependentesA = disciplinas.filter(x => x.preRequisitos.includes(a.id)).length;
        const dependentesB = disciplinas.filter(x => x.preRequisitos.includes(b.id)).length;
        if (dependentesB !== dependentesA) return dependentesB - dependentesA;
        return a.semestre - b.semestre;
      });

      const limitadasAoMaximo = disciplinasLiberadas.slice(0, MAX_MATERIAS_POR_SEMESTRE);

      if (limitadasAoMaximo.length > 0) {
        limitadasAoMaximo.forEach(d => semesterPlan.set(d.id, semestreIndex));
        poolParaPlanejar = poolParaPlanejar.filter(d => !limitadasAoMaximo.includes(d));
      }

      if (poolParaPlanejar.length > 0) {
        semestreIndex++;
      }
    }

    const semestresTotaisNoFuturo = semestreCivilAtual + semestreIndex;
    const anoCalculado = anoAtual + Math.floor((semestresTotaisNoFuturo - 1) / 2);
    const semestreCalculado = semestresTotaisNoFuturo % 2 === 0 ? 2 : 1;

    return `${anoCalculado}.${semestreCalculado}`;
  }, [disciplinas, nomeCurso]);

  const semestres = useMemo(
    () => [...new Set(disciplinas.map((d) => d.semestre))].sort((a, b) => a - b),
    [disciplinas]
  );

  const getDisciplinasPorSemestre = useCallback(
    (semestre: number) => disciplinas.filter((d) => d.semestre === semestre),
    [disciplinas]
  );

  const addAvaliacao = useCallback((disciplinaId: string, avaliacao: Omit<Avaliacao, 'id' | 'dataCriacao'>) => {
    setAvaliacoes((prev) => {
      const novaAvaliacao: Avaliacao = {
        ...avaliacao,
        id: Math.random().toString(36).substring(2, 9),
        dataCriacao: Date.now()
      };
      
      const atualizados = prev[disciplinaId] ? [...prev[disciplinaId]] : [];
      atualizados.push(novaAvaliacao);
      
      return { ...prev, [disciplinaId]: atualizados };
    });
  }, []);

  const removeAvaliacao = useCallback((disciplinaId: string, avaliacaoId: string) => {
    setAvaliacoes((prev) => {
      if (!prev[disciplinaId]) return prev;
      
      const atualizados = prev[disciplinaId].filter(a => a.id !== avaliacaoId);
      
      if (atualizados.length === 0) {
        const newState = { ...prev };
        delete newState[disciplinaId];
        return newState;
      }
      
      return { ...prev, [disciplinaId]: atualizados };
    });
  }, []);

  const editAvaliacao = useCallback((disciplinaId: string, avaliacaoId: string, atualizacao: Partial<Omit<Avaliacao, 'id' | 'dataCriacao'>>) => {
    setAvaliacoes((prev) => {
      if (!prev[disciplinaId]) return prev;
      
      const atualizados = prev[disciplinaId].map(a => 
        a.id === avaliacaoId ? { ...a, ...atualizacao } : a
      );
      
      return { ...prev, [disciplinaId]: atualizados };
    });
  }, []);

  const updateDisciplinaData = useCallback((id: string, data: Partial<Pick<Disciplina, 'notaFinal' | 'periodoAprovacao' | 'reprovacoes'>>) => {
    setDisciplinas((prev) => {
      const novaLista = prev.map((d) => 
        d.id === id ? { ...d, ...data } : d
      );
      return atualizarTodasDisciplinas(novaLista);
    });
  }, [atualizarTodasDisciplinas]);

  const obterNotaMedia = useCallback((disciplinaId: string) => {
    const lista = avaliacoes[disciplinaId];
    if (!lista || lista.length === 0) return null;

    let somaNotas = 0;
    let somaPesos = 0;

    lista.forEach(av => {
      if (av.nota !== undefined) {
        somaNotas += av.nota * (av.peso || 1);
        somaPesos += (av.peso || 1);
      }
    });

    if (somaPesos === 0) return null;
    return (somaNotas / somaPesos).toFixed(1);
  }, [avaliacoes]);

  return (
    <DisciplinasContext.Provider
      value={{
        disciplinas,
        arvoresBase,
        toggleDisciplina,
        toggleSemestre,

        nomeCurso,
        setNomeCurso: handleSetNomeCurso,
        atividades,
        setAtividades,
        totalDisciplinas,
        disciplinasConcluidas,
        disciplinasCursando,
        progressoPercentual,
        anoEstimadoFormatura,
        disciplinasDisponiveis,
        disciplinasBloqueadas,
        getDisciplinasPorSemestre,
        semestres,
        isLoading,
        importarGrade,
        resetarGrade,
        avaliacoes,
        addAvaliacao,
        removeAvaliacao,
        obterNotaMedia,
        matricular,
        editAvaliacao,
        updateDisciplinaData,
        recarregarDados: carregarDados,
        aplicarHistorico,
      }}
    >
      {children}
    </DisciplinasContext.Provider>
  );
}

export function useDisciplinas(): DisciplinasContextData {
  const context = useContext(DisciplinasContext);
  if (!context) {
    throw new Error('useDisciplinas deve ser usado dentro de DisciplinasProvider');
  }
  return context;
}