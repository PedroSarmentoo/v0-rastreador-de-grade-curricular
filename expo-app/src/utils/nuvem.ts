// Sincronização MANUAL do progresso com o Supabase (tabela public.backups, uma linha por usuário).
// Envia o mesmo conteúdo do backup em arquivo, SEM os PDFs anexos (pesados demais para o banco).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { restaurarBackup } from './backup';

const PREFIXO_CHAVES = '@grade_curricular';

export interface DadosNuvem {
  dados: Record<string, string>;
  atualizadoEm: string;
}

function exigirCliente() {
  if (!supabase) throw new Error('A nuvem ainda não está configurada neste app.');
  return supabase;
}

async function usuarioAtual() {
  const { data, error } = await exigirCliente().auth.getUser();
  if (error || !data.user) throw new Error('Entre na sua conta para sincronizar.');
  return data.user;
}

export async function lerDadosLocais(): Promise<Record<string, string>> {
  const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIXO_CHAVES));
  const pares = await AsyncStorage.multiGet(chaves);
  const dados: Record<string, string> = {};
  pares.forEach(([k, v]) => { if (v !== null) dados[k] = v; });
  return dados;
}

/** Quando a nuvem foi atualizada pela última vez (null se ainda não há nada salvo). */
export async function consultarNuvem(): Promise<DadosNuvem | null> {
  const user = await usuarioAtual();
  const { data, error } = await exigirCliente()
    .from('backups').select('dados, atualizado_em').eq('user_id', user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { dados: data.dados as Record<string, string>, atualizadoEm: data.atualizado_em as string } : null;
}

/** Substitui o que está na nuvem pelos dados deste aparelho. */
export async function enviarParaNuvem(): Promise<void> {
  const user = await usuarioAtual();
  const dados = await lerDadosLocais();
  const { error } = await exigirCliente().from('backups').upsert({ user_id: user.id, dados });
  if (error) throw new Error(error.message);
}

/** Substitui os dados deste aparelho pelos da nuvem (os anexos locais atuais são mantidos só se o item existir nos dois lados). */
export async function baixarDaNuvem(): Promise<boolean> {
  const nuvem = await consultarNuvem();
  if (!nuvem) return false;
  await restaurarBackup({ app: 'unigrade', versao: 1, criadoEm: nuvem.atualizadoEm, dados: nuvem.dados, anexos: {} });
  return true;
}
