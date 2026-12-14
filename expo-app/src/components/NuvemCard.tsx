import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Cloud, CloudDownload, CloudUpload, LogOut, Mail } from 'lucide-react-native';
import type { Session } from '@supabase/supabase-js';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { useFeedback } from './feedback';
import { ScalePressable, webTransition } from './animations';
import { supabase, supabaseConfigurado } from '../lib/supabase';
import { baixarDaNuvem, consultarNuvem, enviarParaNuvem } from '../utils/nuvem';

const formatarData = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
};

/** Sincronização manual com a conta (Supabase). Login por link mágico no e-mail. */
export function NuvemCard() {
  const { recarregarDados } = useDisciplinas();
  const { notify, confirm } = useFeedback();
  const [sessao, setSessao] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [linkEnviado, setLinkEnviado] = useState(false);
  const [ultimaNuvem, setUltimaNuvem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<'link' | 'enviar' | 'baixar' | null>(null);

  const lerNuvem = useCallback(async () => {
    try {
      const n = await consultarNuvem();
      setUltimaNuvem(n ? formatarData(n.atualizadoEm) : null);
    } catch { /* sem rede: mantém o último valor */ }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (sessao) lerNuvem(); }, [sessao, lerNuvem]);

  if (!supabaseConfigurado || !supabase) return null; // sem variáveis de ambiente, o cartão some e o app segue local

  const enviarLink = async () => {
    const e = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(e)) { notify({ type: 'error', title: 'E-mail inválido', message: 'Confira o endereço digitado.' }); return; }
    setOcupado('link');
    try {
      const { error } = await supabase!.auth.signInWithOtp({
        email: e,
        options: { emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined },
      });
      if (error) throw error;
      setLinkEnviado(true);
    } catch (err: any) {
      notify({ type: 'error', title: 'Não foi possível enviar o link', message: err?.message || 'Tente novamente.' });
    } finally { setOcupado(null); }
  };

  const enviar = async () => {
    setOcupado('enviar');
    try {
      if (ultimaNuvem) {
        const ok = await confirm({
          title: 'Substituir os dados da nuvem?',
          message: `A nuvem foi atualizada em ${ultimaNuvem}. Ela passará a ter exatamente o que está neste aparelho.`,
          confirmLabel: 'Enviar',
          destructive: true,
        });
        if (!ok) return;
      }
      await enviarParaNuvem();
      await lerNuvem();
      notify({ type: 'success', title: 'Enviado para a nuvem', message: 'Os PDFs de ACC/AIEX não vão para a nuvem; use o backup em arquivo para eles.' });
    } catch (err: any) {
      notify({ type: 'error', title: 'Falha ao enviar', message: err?.message || 'Tente novamente.' });
    } finally { setOcupado(null); }
  };

  const baixar = async () => {
    setOcupado('baixar');
    try {
      const n = await consultarNuvem();
      if (!n) { notify({ type: 'info', title: 'Nada na nuvem ainda', message: 'Envie os dados deste aparelho primeiro.' }); return; }
      const ok = await confirm({
        title: 'Trazer os dados da nuvem?',
        message: `Versão de ${formatarData(n.atualizadoEm)}. Todos os dados atuais deste aparelho serão substituídos.`,
        confirmLabel: 'Trazer',
        destructive: true,
      });
      if (!ok) return;
      await baixarDaNuvem();
      await recarregarDados();
      notify({ type: 'success', title: 'Dados trazidos da nuvem', message: 'Seu progresso foi atualizado neste aparelho.' });
    } catch (err: any) {
      notify({ type: 'error', title: 'Falha ao baixar', message: err?.message || 'Tente novamente.' });
    } finally { setOcupado(null); }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Cloud size={20} color={colors.concluida} />
        <Text style={styles.title}>Sincronizar na nuvem</Text>
      </View>

      {!sessao ? (
        <>
          <Text style={styles.text}>
            Entre com seu e-mail para guardar o progresso na sua conta e abri-lo em outro aparelho. Você receberá um link de acesso, sem senha.
          </Text>
          {linkEnviado ? (
            <Text style={[styles.ultimo, { color: colors.concluida }]}>
              Link enviado para {email.trim()}. Abra o e-mail neste mesmo navegador e volte aqui.
            </Text>
          ) : (
            <View style={styles.actions}>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="seu@email.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="E-mail para entrar"
                onSubmitEditing={enviarLink}
              />
              <ScalePressable style={[styles.btn, styles.btnPrimary, webTransition()]} onPress={enviarLink} disabled={!!ocupado}>
                {ocupado === 'link' ? <ActivityIndicator size="small" color={colors.onAccent} /> : <Mail size={18} color={colors.onAccent} />}
                <Text style={styles.btnPrimaryText}>Receber link</Text>
              </ScalePressable>
            </View>
          )}
        </>
      ) : (
        <>
          <Text style={styles.text}>Conectado como {sessao.user.email}.</Text>
          <Text style={[styles.ultimo, !ultimaNuvem && { color: colors.cursando }]}>
            {ultimaNuvem ? `Última sincronização: ${ultimaNuvem}` : 'Ainda não há dados na nuvem.'}
          </Text>
          <View style={styles.actions}>
            <ScalePressable style={[styles.btn, styles.btnPrimary, webTransition()]} onPress={enviar} disabled={!!ocupado}>
              {ocupado === 'enviar' ? <ActivityIndicator size="small" color={colors.onAccent} /> : <CloudUpload size={18} color={colors.onAccent} />}
              <Text style={styles.btnPrimaryText}>Enviar para a nuvem</Text>
            </ScalePressable>
            <ScalePressable style={[styles.btn, styles.btnSecondary, webTransition()]} onPress={baixar} disabled={!!ocupado}>
              {ocupado === 'baixar' ? <ActivityIndicator size="small" color={colors.text} /> : <CloudDownload size={18} color={colors.text} />}
              <Text style={styles.btnSecondaryText}>Trazer da nuvem</Text>
            </ScalePressable>
            <ScalePressable style={[styles.btn, styles.btnSecondary, webTransition()]} onPress={() => supabase!.auth.signOut()} disabled={!!ocupado}>
              <LogOut size={18} color={colors.text} />
              <Text style={styles.btnSecondaryText}>Sair</Text>
            </ScalePressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  ultimo: { fontSize: 12, color: colors.textMuted, marginTop: 10, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  input: { flexGrow: 2, flexBasis: 200, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, color: colors.text, fontSize: 14 },
  btn: { flexGrow: 1, flexBasis: 160, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10 },
  btnPrimary: { backgroundColor: colors.concluida },
  btnPrimaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  btnSecondary: { backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border },
  btnSecondaryText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});
