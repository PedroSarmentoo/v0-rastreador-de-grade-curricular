import React, { useState, useMemo, useCallback } from 'react';
import { ScrollView, StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { AppModal, FadeInView, ScalePressable } from '../components/animations';
import { useFeedback } from '../components/feedback';
import { FiltroGrade, FiltroStatus, combinaFiltro } from '../components/FiltroGrade';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, X, CheckCircle, Info, Sparkles, Flame, SearchX } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { EstatisticasHeader } from '../components/EstatisticasHeader';
import { SemestreSection } from '../components/SemestreSection';
import { Confetti } from '../components/Confetti';
import { useLayout } from '../theme/layout';

export function HomeScreen() {
  const { semestres, progressoPercentual, disciplinas, matricular } = useDisciplinas();

  const { isDesktop, pagePadding } = useLayout();

  const [modalPlanejamentoVisible, setModalPlanejamentoVisible] = useState(false);
  const [materiasSelecionadas, setMateriasSelecionadas] = useState<string[]>([]);
  const [filtro, setFiltro] = useState<FiltroStatus>('todas');
  const [busca, setBusca] = useState('');
  const { confirm, notify } = useFeedback();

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

  // Filtra apenas as matérias que o aluno já tem os pré-requisitos concluídos
  const materiasDisponiveis = useMemo(() => {
    return disciplinas.filter(d => d.status === 'disponivel');
  }, [disciplinas]);

  // --- O RADAR DE GARGALOS ---
  // Conta quantas matérias no curso dependem desta disciplina
  const contarDependentes = useCallback((idMateria: string) => {
    return disciplinas.filter(d => d.preRequisitos.includes(idMateria)).length;
  }, [disciplinas]);

  // Algoritmo de sugestão de grade
  const sugerirGradeIdeal = () => {
    const materiasOrdenadas = [...materiasDisponiveis].sort((a, b) => {
      const pesoA = contarDependentes(a.id);
      const pesoB = contarDependentes(b.id);

      // Prioriza as que destrancam mais matérias (gargalos)
      if (pesoB !== pesoA) return pesoB - pesoA;
      // Se empatar, prioriza as de semestres mais antigos (que ficaram para trás)
      return a.semestre - b.semestre;
    });

    let horasAcumuladas = 0;
    const novaSelecao: string[] = [];

    for (const materia of materiasOrdenadas) {
      const ch = materia.cargaHoraria || 60; // Assume 60h se não houver carga cadastrada
      
      if (horasAcumuladas + ch <= 360) {
        novaSelecao.push(materia.id);
        horasAcumuladas += ch;
      }
    }

    setMateriasSelecionadas(novaSelecao);
  };

  // Calcula o status dinâmico do planejamento
  const resumoPlanejamento = useMemo(() => {
    const selecionadas = disciplinas.filter(d => materiasSelecionadas.includes(d.id));
    const totalHoras = selecionadas.reduce((acc, curr) => acc + (curr.cargaHoraria || 0), 0);
    
    let statusTexto = 'Selecione matérias';
    let statusCor = colors.textMuted;
    let porcentagem = 0; 

    if (totalHoras > 0) {
      porcentagem = Math.min((totalHoras / 400) * 100, 100); 

      if (totalHoras <= 180) {
        statusTexto = 'Semestre Leve 🍃';
        statusCor = '#22e58a'; 
      } else if (totalHoras <= 360) {
        statusTexto = 'Semestre Ideal ⚖️';
        statusCor = '#2f9bff'; 
      } else {
        statusTexto = 'Semestre Pesado ⚠️';
        statusCor = '#ff5a6e'; 
      }
    }

    return { quantidade: selecionadas.length, totalHoras, statusTexto, statusCor, porcentagem };
  }, [materiasSelecionadas, disciplinas]);

  const toggleMateriaNoPlanejamento = (id: string) => {
    setMateriasSelecionadas(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const confirmarMatricula = async () => {
    if (materiasSelecionadas.length === 0) return;
    
    const pesado = resumoPlanejamento.totalHoras > 360;
    const ok = await confirm({
      title: 'Confirmar matrícula?',
      message: `Iniciar o semestre com ${resumoPlanejamento.quantidade} matérias (${resumoPlanejamento.totalHoras}h no total)?` +
        (pesado ? '\n\nAtenção: essa carga horária é alta.' : ''),
      confirmLabel: 'Matricular',
      destructive: pesado,
    });
    if (!ok) return;
    matricular(materiasSelecionadas);
    setModalPlanejamentoVisible(false);
    notify({ type: 'success', title: 'Bom semestre! 🎓', message: `${materiasSelecionadas.length} matérias marcadas como "cursando".` });
    setMateriasSelecionadas([]);
  };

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

          <ScalePressable
            style={[styles.inlinePlanButton, !isDesktop && { alignSelf: 'stretch' }]}
            onPress={() => setModalPlanejamentoVisible(true)}
            pressedScale={0.96}
          >
            <BookOpen size={20} color={colors.onAccent} />
            <Text style={styles.inlinePlanButtonText}>Montar Semestre</Text>
            {materiasSelecionadas.length > 0 && (
              <View style={styles.inlineBadge}>
                <Text style={styles.inlineBadgeText}>{materiasSelecionadas.length}</Text>
              </View>
            )}
          </ScalePressable>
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

      {/* --- MODAL DO SIMULADOR --- */}
      <AppModal visible={modalPlanejamentoVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDesktop && styles.modalContentDesktop]}>
            
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <BookOpen size={20} color={colors.text} />
                <Text style={styles.modalTitle}>Montar Semestre</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setModalPlanejamentoVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {materiasDisponiveis.length === 0 ? (
              <View style={styles.emptyState}>
                <Info size={40} color={colors.textMuted} />
                <Text style={styles.emptyText}>Nenhuma matéria disponível no momento. Conclua seus pré-requisitos!</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>
                
                <TouchableOpacity 
                  style={styles.sugestaoButton}
                  onPress={sugerirGradeIdeal}
                  activeOpacity={0.7}
                >
                  <Sparkles size={24} color="#ffb020" />
                  <View style={styles.textFlex}>
                    <Text style={styles.sugestaoTitle}>Sugestão Inteligente</Text>
                    <Text style={styles.sugestaoSubtitle}>Prioriza matérias-gargalo no limite ideal de horas</Text>
                  </View>
                </TouchableOpacity>

                <Text style={styles.helperText}>Ou selecione manualmente as matérias:</Text>
                
                {materiasDisponiveis.map(materia => {
                  const isSelected = materiasSelecionadas.includes(materia.id);
                  const qtdDependentes = contarDependentes(materia.id);
                  const isGargalo = qtdDependentes >= 2;

                  return (
                    <TouchableOpacity 
                      key={materia.id}
                      style={[styles.materiaItem, isSelected && styles.materiaItemSelected]}
                      onPress={() => toggleMateriaNoPlanejamento(materia.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.textFlex}>
                        <View style={styles.nomeContainer}>
                          <Text style={[styles.materiaNomeCarrinho, isSelected && { color: colors.onAccent }]}>
                            {materia.nome}
                          </Text>
                          {materia.cargaHoraria && (
                            <View style={[styles.badgeCH, isSelected && { backgroundColor: 'rgba(6,16,42,0.15)' }]}>
                              <Text style={[styles.badgeCHText, isSelected && { color: colors.onAccent }]}>{materia.cargaHoraria}h</Text>
                            </View>
                          )}
                          {isGargalo && (
                            <View style={styles.badgeGargalo}>
                              <Flame size={12} color="#ff5a6e" />
                              <Text style={styles.badgeGargaloText}>GARGALO</Text>
                            </View>
                          )}
                        </View>

                        <Text style={[styles.materiaDetalhe, isSelected && { color: 'rgba(6,16,42,0.75)' }]}>
                          Do {materia.semestre}º Semestre • Tranca {qtdDependentes} matérias
                        </Text>
                      </View>
                      
                      <View style={styles.checkboxContainer}>
                        {isSelected ? (
                          <CheckCircle size={24} color={colors.onAccent} />
                        ) : (
                          <View style={styles.unselectedCircle} />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.resumoContainer}>
              <View style={styles.termometroContainer}>
                <View style={styles.termometroTextos}>
                  <Text style={[styles.termometroStatus, { color: resumoPlanejamento.statusCor }]}>
                    {resumoPlanejamento.statusTexto}
                  </Text>
                  <Text style={styles.resumoHoras}>Total: <Text style={styles.resumoHorasBold}>{resumoPlanejamento.totalHoras}h</Text></Text>
                </View>
                <View style={styles.barraFundo}>
                  <View style={[styles.barraProgresso, { width: `${resumoPlanejamento.porcentagem}%`, backgroundColor: resumoPlanejamento.statusCor }]} />
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.confirmarButton, materiasSelecionadas.length === 0 && styles.confirmarButtonDisabled]}
                disabled={materiasSelecionadas.length === 0}
                onPress={confirmarMatricula}
              >
                <Text style={styles.confirmarButtonText}>Iniciar Semestre</Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </AppModal>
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
  
  // --- BOTÃO MONTAR SEMESTRE ---
  inlinePlanButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.disponivel, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, gap: 8, boxShadow: '0px 2px 2px rgba(0, 0, 0, 0.2)', height: 44 },
  inlinePlanButtonText: { color: colors.onAccent, fontSize: 14, fontWeight: 'bold' },
  inlineBadge: { backgroundColor: '#ff5a6e', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginLeft: 4 },
  inlineBadgeText: { color: colors.onAccent, fontSize: 12, fontWeight: 'bold' },

  // --- MODAL: ESTRUTURA ---
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%', minHeight: '50%', width: '100%', paddingBottom: Platform.OS === 'ios' ? 40 : 20 },
  modalContentDesktop: { alignSelf: 'center', width: '100%', maxWidth: 600, height: '80%', borderRadius: 24, marginBottom: 'auto', marginTop: 'auto', paddingBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitleContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  scrollPadding: { paddingBottom: 20 },

  // --- MODAL: BOTÃO SUGESTÃO E ITENS ---
  helperText: { fontSize: 14, color: colors.textMuted, marginBottom: 12, marginTop: 8 },
  sugestaoButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 176, 32, 0.1)', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 176, 32, 0.3)', gap: 12, marginBottom: 8 },
  sugestaoTitle: { fontSize: 16, fontWeight: 'bold', color: '#ffb020', marginBottom: 2 },
  sugestaoSubtitle: { fontSize: 13, color: colors.textMuted, flexWrap: 'wrap' },
  
  materiaItem: { padding: 16, borderRadius: 12, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  materiaItemSelected: { backgroundColor: colors.cursando, borderColor: colors.cursando },
  
  nomeContainer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4, gap: 6 },
  materiaNomeCarrinho: { fontSize: 15, fontWeight: '600', color: colors.text },
  badgeGargalo: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 90, 110, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, gap: 4, marginTop: 2 },
  badgeGargaloText: { fontSize: 10, color: '#ff5a6e', fontWeight: 'bold' },
  badgeCH: { backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: colors.border },
  badgeCHText: { fontSize: 10, color: colors.textMuted, fontWeight: 'bold' },
  materiaDetalhe: { fontSize: 13, color: colors.textMuted, flexWrap: 'wrap', marginTop: 2 },
  
  checkboxContainer: { paddingLeft: 8, justifyContent: 'center', alignItems: 'center' },
  unselectedCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border },
  
  // --- MODAL: RESUMO E BOTÃO FINAL ---
  resumoContainer: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border, gap: 16 },
  termometroContainer: { gap: 8 },
  termometroTextos: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  termometroStatus: { fontSize: 15, fontWeight: 'bold' },
  resumoHoras: { fontSize: 14, color: colors.textMuted },
  resumoHorasBold: { fontWeight: 'bold', color: colors.text },
  barraFundo: { height: 8, backgroundColor: colors.surfaceLight, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  barraProgresso: { height: '100%', borderRadius: 4 },
  
  confirmarButton: { backgroundColor: colors.concluida, padding: 16, borderRadius: 12, alignItems: 'center' },
  confirmarButtonDisabled: { opacity: 0.5, backgroundColor: colors.textMuted },
  confirmarButtonText: { color: colors.onAccent, fontSize: 16, fontWeight: 'bold' },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 16 },
  emptyText: { textAlign: 'center', color: colors.textMuted, fontSize: 15, paddingHorizontal: 20 },
});