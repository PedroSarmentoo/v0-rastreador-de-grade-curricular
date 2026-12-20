import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../theme/colors';
import { LoginScreen } from '../screens/LoginScreen';
import { supabase, supabaseConfigurado } from '../lib/supabase';

const CHAVE_SEM_CONTA = '@grade_curricular_login_dispensado';

/**
 * Mostra a tela de login antes do app enquanto o usuário não estiver conectado
 * e não tiver escolhido "Continuar sem conta". Sem Supabase configurado, o app abre direto.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const [carregando, setCarregando] = useState(supabaseConfigurado);
  const [logado, setLogado] = useState(false);
  const [semConta, setSemConta] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    (async () => {
      const [{ data }, dispensado] = await Promise.all([supabase!.auth.getSession(), AsyncStorage.getItem(CHAVE_SEM_CONTA)]);
      if (!ativo) return;
      setLogado(!!data.session);
      setSemConta(dispensado === '1');
      setCarregando(false);
    })();
    const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
      setLogado(!!sessao);
      if (evento === 'SIGNED_OUT') {
        // Ao sair da conta, volta para a tela de login
        setSemConta(false);
        AsyncStorage.removeItem(CHAVE_SEM_CONTA);
      }
    });
    return () => { ativo = false; data.subscription.unsubscribe(); };
  }, []);

  if (!supabaseConfigurado) return <>{children}</>;

  if (carregando) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!logado && !semConta) {
    return (
      <LoginScreen
        onContinuarSemConta={() => {
          setSemConta(true);
          AsyncStorage.setItem(CHAVE_SEM_CONTA, '1');
        }}
      />
    );
  }

  return <>{children}</>;
}
