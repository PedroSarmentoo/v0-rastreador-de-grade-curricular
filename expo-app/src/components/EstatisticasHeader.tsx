import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { FadeInView, AnimatedCounter } from './animations';
import { useLayout } from '../theme/layout';
import { ofertaDoCurso, projetarFormatura, ritmoHistorico, visaoDoSemestre } from '../utils/projecaoFormatura';

// Cabeçalho da Grade (estilo K): título, % concluído, barra empilhada por status e formatura prevista.
export function EstatisticasHeader() {
  const {
    totalDisciplinas, disciplinasConcluidas, disciplinasCursando, progressoPercentual,
    nomeCurso, disciplinasDisponiveis, disciplinasBloqueadas, disciplinas,
  } = useDisciplinas();
  // Mesma projeção da aba Início, para as duas telas mostrarem a mesma data
  const anoEstimadoFormatura = useMemo(
    () => (() => { const v = visaoDoSemestre(disciplinas); return projetarFormatura(v.disciplinas, ritmoHistorico(disciplinas), v.periodoAtual, ofertaDoCurso(nomeCurso, disciplinas)).periodoFormatura; })() ?? 'Formado!',
    [disciplinas, nomeCurso],
  );
  const { isDesktop } = useLayout();
  const [mostrarFormatura, setMostrarFormatura] = useState(true);

  const total = totalDisciplinas || 1;
  const itens = [
    { rotulo: 'Concluídas', valor: disciplinasConcluidas, cor: colors.concluida },
    { rotulo: 'Cursando', valor: disciplinasCursando, cor: colors.cursando },
    { rotulo: 'Disponíveis', valor: disciplinasDisponiveis, cor: colors.disponivel },
    { rotulo: 'Sem pré-requisitos', valor: disciplinasBloqueadas, cor: colors.bloqueada },
  ];

  return (
    <FadeInView style={[styles.container, isDesktop && styles.containerDesktop]} offsetY={10}>
      <View style={styles.topo}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={styles.title}>Grade Curricular</Text>
          <Text style={styles.subtitle}>{nomeCurso} · {totalDisciplinas} disciplinas</Text>
        </View>
        <View style={styles.direita}>
          <View style={styles.bloco}>
            <AnimatedCounter value={progressoPercentual} suffix="%" delay={150} duration={900} style={styles.big} />
            <Text style={styles.blocoLabel}>concluído</Text>
          </View>
          <View style={styles.bloco}>
            <View style={styles.formRow}>
              <Text style={styles.big}>{mostrarFormatura ? anoEstimadoFormatura : '••••'}</Text>
              <TouchableOpacity
                onPress={() => setMostrarFormatura(!mostrarFormatura)}
                accessibilityRole="button"
                accessibilityLabel={mostrarFormatura ? 'Ocultar formatura prevista' : 'Mostrar formatura prevista'}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                {mostrarFormatura ? <Eye size={14} color={colors.textMuted} /> : <EyeOff size={14} color={colors.textMuted} />}
              </TouchableOpacity>
            </View>
            <Text style={styles.blocoLabel}>formatura prevista</Text>
          </View>
        </View>
      </View>

      <View style={styles.barra}>
        {itens.map((i) => (i.valor > 0 ? <View key={i.rotulo} style={{ flex: i.valor / total, backgroundColor: i.cor }} /> : null))}
      </View>
      <View style={styles.legenda}>
        {itens.map((i) => (
          <View key={i.rotulo} style={styles.leg}>
            <View style={[styles.dot, { backgroundColor: i.cor }]} />
            <Text style={styles.legVal}>{i.valor}</Text>
            <Text style={styles.legTxt}>{i.rotulo}</Text>
          </View>
        ))}
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.surface, borderRadius: 14, padding: 18, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  containerDesktop: { paddingVertical: 22, paddingHorizontal: 24 },
  topo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 18 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  direita: { flexDirection: 'row', gap: 28 },
  bloco: { alignItems: 'flex-start' },
  big: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  blocoLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  formRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barra: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, backgroundColor: colors.surfaceLight },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 12 },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legVal: { color: colors.text, fontWeight: '700', fontSize: 13 },
  legTxt: { color: colors.textMuted, fontSize: 13 },
});
