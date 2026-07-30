import 'react-native-url-polyfill/auto';
import React, { useState } from 'react';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';

import { GraduationCap, FileText, Settings, Home, Menu, ArrowLeftRight } from 'lucide-react-native';

import { DisciplinasProvider } from './src/contexts/DisciplinasContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { AtividadesScreen } from './src/screens/AtividadesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { EquivalenciasScreen } from './src/screens/EquivalenciasScreen';

import { DashboardScreen } from './src/screens/DashboardScreen';
import { colors } from './src/theme/colors';

import { Platform } from 'react-native';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from "@vercel/speed-insights/next"

// Renderizando de forma segura a Analytics apenas se estiver rodando na web
const SafeAnalytics = () => {
  if (Platform.OS === 'web') {
    return <Analytics />;
  }
  return null;
};

function MainNavigator() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'grade' | 'atividades' | 'equivalencias' | 'settings'>('dashboard');
  const [isCollapsed, setIsCollapsed] = useState(true);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      {/* MENU LATERAL (SIDEBAR) */}
      <View style={[styles.sidebar, { width: isCollapsed ? 80 : 260, paddingTop: Math.max(insets.top, 24), paddingBottom: Math.max(insets.bottom, 24) }]}>
        
        <View style={[styles.logoContainer, isCollapsed && { justifyContent: 'center', paddingHorizontal: 0 }]}>
          <TouchableOpacity onPress={() => setIsCollapsed(!isCollapsed)} activeOpacity={0.7} style={styles.toggleBtn}>
            {isCollapsed ? <Menu size={28} color={colors.disponivel} /> : <GraduationCap size={32} color={colors.disponivel} />}
          </TouchableOpacity>
          {!isCollapsed && <Text style={styles.logoText}>Unigrade</Text>}
          {!isCollapsed && (
             <TouchableOpacity onPress={() => setIsCollapsed(true)} activeOpacity={0.7} style={{ marginLeft: 'auto' }}>
               <Menu size={24} color={colors.textMuted} />
             </TouchableOpacity>
          )}
        </View>

        <View style={styles.navItems}>
          <TouchableOpacity style={[styles.navItem, isCollapsed && styles.navItemCollapsed, activeTab === 'dashboard' && styles.navItemActive]} onPress={() => setActiveTab('dashboard')} activeOpacity={0.7}>
            <Home size={22} color={activeTab === 'dashboard' ? colors.disponivel : colors.textMuted} />
            {!isCollapsed && <Text style={[styles.navLabel, activeTab === 'dashboard' && styles.navLabelActive]}>Início</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={[styles.navItem, isCollapsed && styles.navItemCollapsed, activeTab === 'grade' && styles.navItemActive]} onPress={() => setActiveTab('grade')} activeOpacity={0.7}>
            <GraduationCap size={22} color={activeTab === 'grade' ? colors.disponivel : colors.textMuted} />
            {!isCollapsed && <Text style={[styles.navLabel, activeTab === 'grade' && styles.navLabelActive]}>Grade Curricular</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={[styles.navItem, isCollapsed && styles.navItemCollapsed, activeTab === 'atividades' && styles.navItemActive]} onPress={() => setActiveTab('atividades')} activeOpacity={0.7}>
            <FileText size={22} color={activeTab === 'atividades' ? colors.disponivel : colors.textMuted} />
            {!isCollapsed && <Text style={[styles.navLabel, activeTab === 'atividades' && styles.navLabelActive]}>Atividades ACC</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={[styles.navItem, isCollapsed && styles.navItemCollapsed, activeTab === 'equivalencias' && styles.navItemActive]} onPress={() => setActiveTab('equivalencias')} activeOpacity={0.7}>
            <ArrowLeftRight size={22} color={activeTab === 'equivalencias' ? colors.disponivel : colors.textMuted} />
            {!isCollapsed && <Text style={[styles.navLabel, activeTab === 'equivalencias' && styles.navLabelActive]}>Equivalências</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.navFooter}>
          <TouchableOpacity style={[styles.navItem, isCollapsed && styles.navItemCollapsed, activeTab === 'settings' && styles.navItemActive]} onPress={() => setActiveTab('settings')} activeOpacity={0.7}>
            <Settings size={22} color={activeTab === 'settings' ? colors.disponivel : colors.textMuted} />
            {!isCollapsed && <Text style={[styles.navLabel, activeTab === 'settings' && styles.navLabelActive]}>Configurações</Text>}
          </TouchableOpacity>
        </View>
      </View>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <View style={styles.content}>
        {activeTab === 'dashboard' && <DashboardScreen onChangeTab={setActiveTab} />}
        {activeTab === 'grade' && <HomeScreen />}
        {activeTab === 'atividades' && <AtividadesScreen />}
        {activeTab === 'equivalencias' && <EquivalenciasScreen />}
        {activeTab === 'settings' && <SettingsScreen onNavigateToGrade={() => setActiveTab('grade')} />}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <DisciplinasProvider>
        <MainNavigator />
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
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 40,
    paddingHorizontal: 12,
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
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 14,
  },
  navItemCollapsed: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  toggleBtn: {
    padding: 4,
  },
  navItemActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  navLabel: {
    fontSize: 15,
    color: colors.textMuted,
    fontWeight: '500',
  },
  navLabelActive: {
    color: colors.disponivel,
    fontWeight: 'bold',
  },
  navFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  content: { flex: 1, backgroundColor: colors.background },
});