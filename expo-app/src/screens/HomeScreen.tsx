import React, { useState, useMemo } from 'react';
import { ScrollView, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { FadeInView } from '../components/animations';
import { FiltroGrade, FiltroStatus, combinaFiltro } from '../components/FiltroGrade';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchX } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { EstatisticasHeader } from '../components/EstatisticasHeader';
import { SemestreSection } from '../components/SemestreSection';
import { Confetti } from '../components/Confetti';
import { useLayout } from '../theme/layout';

export function HomeScreen() {
  const { semestres, progressoPercentual, disciplinas } = useDisciplinas();

  const { isDesktop, pagePadding } = useLayout();

  const [filtro, setFiltro] = useState<FiltroStatus>('todas');
  const [busca, setBusca] = useState('');

  const contagem = useMemo(() => {
    const c: Record<FiltroStatus, number> = { todas: 0, disponivel: 0, cursando: 0, concluida: 0, bloqueada: 0 };
    disciplinas.forEach(d => {
      if (!combinaFiltro(d, 'todas', busca)) return;
      c.todas++;
      c[d.status]++;
    });
    return c;
  }, [disciplinas, busca]);
  const nenhumResultado = contagem[filtro] === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Confetti isActive={progressoPercentual === 100} />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { padding: pagePadding, paddingTop: isDesktop ? 28 : 16 }]}
        showsVerticalScrollIndicator={isDesktop}
        stickyHeaderIndices={isDesktop ? [1] : undefined}
      >
        <EstatisticasHeader />
        
        <FadeInView delay={200} style={[styles.actionContainer, !isDesktop && styles.actionContainerMobile, isDesktop && styles.actionContainerSticky]}>
          <FiltroGrade filtro={filtro} onFiltro={setFiltro} busca={busca} onBusca={setBusca} contagem={contagem} />
        </FadeInView>

        {nenhumResultado && (
          <FadeInView style={styles.semResultado}>
            <SearchX size={40} color={colors.textMuted} />
            <Text style={styles.semResultadoTitulo}>Nenhuma disciplina encontrada</Text>
            <Text style={styles.semResultadoTexto}>Tente outro termo ou limpe os filtros.</Text>
            <TouchableOpacity style={styles.limparBtn} onPress={() => { setFiltro('todas'); setBusca(''); }}>
              <Text style={styles.limparBtnText}>Limpar filtros</Text>
            </TouchableOpacity>
          </FadeInView>
        )}

        {semestres.map((semestre) => (
          <SemestreSection key={semestre} semestre={semestre} filtro={filtro} busca={busca} />
        ))}
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // --- ESTRUTURA BASE ---
  container: { flex: 1, backgroundColor: colors.background },
  scrollView: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  textFlex: { flex: 1, paddingRight: 8 }, 
  
  // --- HEADER DE AÇÕES ---
  actionContainer: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, marginBottom: 24, width: '100%' },
  actionContainerMobile: { flexDirection: 'column', alignItems: 'stretch', gap: 16 },
  // Barra de busca/filtros fixa no topo ao rolar (desktop); fundo opaco para não vazar o conteúdo
  actionContainerSticky: { backgroundColor: colors.background, paddingTop: 12, paddingBottom: 12, marginTop: -12, zIndex: 10 },
  semResultado: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  semResultadoTitulo: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 8 },
  semResultadoTexto: { color: colors.textMuted, fontSize: 14 },
  limparBtn: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  limparBtnText: { color: colors.disponivel, fontWeight: '600' },
});