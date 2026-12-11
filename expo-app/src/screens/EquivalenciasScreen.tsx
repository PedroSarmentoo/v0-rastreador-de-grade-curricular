import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, SectionList, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, ChevronDown, ChevronUp, BookOpen, Clock } from 'lucide-react-native';
import { useLayout } from '../theme/layout';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { equivalenciasDados, GrupoEquivalencia } from '../data/equivalencias';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

function EquivalenciaItem({ grupo }: { grupo: GrupoEquivalencia }) {
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.card}>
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
          </View>
        </View>
        <View style={styles.expandIcon}>
          {expanded ? <ChevronUp size={20} color={colors.textMuted} /> : <ChevronDown size={20} color={colors.textMuted} />}
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expandedContent}>
          <Text style={styles.opcoesTitle}>Você pode cursar em outros cursos:</Text>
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
  const { nomeCurso } = useDisciplinas();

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

  const dadosFiltradosAgrupados = useMemo(() => {
    let dados = equivalenciasDados;
    if (busca) {
      const term = busca.toLowerCase();
      dados = equivalenciasDados.filter(grupo => 
        grupo.disciplinaOrigem.toLowerCase().includes(term) ||
        grupo.opcoes.some(op => op.nome.toLowerCase().includes(term) || op.curso.toLowerCase().includes(term))
      );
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
  }, [busca]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={[styles.header, { paddingHorizontal: pagePadding, paddingTop: isDesktop ? 28 : 20 }]}>
        <Text style={styles.title}>Equivalências - Engenharia de Sistemas</Text>
        <Text style={styles.subtitle}>Encontre matérias em outros cursos que abatem a grade original de Eng. de Sistemas.</Text>
        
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
      </View>

      <SectionList
        sections={dadosFiltradosAgrupados}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <EquivalenciaItem grupo={item} />}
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
    backgroundColor: colors.surface,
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
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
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
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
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
    gap: 12,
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
    borderLeftColor: colors.disponivel,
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
    backgroundColor: colors.disponivelBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.disponivelBorder,
  },
  cursoTagText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: colors.disponivel,
  },
  opcaoMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  footerContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(47, 155, 255, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(47, 155, 255, 0.2)',
  },
  footerText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  }
});
