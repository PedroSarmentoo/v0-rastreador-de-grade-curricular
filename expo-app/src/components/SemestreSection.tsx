import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
// 1. Nova importação dos ícones do Lucide
import { Undo2, CheckCheck, PlayCircle } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { DisciplinaCard } from './DisciplinaCard';
import { FadeInView, AnimatedProgressBar, webTransition } from './animations';
import { FiltroStatus, combinaFiltro } from './FiltroGrade';
import { useLayout } from '../theme/layout';

interface Props {
  semestre: number;
  filtro?: FiltroStatus;
  busca?: string;
}

export function SemestreSection({ semestre, filtro = 'todas', busca = '' }: Props) {
  const { columns, isDesktop } = useLayout();
  const { getDisciplinasPorSemestre, toggleSemestre } = useDisciplinas();
  
  const disciplinas = getDisciplinasPorSemestre(semestre);
  const concluidas = disciplinas.filter((d) => d.status === 'concluida').length;
  const total = disciplinas.length;
  const todasConcluidas = concluidas === total && total > 0;
  const cursando = disciplinas.filter((d) => d.status === 'cursando').length;
  const todasCursando = cursando === total && total > 0;

  const filtrando = filtro !== 'todas' || busca.trim() !== '';
  const visiveis = filtrando ? disciplinas.filter((d) => combinaFiltro(d, filtro, busca.trim())) : disciplinas;
  if (visiveis.length === 0) return null;
  // Atraso escalonado: semestres e cards entram em cascata (limitado para não demorar)
  const baseDelay = Math.min((semestre - 1) * 70, 420);

  return (
    <FadeInView style={styles.container} delay={baseDelay} offsetY={16}>
      <View style={styles.header}>
        <Text style={styles.titulo}>{semestre}º Semestre</Text>
        
        <View style={[styles.headerAcoes, isDesktop && styles.headerAcoesDesktop]}>
          <Text style={styles.contador}>
            {concluidas}/{total}
          </Text>
          <TouchableOpacity 
            style={[
              styles.botaoAcaoBase,
              webTransition(),
              todasConcluidas ? styles.botaoDesfazer : todasCursando ? styles.botaoConcluirTudo : styles.botaoCursarTudo
            ]} 
            onPress={() => toggleSemestre(semestre)}
            activeOpacity={0.7}
          >
            {todasConcluidas ? (
              <Undo2 size={16} color={colors.textMuted} />
            ) : todasCursando ? (
              <CheckCheck size={16} color={colors.concluida} />
            ) : (
              <PlayCircle size={16} color={colors.cursando} />
            )}
            
            <Text style={[
              styles.textoBotaoBase,
              todasConcluidas ? { color: colors.textMuted } : todasCursando ? { color: colors.concluida } : { color: colors.cursando }
            ]}>
              {todasConcluidas ? "Desmarcar Tudo" : todasCursando ? "Concluir Todas" : "Cursar Todas"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <AnimatedProgressBar
        progress={total > 0 ? (concluidas / total) * 100 : 0}
        color={colors.primary}
        trackColor={colors.surfaceLight}
        height={3}
        delay={baseDelay + 150}
        style={styles.progresso}
      />
      
      {/* O estilo da lista agora muda dinamicamente */}
      <View style={[styles.list, columns > 1 ? styles.gridRow : styles.gridColumn]}>
        {visiveis.map((disciplina, index) => (
          <FadeInView
            key={disciplina.id}
            delay={baseDelay + Math.min(index * 45, 360)}
            offsetY={10}
            scaleFrom={0.97}
            // N colunas com espaçamento fixo (gap de 12px), sem "buracos" na última linha
            style={{ width: (columns > 1 ? `calc((100% - ${12 * (columns - 1)}px) / ${columns})` : '100%') as any }}
          >
            <DisciplinaCard disciplina={disciplina} />
          </FadeInView>
        ))}
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titulo: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.text,
  },
  headerAcoes: {
    alignItems: 'flex-end',
    gap: 4,
  },

  headerAcoesDesktop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 16,
  },
  progresso: {
    marginBottom: 16,
  },
  contador: {
    fontSize: 13,
    color: colors.textMuted,
  },
  botaoAcaoBase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  textoBotaoBase: {
    fontSize: 12,
    fontWeight: '600',
  },
  botaoCursarTudo: {
    backgroundColor: colors.cursandoBg,
    borderColor: colors.cursandoBorder,
  },
  botaoConcluirTudo: {
    backgroundColor: colors.concluidaBg,
    borderColor: colors.concluidaBorder,
  },
  botaoDesfazer: {
    backgroundColor: colors.surfaceLight,
    borderColor: colors.border,
  },

  list: {
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridColumn: {
    flexDirection: 'column',
  },
});