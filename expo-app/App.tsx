import 'react-native-url-polyfill/auto';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, TouchableOpacity, Pressable, Animated, useWindowDimensions, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FeedbackProvider } from './src/components/feedback';
import { AuthGate } from './src/components/AuthGate';

import { GraduationCap, FileText, Settings, Home, Menu, ArrowLeftRight } from 'lucide-react-native';

import { DisciplinasProvider } from './src/contexts/DisciplinasContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { AtividadesScreen } from './src/screens/AtividadesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { EquivalenciasScreen } from './src/screens/EquivalenciasScreen';

import { DashboardScreen } from './src/screens/DashboardScreen';
import { colors } from './src/theme/colors';
import { CONTENT_MAX_WIDTH } from './src/theme/layout';
import { installWebGlobalStyles } from './src/theme/webGlobal';

installWebGlobalStyles();
import { FadeInView, easeOut, prefersReducedMotion, webTransition } from './src/components/animations';

import { Platform } from 'react-native';
import { Analytics } from '@vercel/analytics/react';

// Renderizando de forma segura a Analytics apenas se estiver rodando na web
const SafeAnalytics = () => {
  if (Platform.OS === 'web') {
    return <Analytics />;
  }
  return null;
};

type Tab = 'dashboard' | 'grade' | 'atividades' | 'equivalencias' | 'settings';

const SIDEBAR_COLLAPSED = 80;
const SIDEBAR_EXPANDED = 260;

interface NavItemProps {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  active: boolean;
  collapsed: boolean;
  onPress: () => void;
}

function NavItem({ icon: Icon, label, active, collapsed, onPress }: NavItemProps) {
  const activeAnim = useRef(new Animated.Value(active ? 1 : 0)).current;
  const iconScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(activeAnim, { toValue: active ? 1 : 0, duration: 220, easing: easeOut, useNativeDriver: false }).start();
    if (active && !prefersReducedMotion()) {
      Animated.sequence([
        Animated.timing(iconScale, { toValue: 1.18, duration: 120, useNativeDriver: false }),
        Animated.spring(iconScale, { toValue: 1, speed: 16, bounciness: 12, useNativeDriver: false }),
      ]).start();
    }
  }, [active]);

  const color = active ? colors.primary : colors.textMuted;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} {...({ title: collapsed ? label : undefined } as any)}>
      {({ hovered, pressed }: any) => (
        <Animated.View
          style={[
            styles.navItem,
            {
              backgroundColor: activeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [hovered || pressed ? 'rgba(255, 255, 255, 0.04)' : 'rgba(96, 165, 250, 0)', 'rgba(96, 165, 250, 0.12)'],
              }),
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          {/* Indicador lateral do item ativo */}
          <Animated.View
            style={[
              styles.navIndicator,
              { opacity: activeAnim, transform: [{ scaleY: activeAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            <Icon size={22} color={color} />
          </Animated.View>
          {!collapsed && (
            <FadeInView offsetY={0} offsetX={-8} duration={260} delay={80}>
              <Text numberOfLines={1} style={[styles.navLabel, webTransition('color'), active && styles.navLabelActive]}>
                {label}
              </Text>
            </FadeInView>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

const TABS: { key: Tab; icon: NavItemProps['icon']; label: string; short: string }[] = [
  { key: 'dashboard', icon: Home, label: 'Início', short: 'Início' },
  { key: 'grade', icon: GraduationCap, label: 'Grade Curricular', short: 'Grade' },
  { key: 'atividades', icon: FileText, label: 'Atividades ACC', short: 'ACC' },
  { key: 'equivalencias', icon: ArrowLeftRight, label: 'Equivalências', short: 'Equiv.' },
  { key: 'settings', icon: Settings, label: 'Configurações', short: 'Ajustes' },
];

// Barra de navegação inferior (telas estreitas / celular)
function BottomTabBar({ active, onChange, bottomInset }: { active: Tab; onChange: (t: Tab) => void; bottomInset: number }) {
  const [barWidth, setBarWidth] = useState(0);
  const index = TABS.findIndex((t) => t.key === active);
  const pos = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(pos, { toValue: index, speed: 18, bounciness: 6, useNativeDriver: false }).start();
  }, [index]);

  const itemWidth = barWidth / TABS.length;

  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(bottomInset, 8) }]} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
      {barWidth > 0 && (
        <Animated.View
          style={[
            styles.bottomPill,
            { width: itemWidth - 16, transform: [{ translateX: Animated.add(Animated.multiply(pos, itemWidth), 8) }] },
          ]}
        />
      )}
      {TABS.map(({ key, icon: Icon, short, label }) => {
        const isActive = key === active;
        return (
          <Pressable
            key={key}
            style={styles.bottomItem}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: isActive }}
          >
            <Icon size={22} color={isActive ? colors.primary : colors.textMuted} />
            <Text numberOfLines={1} style={[styles.bottomLabel, isActive && styles.bottomLabelActive]}>{short}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// --- Navegação entre abas ---
// Web: a aba fica na URL (#grade, #atividades...), então recarregar mantém a aba
// e o botão "voltar" do navegador funciona.
// Celular: a última aba é lembrada e o botão "voltar" do Android retorna à aba anterior.
const SLUGS: Record<Tab, string> = {
  dashboard: 'inicio',
  grade: 'grade',
  atividades: 'atividades',
  equivalencias: 'equivalencias',
  settings: 'configuracoes',
};
const ULTIMA_ABA_KEY = '@unigrade_ultima_aba';
const isTab = (v: unknown): v is Tab => typeof v === 'string' && v in SLUGS;

function abaDaUrl(): Tab | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const slug = window.location.hash.replace(/^#\/?/, '');
  const aba = (Object.keys(SLUGS) as Tab[]).find((t) => SLUGS[t] === slug);
  return aba ?? null;
}

function useAbaAtiva(): [Tab, (t: Tab) => void] {
  const [aba, setAba] = useState<Tab>(() => abaDaUrl() ?? 'dashboard');
  const atual = useRef(aba);
  const historico = useRef<Tab[]>([]); // usado no celular

  useEffect(() => { atual.current = aba; }, [aba]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const onPop = () => setAba(abaDaUrl() ?? 'dashboard');
      window.addEventListener('popstate', onPop);
      return () => window.removeEventListener('popstate', onPop);
    }
    AsyncStorage.getItem(ULTIMA_ABA_KEY).then((v) => { if (isTab(v)) setAba(v); }).catch(() => {});
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const anterior = historico.current.pop();
      if (!anterior) return false; // sem histórico: comportamento padrão (sair do app)
      setAba(anterior);
      AsyncStorage.setItem(ULTIMA_ABA_KEY, anterior).catch(() => {});
      return true;
    });
    return () => sub.remove();
  }, []);

  const navegar = useCallback((nova: Tab) => {
    if (nova === atual.current) return;
    if (Platform.OS === 'web') {
      window.history.pushState(null, '', `#${SLUGS[nova]}`);
    } else {
      historico.current.push(atual.current);
      AsyncStorage.setItem(ULTIMA_ABA_KEY, nova).catch(() => {});
    }
    setAba(nova);
  }, []);

  return [aba, navegar];
}

function MainNavigator() {
  const [activeTab, setActiveTab] = useAbaAtiva();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Em telas largas a barra já começa aberta (com os nomes); o usuário pode recolher
  const [isCollapsed, setIsCollapsed] = useState(() => width < 1280);
  const isMobile = width < 768;
  const sidebarWidth = useRef(new Animated.Value(SIDEBAR_COLLAPSED)).current;

  useEffect(() => {
    Animated.timing(sidebarWidth, {
      toValue: isCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED,
      duration: prefersReducedMotion() ? 0 : 320,
      easing: easeOut,
      useNativeDriver: false,
    }).start();
  }, [isCollapsed]);

  const nav = (tab: Tab, icon: NavItemProps['icon'], label: string) => (
    <NavItem icon={icon} label={label} active={activeTab === tab} collapsed={isCollapsed} onPress={() => setActiveTab(tab)} />
  );

  const content = (
    // a key força a transição a cada troca de aba
    <FadeInView key={activeTab} style={styles.screen} offsetY={14} duration={380}>
      {activeTab === 'dashboard' && <DashboardScreen onChangeTab={setActiveTab} />}
      {activeTab === 'grade' && <HomeScreen />}
      {activeTab === 'atividades' && <AtividadesScreen />}
      {activeTab === 'equivalencias' && <EquivalenciasScreen />}
      {activeTab === 'settings' && <SettingsScreen onNavigateToGrade={() => setActiveTab('grade')} />}
    </FadeInView>
  );

  if (isMobile) {
    return (
      <View style={[styles.container, { flexDirection: 'column' }]}>
        <View style={styles.content}>{content}</View>
        <BottomTabBar active={activeTab} onChange={setActiveTab} bottomInset={insets.bottom} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* MENU LATERAL (SIDEBAR) */}
      <Animated.View style={[styles.sidebar, { width: sidebarWidth, paddingTop: Math.max(insets.top, 24), paddingBottom: Math.max(insets.bottom, 24) }]}>
        
        <View style={styles.logoContainer}>
          <TouchableOpacity onPress={() => setIsCollapsed(!isCollapsed)} activeOpacity={0.7} style={styles.toggleBtn} accessibilityRole="button" accessibilityLabel={isCollapsed ? 'Expandir menu' : 'Menu'}>
            {isCollapsed ? <Menu size={28} color={colors.primary} /> : <GraduationCap size={28} color={colors.primary} />}
          </TouchableOpacity>
          {!isCollapsed && (
            <FadeInView offsetY={0} offsetX={-8} duration={260} delay={80} style={styles.logoTextWrap}>
              <Text style={styles.logoText} numberOfLines={1}>Unigrade</Text>
              <TouchableOpacity onPress={() => setIsCollapsed(true)} activeOpacity={0.7} style={{ marginLeft: 'auto', padding: 6 }} accessibilityRole="button" accessibilityLabel="Recolher menu">
                <Menu size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </FadeInView>
          )}
        </View>

        <View style={styles.navItems}>
          {nav('dashboard', Home, 'Início')}
          {nav('grade', GraduationCap, 'Grade Curricular')}
          {nav('atividades', FileText, 'Atividades ACC')}
          {nav('equivalencias', ArrowLeftRight, 'Equivalências')}
        </View>

        <View style={styles.navFooter}>
          {nav('settings', Settings, 'Configurações')}
        </View>
      </Animated.View>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <View style={styles.content}>{content}</View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <DisciplinasProvider>
        <FeedbackProvider>
          <AuthGate>
            <MainNavigator />
          </AuthGate>
        </FeedbackProvider>
      </DisciplinasProvider>
      <SafeAnalytics />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, flexDirection: 'row' },
  sidebar: {
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingHorizontal: 16,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 40,
    // Mantém o ícone sempre na mesma posição (centralizado quando recolhido)
    paddingHorizontal: 6,
    height: 40,
  },
  logoTextWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  navItems: {
    flex: 1,
    gap: 8,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    // 13px faz o ícone (22px) ficar centralizado na sidebar recolhida (80px)
    paddingHorizontal: 13,
    borderRadius: 12,
    gap: 14,
    overflow: 'hidden',
  },
  navIndicator: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  toggleBtn: {
    padding: 4,
  },
  navLabel: {
    fontSize: 15,
    color: colors.textMuted,
    fontWeight: '500',
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  navFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  content: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  // Em telas muito largas o conteúdo fica centralizado com largura confortável de leitura
  screen: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  bottomPill: {
    position: 'absolute',
    top: 6,
    left: 0,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 123, 255, 0.14)',
    pointerEvents: 'none',
  },
  bottomItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: 52 },
  bottomLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  bottomLabelActive: { color: colors.primary },
});