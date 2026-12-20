import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Target, Clock, ChevronRight, TrendingUp, MapPin, CalendarDays, Award, PieChart, Activity, AlertTriangle, TrendingDown, Frown } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MEDIA_ATUAL, getMediaAprovacao } from '../utils/regrasAprovacao';
import { calcularCR } from '../utils/cr';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { RingProgress, HistogramBars } from '../components/charts';
import { SimuladorCR } from '../components/SimuladorCR';
import { AvisoLogin } from '../components/AvisoLogin';
import { FadeInView, AnimatedCounter } from '../components/animations';
import { useLayout } from '../theme/layout';
import { AreaChartCR, DonutStatus } from '../components/dashboardCharts';
import { SimuladorFormatura } from '../components/SimuladorFormatura';
import { ofertaDoCurso, visaoDoSemestre, projetarFormatura, ritmoHistorico, RITMO_MAX, RITMO_MIN } from '../utils/projecaoFormatura';

type Aba = 'geral' | 'simulador';
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'geral', rotulo: 'Visão geral' },
  { id: 'simulador', rotulo: 'Simulador de formatura' },
];

export function DashboardScreen({ onChangeTab }: { onChangeTab: (tab: any) => void }) {
  const { disciplinas, atividades, nomeCurso } = useDisciplinas();
  const { isDesktop, isWide, pagePadding } = useLayout();
  const cr = useMemo(() => calcularCR(disciplinas), [disciplinas]);
  const crAcum = cr.acumulado ?? 0;
  const cell = isWide ? styles.cellWide : styles.cellFull;
  const [aba, setAba] = useState<Aba>('geral');
  const [ritmo, setRitmo] = useState<number | null>(null);
  const ritmoAuto = useMemo(() => ritmoHistorico(disciplinas), [disciplinas]);
  const ritmoUsado = ritmo ?? ritmoAuto;
  const projecao = useMemo(() => { const v = visaoDoSemestre(disciplinas); return projetarFormatura(v.disciplinas, ritmoUsado, v.periodoAtual, ofertaDoCurso(nomeCurso, disciplinas)); }, [disciplinas, ritmoUsado, nomeCurso]);
  const statusFatias = useMemo(() => [
    { rotulo: 'Concluída', valor: disciplinas.filter(d => d.status === 'concluida').length, cor: colors.concluida },
    { rotulo: 'Cursando', valor: disciplinas.filter(d => d.status === 'cursando').length, cor: colors.cursando },
    { rotulo: 'Disponível', valor: disciplinas.filter(d => d.status === 'disponivel').length, cor: colors.disponivel },
    { rotulo: 'Bloqueada', valor: disciplinas.filter(d => d.status === 'bloqueada').length, cor: colors.bloqueada },
  ], [disciplinas]);

  // --- CÁLCULO DE ESTATÍSTICAS ---
  const totalDisciplinas = disciplinas.length || 1; 
  const disciplinasConcluidas = disciplinas.filter(d => d.status === 'concluida').length;
  const progressoCurso = Math.round((disciplinasConcluidas / totalDisciplinas) * 100) || 0;

  const horasAcc = (atividades.listaAcc || []).reduce((acc, item) => acc + item.horas, 0);

  const getNomeDisciplina = (id: string) => disciplinas.find(d => d.id === id)?.nome || 'Materia';

  const stats = useMemo(() => {
    let notaSum = 0;
    let countConcluidas = 0;
    let reprovNota = 0;
    let reprovFalta = 0;
    let reprovAmbos = 0;
    
    // Ranges for Histogram
    let rangeReprovado = 0; // abaixo da média atual
    let rangeMedia = 0;     // da média atual até 69
    let range70to89 = 0;
    let range90to100 = 0;

    const notasList: {nome: string; nota: number}[] = [];

    disciplinas.forEach(d => {
      if (d.status === 'concluida') countConcluidas++;

      if (d.notaFinal !== undefined) {
        notasList.push({ nome: d.nome, nota: d.notaFinal });
        notaSum += d.notaFinal;
        
        if (d.notaFinal < MEDIA_ATUAL) rangeReprovado++;
        else if (d.notaFinal < 70) rangeMedia++;
        else if (d.notaFinal < 90) range70to89++;
        else range90to100++;
      }

      if (d.reprovacoes) {
        d.reprovacoes.forEach(r => {
          if (r.motivo === 'nota') reprovNota++;
          else if (r.motivo === 'falta') reprovFalta++;
          else if (r.motivo === 'ambos') reprovAmbos++;
        });
      }
    });

    const mediaGeral = notasList.length > 0 ? (notaSum / notasList.length) : 0;
    const totalReprovacoes = reprovNota + reprovFalta + reprovAmbos;
    
    // Sort pra melhores e piores
    const sorted = [...notasList].sort((a, b) => b.nota - a.nota);
    const melhores = sorted.slice(0, 3);
    const piores = [...sorted].reverse().slice(0, 3);

    // Taxa de sucesso (tentativas bem sucedidas vs totais)
    const tentativasTotais = countConcluidas + totalReprovacoes;
    const taxaSucesso = tentativasTotais > 0 ? countConcluidas / tentativasTotais : 0;

    return {
      mediaGeral: mediaGeral.toFixed(1),
      totalReprovacoes, 
      reprovNota, 
      reprovFalta, 
      reprovAmbos,
      melhores, 
      piores, 
      totalComNota: notasList.length,
      countConcluidas,
      taxaSucesso,
      tentativasTotais,
      histograma: [rangeReprovado, rangeMedia, range70to89, range90to100]
    };
  }, [disciplinas]);




  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={[styles.header, { paddingHorizontal: pagePadding, paddingTop: isDesktop ? 28 : 20 }]}>
        <FadeInView offsetY={0} offsetX={-12}>
          <Text style={styles.greeting}>Olá, Estudante! 👋</Text>
          <Text style={styles.subtitle}>Aqui está o seu resumo acadêmico</Text>
        </FadeInView>
      </View>

      <View style={[styles.tabs, { paddingHorizontal: pagePadding }]}>
        {ABAS.map(a => (
          <TouchableOpacity key={a.id} onPress={() => setAba(a.id)} style={[styles.tab, aba === a.id && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: aba === a.id }}>
            <Text style={[styles.tabTxt, aba === a.id && styles.tabTxtOn]}>{a.rotulo}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={[styles.content, { padding: pagePadding }]} showsVerticalScrollIndicator={false}>
        <AvisoLogin onAbrirConfiguracoes={() => onChangeTab('settings')} />

        {aba === 'simulador' && <SimuladorFormatura />}

        {aba === 'geral' && (<>
        {/* --- ESTATÍSTICAS --- */}
        <View style={styles.statsGrid}>
          
          <FadeInView delay={60} offsetY={14} scaleFrom={0.96} style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(96, 165, 250, 0.1)' }]}>
              <TrendingUp size={20} color="#60a5fa" />
            </View>
            <AnimatedCounter value={progressoCurso} suffix="%" delay={150} style={styles.statValue} />
            <Text style={styles.statLabel}>Curso Concluído</Text>
          </FadeInView>

          <FadeInView delay={130} offsetY={14} scaleFrom={0.96} style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(251, 191, 36, 0.1)' }]}>
              <Target size={20} color="#fbbf24" />
            </View>
            <AnimatedCounter value={Math.max(0, 200 - horasAcc)} suffix="h" delay={200} style={styles.statValue} />
            <Text style={styles.statLabel}>Horas Faltantes</Text>
            <Text style={styles.statSubValueRight}>Total: {horasAcc}h</Text>
          </FadeInView>

          <FadeInView delay={200} offsetY={14} scaleFrom={0.96} style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(74, 222, 128, 0.1)' }]}>
              <Award size={20} color={colors.concluida} />
            </View>
            <AnimatedCounter value={disciplinasConcluidas} delay={250} style={styles.statValue} />
            <Text style={styles.statLabel}>Disciplinas Concluídas</Text>
            <Text style={styles.statSubValueRight}>de {disciplinas.length}</Text>
          </FadeInView>

          <FadeInView delay={270} offsetY={14} scaleFrom={0.96} style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(251, 191, 36, 0.1)' }]}>
              <Activity size={20} color={colors.cursando} />
            </View>
            <AnimatedCounter value={disciplinas.filter(d => d.status === 'cursando').length} delay={320} style={styles.statValue} />
            <Text style={styles.statLabel}>Cursando Agora</Text>
          </FadeInView>

        </View>

        <View style={[styles.sectionsGrid, { marginTop: 20 }]}>
          {cr.porSemestre.length > 0 && (
            <View style={[styles.dashboardSection, cell]}>
              <Text style={styles.dashboardSectionTitle}>Evolução do CR</Text>
              <Text style={styles.cardSub}>CR de cada semestre — toque ou passe o mouse num ponto</Text>
              <AreaChartCR pontos={cr.porSemestre.map(x => ({ rotulo: x.periodo, valor: x.crExato }))} />
            </View>
          )}
          <View style={[styles.dashboardSection, cell]}>
            <Text style={styles.dashboardSectionTitle}>Status das disciplinas</Text>
            <Text style={styles.cardSub}>{disciplinas.length} no total</Text>
            <DonutStatus fatias={statusFatias} />
          </View>

          <View style={[styles.dashboardSection, styles.cellFull]}>
            <View style={styles.projHead}>
              <View style={{ flex: 1, minWidth: 220 }}>
                <Text style={styles.dashboardSectionTitle}>Projeção até a formatura</Text>
                <Text style={styles.cardSub}>No ritmo de {ritmoUsado} disciplinas por semestre{ritmo === null ? ' (seu ritmo médio)' : ''}</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setRitmo(Math.max(RITMO_MIN, ritmoUsado - 1))} accessibilityLabel="Diminuir ritmo"><Text style={styles.stepTxt}>−</Text></TouchableOpacity>
                <Text style={styles.stepVal}>{ritmoUsado}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setRitmo(Math.min(RITMO_MAX, ritmoUsado + 1))} accessibilityLabel="Aumentar ritmo"><Text style={styles.stepTxt}>+</Text></TouchableOpacity>
              </View>
            </View>
            {projecao.periodoFormatura ? (
              <>
                <View style={styles.projKpis}>
                  <View><Text style={styles.projBig}>{projecao.periodoFormatura}</Text><Text style={styles.cardSub}>Formatura prevista</Text></View>
                  <View><Text style={styles.projBig}>{projecao.semestresRestantes}</Text><Text style={styles.cardSub}>{projecao.semestresRestantes === 1 ? 'semestre restante' : 'semestres restantes'}</Text></View>
                  <View><Text style={styles.projBig}>{projecao.restantes}</Text><Text style={styles.cardSub}>disciplinas faltando</Text></View>
                </View>
                {projecao.caminhoCritico > 0 && (
                  <Text style={styles.projNota}>Caminho crítico: a maior sequência de pré-requisitos pendentes tem {projecao.caminhoCritico} {projecao.caminhoCritico === 1 ? 'disciplina' : 'disciplinas'} — por mais carga que você pegue, esse é o limite mínimo.</Text>
                )}
                <View style={styles.tl}>
                  {projecao.linha.map((it, i) => {
                    const cor = it.tipo === 'andamento' ? colors.cursando : it.tipo === 'formatura' ? colors.concluida : colors.disponivel;
                    const rot = it.tipo === 'andamento' ? 'Em andamento' : it.tipo === 'formatura' ? 'Formatura prevista' : 'Planejado';
                    return (
                      <View key={i} style={styles.tlItem}>
                        <View style={[styles.tlDot, { backgroundColor: cor }]} />
                        <Text style={styles.tlTxt}>{it.periodo} · {rot}</Text>
                        <Text style={styles.tlSub}>{it.disciplinas === 0 ? 'nenhuma disciplina restante é ofertada neste semestre' : `${it.disciplinas} ${it.disciplinas === 1 ? 'disciplina' : 'disciplinas'}`}</Text>
                      </View>
                    );
                  })}
                </View>
                <TouchableOpacity onPress={() => setAba('simulador')} style={styles.linkSim}><Text style={styles.linkSimTxt}>Escolher as disciplinas de cada semestre →</Text></TouchableOpacity>
              </>
            ) : (
              <Text style={styles.projNota}>Nenhuma disciplina pendente — todas já foram concluídas. 🎓</Text>
            )}
          </View>
        </View>
        </>)}

        {aba === 'geral' && (<>
        {/* --- ANÁLISE DE DESEMPENHO --- */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Desempenho</Text>
        </View>

        <View style={styles.sectionsGrid}>
        {/* CARD CR / MÉDIA GERAL */}
        <FadeInView delay={200} offsetY={14} style={[styles.crCard, cell]}>
          <Text style={styles.crLabel}>Coeficiente de Rendimento (CR)</Text>
          <View style={styles.crValueContainer}>
            <Award size={32} color={crAcum >= MEDIA_ATUAL ? colors.concluida : crAcum > 0 ? colors.cursando : colors.textMuted} style={{marginRight: 8}} />
            <AnimatedCounter
              value={crAcum}
              delay={250}
              duration={1000}
              style={[ styles.crValue, { color: crAcum >= MEDIA_ATUAL ? colors.concluida : crAcum > 0 ? colors.cursando : colors.textMuted } ]}
            />
          </View>
          <Text style={styles.crSubtext}>
            {cr.tentativas > 0
              ? `Média ponderada pela carga horária, contando ${cr.tentativas} ${cr.tentativas === 1 ? 'tentativa' : 'tentativas'} (aprovações e reprovações).`
              : 'Registre notas e semestres nas disciplinas concluídas para calcular o CR.'}
          </Text>
          {(cr.semNota > 0 || cr.semPeriodo > 0) && (
            <Text style={styles.crAviso}>
              {cr.semNota > 0 ? `${cr.semNota} reprovação(ões) sem nota ficaram de fora. ` : ''}
              {cr.semPeriodo > 0 ? `${cr.semPeriodo} nota(s) sem semestre entram só no CR geral.` : ''}
            </Text>
          )}
        </FadeInView>

        {/* CR POR SEMESTRE */}
        {cr.porSemestre.length > 0 && (
          <FadeInView delay={230} offsetY={14} style={[styles.dashboardSection, cell]}>
            <View style={styles.dashboardSectionHeader}>
              <TrendingUp size={20} color={colors.disponivel} />
              <Text style={styles.dashboardSectionTitle}>CR por Semestre</Text>
            </View>
            {cr.porSemestre.map((s) => {
              const ok = s.cr >= getMediaAprovacao(s.periodo);
              const cor = ok ? colors.concluida : colors.cursando;
              return (
                <View key={s.periodo} style={styles.crSemRow}>
                  <Text style={styles.crSemPeriodo}>{s.periodo}</Text>
                  <View style={styles.crSemTrilho}>
                    <View style={[styles.crSemBarra, { width: `${Math.min(s.crExato, 100)}%`, backgroundColor: cor }]} />
                  </View>
                  <Text style={[styles.crSemValor, { color: cor }]}>{s.cr}</Text>
                </View>
              );
            })}
          </FadeInView>
        )}

        {/* SIMULADOR DE CR + ALERTA DE RISCO (largura total) */}
        <FadeInView delay={250} offsetY={14} style={styles.cellFull}>
          <SimuladorCR />
        </FadeInView>

        {/* SEÇÃO GRÁFICO - TAXA DE SUCESSO */}
        {stats.tentativasTotais > 0 && (
          <FadeInView delay={270} offsetY={14} style={[styles.dashboardSection, cell]}>
            <View style={styles.dashboardSectionHeader}>
              <PieChart size={20} color={colors.disponivel} />
              <Text style={styles.dashboardSectionTitle}>Taxa de Aprovação</Text>
            </View>
            
            <View style={styles.progressChartContainer}>
              <RingProgress
                value={stats.taxaSucesso}
                label={`${Math.round(stats.taxaSucesso * 100)}%`}
                sublabel={`${stats.countConcluidas} de ${stats.tentativasTotais} concluídas`}
                color={colors.concluida}
              />
            </View>
          </FadeInView>
        )}

        {/* SEÇÃO GRÁFICO - DISTRIBUIÇÃO DAS NOTAS */}
        {stats.totalComNota > 0 && (
          <FadeInView delay={340} offsetY={14} style={[styles.dashboardSection, cell]}>
            <View style={styles.dashboardSectionHeader}>
              <Activity size={20} color={colors.cursando} />
              <Text style={styles.dashboardSectionTitle}>Distribuição das Notas</Text>
            </View>
            
            <View style={styles.barChartWrapper}>
              <HistogramBars
                labels={[`0-${MEDIA_ATUAL - 1}`, `${MEDIA_ATUAL}-69`, '70-89', '90-100']}
                values={stats.histograma}
                colors={[colors.error, colors.cursando, colors.disponivel, colors.concluida]}
              />
            </View>
          </FadeInView>
        )}

        {/* SEÇÃO REPROVAÇÕES */}
        <FadeInView delay={410} offsetY={14} style={[styles.dashboardSection, cell]}>
          <View style={styles.dashboardSectionHeader}>
            <AlertTriangle size={20} color={colors.error} />
            <Text style={styles.dashboardSectionTitle}>Histórico de Reprovações</Text>
          </View>
          
          <View style={styles.statsGridRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statBoxValue, { color: stats.totalReprovacoes === 0 ? colors.textMuted : colors.text }]}>{stats.totalReprovacoes}</Text>
              <Text style={styles.statBoxLabel}>Total</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statBoxValue, {color: stats.totalReprovacoes === 0 ? colors.textMuted : colors.cursando}]}>{stats.reprovNota}</Text>
              <Text style={styles.statBoxLabel}>Por Nota</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statBoxValue, {color: stats.totalReprovacoes === 0 ? colors.textMuted : colors.concluida}]}>{stats.reprovFalta}</Text>
              <Text style={styles.statBoxLabel}>Frequência</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statBoxValue, {color: stats.totalReprovacoes === 0 ? colors.textMuted : colors.error}]}>{stats.reprovAmbos}</Text>
              <Text style={styles.statBoxLabel}>Ambos</Text>
            </View>
          </View>
        </FadeInView>

        {/* SEÇÃO MELHORES DISCIPLINAS */}
        {stats.melhores.length > 0 && (
          <FadeInView delay={480} offsetY={14} style={[styles.dashboardSection, cell]}>
            <View style={styles.dashboardSectionHeader}>
              <TrendingUp size={20} color={colors.concluida} />
              <Text style={styles.dashboardSectionTitle}>Top 3 Melhores Notas</Text>
            </View>
            {stats.melhores.map((item, index) => (
              <View key={index} style={styles.rankingRow}>
                <Text style={styles.rankingName} numberOfLines={1}>{item.nome}</Text>
                <Text style={[ styles.rankingNota, {color: colors.concluida}]}>{item.nota.toFixed(1)}</Text>
              </View>
            ))}
          </FadeInView>
        )}

        {/* SEÇÃO PIORES DISCIPLINAS */}
        {stats.piores.length > 0 && (
          <FadeInView delay={550} offsetY={14} style={[styles.dashboardSection, cell]}>
            <View style={styles.dashboardSectionHeader}>
              <TrendingDown size={20} color={colors.error} />
              <Text style={styles.dashboardSectionTitle}>Maiores Dificuldades</Text>
            </View>
            {stats.piores.map((item, index) => (
              <View key={index} style={styles.rankingRow}>
                <Text style={styles.rankingName} numberOfLines={1}>{item.nome}</Text>
                <Text style={[ styles.rankingNota, {color: colors.error}]}>{item.nota.toFixed(1)}</Text>
              </View>
            ))}
          </FadeInView>
        )}

        </View>

        </>)}

        {aba === 'geral' && stats.totalComNota === 0 && stats.totalReprovacoes === 0 && (
          <FadeInView delay={600} offsetY={14} style={styles.emptyStateStats}>
            <Frown size={48} color={colors.border} />
            <Text style={styles.emptyStateText}>
              Ainda não há dados suficientes.{'\n'}Adicione notas nas disciplinas para desbloquear estas estatísticas.
            </Text>
          </FadeInView>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexDirection: 'row', gap: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabOn: { borderBottomColor: colors.primary },
  tabTxt: { color: colors.textMuted, fontWeight: '600', fontSize: 14 },
  tabTxtOn: { color: colors.text },
  cardSub: { color: colors.textMuted, fontSize: 12.5, marginTop: 2, marginBottom: 12 },
  projHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { color: colors.text, fontSize: 18, fontWeight: '600' },
  stepVal: { color: colors.text, fontSize: 18, fontWeight: '700', minWidth: 22, textAlign: 'center' },
  projKpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 32, marginBottom: 14 },
  projBig: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  projNota: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  tl: { gap: 10, marginBottom: 6 },
  tlItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tlDot: { width: 10, height: 10, borderRadius: 5 },
  tlTxt: { color: colors.text, fontWeight: '600', fontSize: 14 },
  tlSub: { color: colors.textMuted, fontSize: 12.5 },
  linkSim: { marginTop: 12, alignSelf: 'flex-start' },
  linkSimTxt: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  header: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  greeting: { fontSize: 26, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 15, color: colors.textMuted },
  
  content: { padding: 16, paddingBottom: 100 },
  
  dashboardBtn: {
    backgroundColor: colors.primary, 
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
    boxShadow: '0px 4px 6px rgba(139, 123, 255, 0.3)',
  },
  dashboardBtnText: {
    color: colors.background,
    fontWeight: 'bold',
    fontSize: 15,
  },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 0 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 12, marginTop: 0 },
  seeAllText: { fontSize: 14, color: colors.disponivel, fontWeight: '600' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { flexGrow: 1, flexShrink: 1, flexBasis: 140, minWidth: 140, backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  statIconBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontSize: 24, fontWeight: '900', color: colors.text, marginBottom: 2 },
  statLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  // Antes: position absolute (sobrepunha o rótulo em cards estreitos). Agora fica no fluxo, abaixo do rótulo.
  statSubValueRight: { marginTop: 4, fontSize: 11, color: colors.textMuted, fontWeight: '600' },

  aulasList: { gap: 8 },
  aulaDashboardCard: { flexDirection: 'row', backgroundColor: colors.surfaceLight, borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  aulaTimeBox: { backgroundColor: 'rgba(96, 165, 250, 0.1)', paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.border },
  aulaTimeText: { color: colors.disponivel, fontWeight: 'bold', fontSize: 14 },
  aulaTimeSub: { color: colors.disponivel, fontSize: 11, opacity: 0.8 },
  aulaInfoBox: { flex: 1, padding: 12, justifyContent: 'center' },
  aulaTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  aulaLocalRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  aulaLocalText: { color: colors.textMuted, fontSize: 12 },

  lembreteCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceLight, padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  lembreteInfo: { flex: 1, marginRight: 12 },
  lembreteTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  lembreteCat: { fontSize: 13, color: colors.textMuted },
  lembreteDateBox: { backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginRight: 12 },
  lembreteDate: { fontSize: 14, fontWeight: 'bold', color: colors.disponivel },

  emptyState: { alignItems: 'center', backgroundColor: colors.surface, padding: 24, borderRadius: 16, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  emptyText: { color: colors.textMuted, textAlign: 'center', marginTop: 12, marginBottom: 16, fontSize: 14, lineHeight: 20 },
  addBtn: { backgroundColor: colors.surfaceLight, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  addBtnText: { color: colors.text, fontWeight: '600', fontSize: 13 },

  /* --- STYLES DAS ESTATISTICAS --- */
  crCard: { backgroundColor: colors.surfaceHover, padding: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 0, borderWidth: 1, borderColor: colors.border },
  crLabel: { fontSize: 14, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 12, letterSpacing: 0.5, textAlign: 'center' },
  crValueContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  crValue: { fontSize: 48, fontWeight: 'bold' },
  crAviso: { fontSize: 12, color: colors.cursando, textAlign: 'center', marginTop: 8 },
  crSemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  crSemPeriodo: { width: 52, fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  crSemTrilho: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.background, overflow: 'hidden' },
  crSemBarra: { height: '100%', borderRadius: 4 },
  crSemValor: { width: 32, textAlign: 'right', fontSize: 14, fontWeight: '700' },
  crSubtext: { fontSize: 12, color: colors.text, textAlign: 'center', fontStyle: 'italic' },
  
  dashboardSection: { marginBottom: 0, backgroundColor: colors.surfaceHover, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  dashboardSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 },
  dashboardSectionTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text },
  
  sectionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  cellFull: { width: '100%' },
  cellWide: { flexBasis: '48%', flexGrow: 1, minWidth: 0 },
  statsGridRow: { flexDirection: 'row', gap: 6, justifyContent: 'space-between' },
  statBox: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 8, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  statBoxValue: { fontSize: 22, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  statBoxLabel: { fontSize: 10, color: colors.textMuted, fontWeight: '600', textAlign: 'center', lineHeight: 12 },
  
  rankingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  rankingName: { flex: 1, fontSize: 14, color: colors.text, paddingRight: 16 },
  rankingNota: { fontSize: 16, fontWeight: 'bold' },
  
  emptyStateStats: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 20 },
  emptyStateText: { marginTop: 16, color: colors.textMuted, textAlign: 'center', fontSize: 14, lineHeight: 22 },

  progressChartContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  barChartWrapper: { marginTop: 8, width: '100%' },
});