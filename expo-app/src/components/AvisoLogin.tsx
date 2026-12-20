import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CloudOff } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { ScalePressable, webTransition } from './animations';
import { supabase, supabaseConfigurado } from '../lib/supabase';

/** Aviso na tela de Início quando o usuário não está conectado à conta (nuvem). */
export function AvisoLogin({ onAbrirConfiguracoes }: { onAbrirConfiguracoes: () => void }) {
  const [carregado, setCarregado] = useState(false);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setLogado(!!data.session); setCarregado(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setLogado(!!s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabaseConfigurado || !carregado || logado) return null;

  return (
    <View style={styles.box} accessibilityRole="alert">
      <CloudOff size={20} color={colors.cursando} />
      <View style={{ flex: 1 }}>
        <Text style={styles.text}>
          Você não está conectado. Seu progresso fica só neste navegador. Para entrar e sincronizar na nuvem, vá em{' '}
          <Text style={styles.bold}>Ajustes → Sincronizar na nuvem</Text>.
        </Text>
        <ScalePressable style={[styles.btn, webTransition()]} onPress={onAbrirConfiguracoes} accessibilityRole="button">
          <Text style={styles.btnText}>Ir para Ajustes</Text>
        </ScalePressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: 'rgba(251, 191, 36, 0.1)', borderWidth: 1, borderColor: 'rgba(251, 191, 36, 0.35)', borderRadius: 14, padding: 14, marginBottom: 16 },
  text: { color: colors.text, fontSize: 13, lineHeight: 19 },
  bold: { fontWeight: '700' },
  btn: { alignSelf: 'flex-start', marginTop: 10, backgroundColor: colors.cursando, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  btnText: { color: colors.onAccent, fontWeight: '700', fontSize: 13 },
});
