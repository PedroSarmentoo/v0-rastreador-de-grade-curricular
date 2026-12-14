import React, { useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { CheckSquare, PlaySquare, Square, Lock, LayoutGrid, Search, X } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { Disciplina } from '../types';
import { webTransition } from './animations';

export type FiltroStatus = 'todas' | Disciplina['status'];

// Remove acentos e caixa para a busca ("calculo" encontra "Cálculo")
export const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const combinaFiltro = (d: Disciplina, filtro: FiltroStatus, busca: string) =>
  (filtro === 'todas' || d.status === filtro) && (!busca || normalizar(d.nome).includes(normalizar(busca)));

const OPCOES: { key: FiltroStatus; label: string; Icon: React.ComponentType<{ size?: number; color?: string }>; color: string; bg: string; border: string }[] = [
  { key: 'todas', label: 'Todas', Icon: LayoutGrid, color: colors.text, bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.25)' },
  { key: 'disponivel', label: 'Disponíveis', Icon: Square, color: colors.disponivel, bg: colors.disponivelBg, border: colors.disponivelBorder },
  { key: 'cursando', label: 'Cursando', Icon: PlaySquare, color: colors.cursando, bg: colors.cursandoBg, border: colors.cursandoBorder },
  { key: 'concluida', label: 'Concluídas', Icon: CheckSquare, color: colors.concluida, bg: colors.concluidaBg, border: colors.concluidaBorder },
  { key: 'bloqueada', label: 'Sem pré-requisitos', Icon: Lock, color: colors.bloqueada, bg: colors.bloqueadaBg, border: colors.bloqueadaBorder },
];

interface Props {
  filtro: FiltroStatus;
  onFiltro: (f: FiltroStatus) => void;
  busca: string;
  onBusca: (b: string) => void;
  contagem: Record<FiltroStatus, number>;
}

export function FiltroGrade({ filtro, onFiltro, busca, onBusca, contagem }: Props) {
  const { width } = useWindowDimensions();
  // No celular os chips ficam numa linha só, com rolagem horizontal
  const compacto = width < 600;
  const buscaRef = useRef<TextInput>(null);

  // Atalho (web): "/" foca a busca, exceto quando já se está digitando em algum campo
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      const tag = alvo?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || alvo?.isContentEditable) return;
      e.preventDefault();
      buscaRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const chips = OPCOES.map(({ key, label, Icon, color, bg, border }) => {
    const ativo = filtro === key;
    return (
      <Pressable
        key={key}
        onPress={() => onFiltro(ativo && key !== 'todas' ? 'todas' : key)}
        accessibilityRole="button"
        accessibilityState={{ selected: ativo }}
        style={({ hovered, pressed }: any) => [
          styles.chip,
          webTransition('background-color, border-color, transform'),
          ativo ? { backgroundColor: bg, borderColor: border } : (hovered || pressed) && styles.chipHover,
          pressed && { transform: [{ scale: 0.96 }] },
        ]}
      >
        <Icon size={15} color={color} />
        <Text style={[styles.chipLabel, ativo && { color: colors.text }]}>{label}</Text>
        <View style={[styles.count, ativo && { backgroundColor: border }]}>
          <Text style={[styles.countText, ativo && { color: colors.text }]}>{contagem[key] ?? 0}</Text>
        </View>
      </Pressable>
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          ref={buscaRef}
          value={busca}
          onChangeText={onBusca}
          onKeyPress={(e: any) => {
            // Esc limpa a busca e sai do campo
            if (Platform.OS === 'web' && e.nativeEvent?.key === 'Escape') { onBusca(''); buscaRef.current?.blur(); }
          }}
          placeholder="Buscar disciplina (atalho: /)"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          accessibilityLabel="Buscar disciplina"
        />
        {busca.length > 0 && (
          <TouchableOpacity onPress={() => onBusca('')} hitSlop={10} accessibilityLabel="Limpar busca">
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {compacto ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll} style={styles.chipsScrollView}>
          {chips}
        </ScrollView>
      ) : (
        <View style={styles.chips}>{chips}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, flex: 1, minWidth: 0 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 14, height: '100%', outlineStyle: 'none' } as any,
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipsScroll: { flexDirection: 'row', gap: 8, paddingHorizontal: 6 },
  chipsScrollView: { marginHorizontal: -6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent',
  },
  chipHover: { backgroundColor: 'rgba(255,255,255,0.04)' },
  chipLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  count: { minWidth: 22, paddingHorizontal: 6, height: 20, borderRadius: 10, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
});
