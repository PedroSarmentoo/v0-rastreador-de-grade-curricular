import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, SectionList, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, ChevronDown, ChevronUp, BookOpen, Clock } from 'lucide-react-native';
import { useLayout } from '../theme/layout';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { equivalenciasDados, GrupoEquivalencia } from '../data/equivalencias';
import { Disciplina } from '../types';
import { acharDisciplinaPorNome } from '../utils/importarHistorico';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

function getStatusBadge(disc: Disciplina): { label: string; color: string; bg: string } {
  switch (disc.status) {
    case 'concluida':
      return {
        label: disc.notaFinal !== undefined ? `Concluída · nota ${disc.notaFinal}` : 'Concluída',
        color: colors.concluida,
        bg: colors.concluidaBg,
      };
    case 'cursando':
      return {
        label: 'Cursando',
        color: colors.cursando,
        bg: colors.cursandoBg,
      };
    case 'disponivel':
      return {
        label: 'Disponível',
        color: colors.disponivel,
        bg: colors.disponivelBg,
      };
    case 'bloqueada':
      return {
        label: 'Bloqueada',
        color: colors.bloqueada,
        bg: colors.bloqueadaBg,
      };
  }
}

// function EquivalenciaItem({ grupo }: { grupo: GrupoEquivalencia }) {
function EquivalenciaItem({ grupo, disc }: { grupo: GrupoEquivalencia; disc?: Disciplina }) {
  const [expanded, setExpanded] = useState(false);
  const isConcluida = disc?.status === 'concluida';
  const statusBadge = disc ? getStatusBadge(disc) : null;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    // <View style={styles.card}>
    <View style={[styles.card, isConcluida && styles.cardConcluida]}>
      <TouchableOpacity style={styles.cardHeader} onPress={toggleExpand} activeOpacity={0.7}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.origemNome}>{grupo.disciplinaOrigem}</Text>
          <View style={styles.origemMeta}>
            <View style={styles.metaBadge}>
              <Clock size={12} color={colors.textMuted} />
              <Text style={styles.metaText}>{grupo.chsOrigem}h</Text>
            </View>
            <View style={styles.metaBadge}>
              <BookOpen size={12} color={colors.textMuted} />
              <Text style={styles.metaText}>{grupo.periodoOrigem} Período</Text>
            </View>
            {statusBadge && (
              <View style={[styles.statusBadge, { backgroundColor: statusBadge.bg }]}>
                <Text style={[styles.statusBadgeText, { color: statusBadge.color }]}>
                  {statusBadge.label}
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.expandIcon}>
          {expanded ? <ChevronUp size={20} color={colors.textMuted} /> : <ChevronDown size={20} color={colors.textMuted} />}
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expandedContent}>
          {/* <Text style={styles.opcoesTitle}>Você pode cursar em outros cursos:</Text> */}
          <Text style={styles.opcoesTitle}>
            {isConcluida
              ? 'Você já concluiu esta disciplina. Opções em outros cursos (caso precise):'
              : 'Você pode cursar em outros cursos:'}
          </Text>
          {grupo.opcoes.map((opcao, idx) => (
            <View key={idx} style={styles.opcaoItem}>
              <View style={styles.opcaoMain}>
                <Text style={styles.opcaoNome}>{opcao.nome}</Text>
                <View style={styles.cursoTag}>
                  <Text style={styles.cursoTagText}>{opcao.curso}</Text>
                </View>
              </View>
              <Text style={styles.opcaoMeta}>
                {[opcao.periodo ? `${opcao.periodo} Período` : null, opcao.chs ? `${opcao.chs}h` : null].filter(Boolean).join(' • ') || 'Sem informações adicionais'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function EquivalenciasScreen() {
  const { isDesktop, pagePadding } = useLayout();
  const [busca, setBusca] = useState('');
  const [soPendentes, setSoPendentes] = useState(false);
  // const { nomeCurso } = useDisciplinas();
  const { nomeCurso, disciplinas } = useDisciplinas();

  // Retorno antecipado movido para depois dos hooks para respeitar as regras de hooks do React:
  // if (nomeCurso !== 'Engenharia de Sistemas') { return (...); }

  const mapaDisciplinas = useMemo(() => {
    const mapa = new Map<string, Disciplina | undefined>();
    equivalenciasDados.forEach(grupo => {
      const id = acharDisciplinaPorNome(grupo.disciplinaOrigem, disciplinas);
      const disc = id ? disciplinas.find(d => d.id === id) : undefined;
      mapa.set(grupo.id, disc);
    });
    return mapa;
  }, [disciplinas]);

  const resumoConcluidas = useMemo(() => {
    let concluidas = 0;
    let totalCorrespondentes = 0;
    mapaDisciplinas.forEach(disc => {
      if (disc) {
        totalCorrespondentes += 1;
        if (disc.status === 'concluida') {
          concluidas += 1;
        }
      }
    });
    return { concluidas, totalCorrespondentes };
  }, [mapaDisciplinas]);

  const dadosFiltradosAgrupados = useMemo(() => {
    let dados = equivalenciasDados;
    if (busca) {
      const term = busca.toLowerCase();
      // dados = equivalenciasDados.filter(grupo =>
      dados = dados.filter(grupo =>
        grupo.disciplinaOrigem.toLowerCase().includes(term) ||
        grupo.opcoes.some(op => op.nome.toLowerCase().includes(term) || op.curso.toLowerCase().includes(term))
      );
    }
    if (soPendentes) {
      dados = dados.filter(grupo => mapaDisciplinas.get(grupo.id)?.status !== 'concluida');
    }

    const gruposMap = new Map<string, GrupoEquivalencia[]>();
    dados.forEach(item => {
      const periodo = item.periodoOrigem;
      if (!gruposMap.has(periodo)) {
        gruposMap.set(periodo, []);
      }
      gruposMap.get(periodo)!.push(item);
    });

    const secoes = Array.from(gruposMap.entries()).map(([title, data]) => ({
      title,
      data
    }));

    secoes.sort((a, b) => {
      const numA = parseInt(a.title) || 0;
      const numB = parseInt(b.title) || 0;
      return numA - numB;
    });

    return secoes;
  // }, [busca]);
  }, [busca, soPendentes, mapaDisciplinas]);

  if (nomeCurso !== 'Engenharia de Sistemas') {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]} edges={['top']}>
        <BookOpen size={48} color={colors.textMuted} style={{ marginBottom: 16 }} />
        <Text style={[styles.title, { textAlign: 'center' }]}>Recurso Indisponível</Text>
        <Text style={[styles.subtitle, { textAlign: 'center' }]}>
          A tabela de equivalências está disponível no momento apenas para o curso de Engenharia de Sistemas.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={[styles.header, { paddingHorizontal: pagePadding, paddingTop: isDesktop ? 28 : 20 }]}>
        <Text style={styles.title}>Equivalências</Text>
        <Text style={styles.subtitle}>Matérias de outros cursos que abatem a grade original de Engenharia de Sistemas.</Text>
        
        <View style={styles.searchContainer}>
          <Search size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por matéria ou curso..."
            placeholderTextColor={colors.textMuted}
            value={busca}
            onChangeText={setBusca}
          />
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, soPendentes && styles.filterChipActive]}
            onPress={() => setSoPendentes(prev => !prev)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: soPendentes }}
            accessibilityLabel="Mostrar só disciplinas pendentes"
          >
            <Text style={[styles.filterChipText, soPendentes && styles.filterChipTextActive]}>
              Só pendentes
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.resumoBox}>
          <View style={styles.resumoTrilho}>
            <View style={[styles.resumoBarra, { width: `${resumoConcluidas.totalCorrespondentes > 0 ? Math.round((resumoConcluidas.concluidas / resumoConcluidas.totalCorrespondentes) * 100) : 0}%` }]} />
          </View>
          <Text style={styles.resumoText}>
            {resumoConcluidas.concluidas} de {resumoConcluidas.totalCorrespondentes} disciplinas já concluídas na sua grade.
          </Text>
        </View>
      </View>

      <SectionList
        sections={dadosFiltradosAgrupados}
        keyExtractor={item => item.id}
        // renderItem={({ item }) => <EquivalenciaItem grupo={item} />}
        renderItem={({ item }) => (
          <EquivalenciaItem grupo={item} disc={mapaDisciplinas.get(item.id)} />
        )}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title} Período</Text>
          </View>
        )}
        contentContainerStyle={[styles.listContent, { padding: pagePadding }]}
        showsVerticalScrollIndicator={isDesktop}
        stickySectionHeadersEnabled={false}
        ListFooterComponent={
          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>
              As informações exibidas foram retiradas da tabela de equivalência fornecida pela Unimontes. É possível que outras disciplinas de outros cursos não listadas aqui também sejam equivalentes a disciplinas do curso de Engenharia de Sistemas.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 20,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: colors.text,
    fontSize: 15,
  },
  filterRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: 'rgba(139, 123, 255, 0.18)',
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  filterChipTextActive: {
    color: colors.text,
  },
  resumoBox: { marginTop: 14, gap: 8 },
  resumoTrilho: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceLight, overflow: 'hidden' },
  resumoBarra: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  resumoText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
  },
  sectionHeader: {
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginTop: 8,
    backgroundColor: colors.background,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardConcluida: {
    borderLeftWidth: 3,
    borderLeftColor: colors.concluida,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  origemNome: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  origemMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  expandIcon: {
    paddingLeft: 12,
  },
  expandedContent: {
    padding: 16,
    paddingTop: 0,
    backgroundColor: colors.surface,
  },
  opcoesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 12,
    marginTop: 8,
  },
  opcaoItem: {
    backgroundColor: colors.surfaceLight,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  opcaoMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  opcaoNome: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  cursoTag: {
    backgroundColor: 'rgba(139, 123, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 123, 255, 0.4)',
  },
  cursoTagText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: colors.primary,
  },
  opcaoMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  footerContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  }
});
