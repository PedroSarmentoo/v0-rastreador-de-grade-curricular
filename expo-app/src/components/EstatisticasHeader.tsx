import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { GraduationCap, Book, CheckCircle, PlayCircle, Calendar, Unlock, Lock, Eye, EyeOff } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { FadeInView, AnimatedProgressBar, AnimatedCounter } from './animations';
import { useLayout } from '../theme/layout';

export function EstatisticasHeader() {
  const { 
    totalDisciplinas, 
    disciplinasConcluidas, 
    disciplinasCursando,
    progressoPercentual,
    nomeCurso,
    anoEstimadoFormatura,
    disciplinasDisponiveis,
    disciplinasBloqueadas
  } = useDisciplinas();

  const { isDesktop, columns } = useLayout();
  // Estado para controlar a visibilidade da formatura
  const [mostrarFormatura, setMostrarFormatura] = useState(true);
  // anoEstimadoFormatura vem como "2032.2" (ano.semestre) ou um texto como "Formado!"
  const matchFormatura = /^(\d{4})\.([12])$/.exec(anoEstimadoFormatura);
  const formatura = matchFormatura ? { ano: matchFormatura[1], semestre: matchFormatura[2] } : null;

  return (
    <FadeInView style={[styles.container, isDesktop && styles.containerDesktop]} offsetY={10}>
      <View style={styles.titleSection}>
        <GraduationCap size={28} color={colors.disponivel} />
        <Text style={styles.title}>Grade Curricular</Text>
      </View>
      
      <Text style={styles.subtitle}>{nomeCurso}</Text>
      
      <View style={styles.progressContainer}>
        <AnimatedProgressBar
          progress={progressoPercentual}
          color={colors.concluida}
          trackColor={colors.surfaceLight}
          height={8}
          delay={150}
          style={{ marginBottom: 8 }}
        />
        <AnimatedCounter value={progressoPercentual} suffix="% concluído" delay={150} duration={900} style={styles.progressText} />
      </View>

      <View style={[styles.statsGrid, isDesktop && columns >= 3 && styles.statsGridDesktop]}>
        <FadeInView delay={120} offsetY={8} scaleFrom={0.94} style={styles.statCard}>
          <Book size={20} color={colors.disponivel} />
          <AnimatedCounter value={totalDisciplinas} delay={200} style={styles.statValue} />
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Total de disciplinas</Text>
        </FadeInView>
        
        <FadeInView delay={170} offsetY={8} scaleFrom={0.94} style={styles.statCard}>
          <CheckCircle size={20} color={colors.concluida} />
          <AnimatedCounter value={disciplinasConcluidas} delay={200} style={styles.statValue} />
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Concluídas</Text>
        </FadeInView>

        <FadeInView delay={220} offsetY={8} scaleFrom={0.94} style={styles.statCard}>
          <PlayCircle size={20} color={colors.cursando} />
          <AnimatedCounter value={disciplinasCursando} delay={200} style={styles.statValue} />
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Cursando</Text>
        </FadeInView>
        
        {/* --- CARD DA FORMATURA COM OLHO NO CANTO INFERIOR DIREITO --- */}
        <FadeInView delay={270} offsetY={8} scaleFrom={0.94} style={[styles.statCard, styles.formaturaCard]}>
          <Calendar size={20} color={colors.text} />
          <Text style={[styles.statValue, !mostrarFormatura && { letterSpacing: 2, fontSize: 16 }]}>
            {mostrarFormatura ? (formatura ? formatura.ano : anoEstimadoFormatura) : '••••'}
          </Text>
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>
            {mostrarFormatura && formatura ? `Formatura · ${formatura.semestre}º sem.` : 'Formatura prevista'}
          </Text>
          
          <TouchableOpacity 
            style={styles.eyeButtonFormatura}
            onPress={() => setMostrarFormatura(!mostrarFormatura)}
            accessibilityRole="button"
            accessibilityLabel={mostrarFormatura ? 'Ocultar formatura prevista' : 'Mostrar formatura prevista'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.6}
          >
            {mostrarFormatura ? (
              <Eye size={12} color={colors.textMuted} />
            ) : (
              <EyeOff size={12} color={colors.textMuted} />
            )}
          </TouchableOpacity>
        </FadeInView>
        {/* ----------------------------------------------------------- */}

        <FadeInView delay={320} offsetY={8} scaleFrom={0.94} style={styles.statCard}>
          <Unlock size={20} color={colors.disponivel} />
          <AnimatedCounter value={disciplinasDisponiveis} delay={200} style={styles.statValue} />
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Disponíveis</Text>
        </FadeInView>

        <FadeInView delay={370} offsetY={8} scaleFrom={0.94} style={styles.statCard}>
          <Lock size={20} color={colors.textMuted} />
          <AnimatedCounter value={disciplinasBloqueadas} delay={200} style={styles.statValue} />
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Não tem os pré-requisitos</Text>
        </FadeInView>
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  containerDesktop: { paddingVertical: 24, paddingHorizontal: 28 },
  statsGridDesktop: { flexWrap: 'nowrap' },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
    marginLeft: 40,
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.surfaceLight,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.concluida,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'right',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    flexBasis: '28%',
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 4, 
    alignItems: 'center',
    gap: 6,
    overflow: 'hidden', 
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: 11, 
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0, 
    textAlign: 'center',
    width: '100%', 
  },
  // ESTILOS NOVOS PARA O OLHO NO CANTO
formaturaCard: {
    position: 'relative', 
  },
  eyeButtonFormatura: {
    position: 'absolute',
    top: 6,   // <-- MUDOU AQUI: de 'bottom' para 'top'
    right: 6,
    padding: 4,
    zIndex: 10, // Garante que o clique funcione bem
  }
});