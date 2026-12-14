import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// URL e chave PUBLICÁVEL (feita para ficar no navegador; quem protege os dados é o RLS do banco).
// Vêm de variáveis de ambiente EXPO_PUBLIC_* (arquivo .env.local no PC; painel do Vercel em produção).
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** false enquanto as variáveis não estiverem configuradas: o app funciona normalmente, só sem nuvem. */
export const supabaseConfigurado = !!url && !!chave;

export const supabase = supabaseConfigurado
  ? createClient(url!, chave!, {
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        // PKCE: o link mágico volta com ?code=..., sem usar o # (que o app usa na navegação)
        flowType: 'pkce',
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;
