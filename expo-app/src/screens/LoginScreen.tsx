import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CloudCheck, GraduationCap, KeyRound, Mail, MailCheck, Smartphone } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { FadeInView, ScalePressable, webTransition } from '../components/animations';
import { useFeedback } from '../components/feedback';
import { supabase } from '../lib/supabase';

const REENVIO_SEGUNDOS = 30;

const BENEFICIOS = [
  { icon: Smartphone, texto: 'Abra seu progresso em qualquer aparelho' },
  { icon: CloudCheck, texto: 'Backup na nuvem, sem perder notas ao trocar de navegador' },
  { icon: KeyRound, texto: 'Sem senha: você recebe um link de acesso no e-mail' },
];

interface Props {
  /** Entrar sem conta: os dados ficam só neste aparelho. */
  onContinuarSemConta: () => void;
}

export function LoginScreen({ onContinuarSemConta }: Props) {
  const { notify } = useFeedback();
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((e) => e - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const emailValido = /^\S+@\S+\.\S+$/.test(email.trim());

  const enviarLink = async () => {
    const e = email.trim();
    if (!emailValido) {
      notify({ type: 'error', title: 'E-mail inválido', message: 'Confira o endereço digitado.' });
      return;
    }
    if (!supabase || enviando) return;
    setEnviando(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: e,
        options: { emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined },
      });
      if (error) throw error;
      setEnviadoPara(e);
      setEspera(REENVIO_SEGUNDOS);
    } catch (err: any) {
      notify({ type: 'error', title: 'Não foi possível enviar o link', message: err?.message || 'Tente novamente.' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <FadeInView style={styles.painel} offsetY={12}>
            <View style={styles.marca}>
              <View style={styles.logo}>
                <GraduationCap size={26} color={colors.onAccent} />
              </View>
              <Text style={styles.marcaNome}>UniGrade</Text>
            </View>

            {enviadoPara ? (
              <View style={styles.card}>
                <View style={styles.iconeEnviado}>
                  <MailCheck size={28} color={colors.concluida} />
                </View>
                <Text style={styles.titulo}>Confira seu e-mail</Text>
                <Text style={styles.texto}>
                  Enviamos um link de acesso para <Text style={styles.destaque}>{enviadoPara}</Text>. Abra o e-mail neste mesmo navegador e clique no link para entrar.
                </Text>
                <Text style={styles.dica}>Não chegou? Veja a caixa de spam.</Text>

                <ScalePressable
                  style={[styles.btnSecundario, webTransition(), espera > 0 && { opacity: 0.5 }]}
                  onPress={enviarLink}
                  disabled={espera > 0 || enviando}
                  accessibilityRole="button"
                >
                  {enviando ? <ActivityIndicator size="small" color={colors.text} /> : null}
                  <Text style={styles.btnSecundarioTxt}>{espera > 0 ? `Reenviar link em ${espera}s` : 'Reenviar link'}</Text>
                </ScalePressable>
                <ScalePressable
                  style={[styles.linkBtn, webTransition()]}
                  onPress={() => { setEnviadoPara(null); setEspera(0); }}
                  accessibilityRole="button"
                >
                  <ArrowLeft size={15} color={colors.textMuted} />
                  <Text style={styles.linkTxt}>Usar outro e-mail</Text>
                </ScalePressable>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.titulo}>Entrar</Text>
                <Text style={styles.texto}>Acompanhe sua grade curricular e sincronize o progresso na sua conta.</Text>

                <Text style={styles.label}>E-mail</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="seu@email.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  accessibilityLabel="E-mail para entrar"
                  onSubmitEditing={enviarLink}
                />

                <ScalePressable
                  style={[styles.btnPrimario, webTransition(), !emailValido && { opacity: 0.55 }]}
                  onPress={enviarLink}
                  disabled={enviando}
                  accessibilityRole="button"
                >
                  {enviando ? <ActivityIndicator size="small" color={colors.onAccent} /> : <Mail size={18} color={colors.onAccent} />}
                  <Text style={styles.btnPrimarioTxt}>Receber link de acesso</Text>
                </ScalePressable>

                <View style={styles.divisor}>
                  <View style={styles.linha} />
                  <Text style={styles.divisorTxt}>ou</Text>
                  <View style={styles.linha} />
                </View>

                <ScalePressable style={[styles.btnSecundario, webTransition()]} onPress={onContinuarSemConta} accessibilityRole="button">
                  <Text style={styles.btnSecundarioTxt}>Continuar sem conta</Text>
                </ScalePressable>
                <Text style={styles.dica}>Sem conta, seu progresso fica salvo só neste aparelho. Você pode entrar depois em Ajustes.</Text>
              </View>
            )}

            <View style={styles.beneficios}>
              {BENEFICIOS.map(({ icon: Icon, texto }) => (
                <View key={texto} style={styles.beneficio}>
                  <Icon size={16} color={colors.primary} />
                  <Text style={styles.beneficioTxt}>{texto}</Text>
                </View>
              ))}
            </View>
          </FadeInView>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, paddingVertical: 40 },
  painel: { width: '100%', maxWidth: 420 },
  marca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 28 },
  logo: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  marcaNome: { color: colors.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 24 },
  titulo: { color: colors.text, fontSize: 20, fontWeight: '700', marginBottom: 6 },
  texto: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  destaque: { color: colors.text, fontWeight: '600' },
  dica: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 12 },
  label: { color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 20, marginBottom: 8 },
  input: { backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, color: colors.text, fontSize: 15 },
  btnPrimario: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 14, marginTop: 14 },
  btnPrimarioTxt: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
  btnSecundario: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingVertical: 13, marginTop: 16 },
  btnSecundarioTxt: { color: colors.text, fontSize: 14, fontWeight: '600' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, marginTop: 4 },
  linkTxt: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginBottom: 4 },
  linha: { flex: 1, height: 1, backgroundColor: colors.border },
  divisorTxt: { color: colors.textMuted, fontSize: 12 },
  iconeEnviado: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.concluidaBg, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  beneficios: { marginTop: 24, gap: 12, paddingHorizontal: 4 },
  beneficio: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  beneficioTxt: { color: colors.textMuted, fontSize: 13, flex: 1 },
});
