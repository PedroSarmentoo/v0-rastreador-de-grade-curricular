import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DatabaseBackup, Download, Upload } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { useFeedback } from './feedback';
import { ScalePressable, webTransition } from './animations';
import { ULTIMO_BACKUP_KEY, descreverBackup, escolherBackup, fazerBackup, restaurarBackup } from '../utils/backup';

const formatarData = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
};

export function BackupCard() {
  const { recarregarDados } = useDisciplinas();
  const { notify, confirm } = useFeedback();
  const [ultimoBackup, setUltimoBackup] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<'backup' | 'restaurar' | null>(null);

  const lerUltimo = useCallback(async () => {
    setUltimoBackup(formatarData(await AsyncStorage.getItem(ULTIMO_BACKUP_KEY)));
  }, []);

  useEffect(() => { lerUltimo(); }, [lerUltimo]);

  const handleBackup = async () => {
    setOcupado('backup');
    try {
      const { anexosIncluidos, anexosPerdidos } = await fazerBackup();
      await lerUltimo();
      notify({
        type: anexosPerdidos ? 'warning' : 'success',
        title: 'Backup gerado',
        message: anexosPerdidos
          ? `${anexosPerdidos} anexo(s) antigo(s) já não estavam disponíveis e ficaram de fora.`
          : `Guarde o arquivo em um lugar seguro${anexosIncluidos ? ` (inclui ${anexosIncluidos} anexo(s))` : ''}.`,
      });
    } catch (e: any) {
      notify({ type: 'error', title: 'Falha ao gerar backup', message: e?.message || 'Tente novamente.' });
    } finally {
      setOcupado(null);
    }
  };

  const handleRestaurar = async () => {
    setOcupado('restaurar');
    try {
      const arquivo = await escolherBackup();
      if (!arquivo) return;
      const ok = await confirm({
        title: 'Restaurar este backup?',
        message: `${descreverBackup(arquivo)}\n\nTodos os dados atuais deste aparelho (progresso, notas e atividades) serão substituídos.`,
        confirmLabel: 'Restaurar',
        destructive: true,
      });
      if (!ok) return;
      await restaurarBackup(arquivo);
      await recarregarDados();
      notify({ type: 'success', title: 'Backup restaurado', message: 'Seus dados foram recuperados.' });
    } catch (e: any) {
      notify({ type: 'error', title: 'Falha ao restaurar', message: e?.message || 'Tente novamente.' });
    } finally {
      setOcupado(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <DatabaseBackup size={20} color={colors.concluida} />
        <Text style={styles.title}>Backup dos seus dados</Text>
      </View>
      <Text style={styles.text}>
        Seu progresso fica salvo só neste aparelho/navegador. Faça um backup para não perder tudo ao limpar o navegador ou trocar de dispositivo.
        Inclui disciplinas de todos os cursos, notas, reprovações e atividades com seus anexos.
      </Text>
      <Text style={[styles.ultimo, !ultimoBackup && { color: colors.cursando }]}>
        {ultimoBackup ? `Último backup: ${ultimoBackup}` : 'Você ainda não fez nenhum backup.'}
      </Text>

      <View style={styles.actions}>
        <ScalePressable style={[styles.btn, styles.btnPrimary, webTransition()]} onPress={handleBackup} disabled={!!ocupado}>
          {ocupado === 'backup' ? <ActivityIndicator size="small" color={colors.onAccent} /> : <Download size={18} color={colors.onAccent} />}
          <Text style={styles.btnPrimaryText}>Fazer backup</Text>
        </ScalePressable>
        <ScalePressable style={[styles.btn, styles.btnSecondary, webTransition()]} onPress={handleRestaurar} disabled={!!ocupado}>
          {ocupado === 'restaurar' ? <ActivityIndicator size="small" color={colors.text} /> : <Upload size={18} color={colors.text} />}
          <Text style={styles.btnSecondaryText}>Restaurar backup</Text>
        </ScalePressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  ultimo: { fontSize: 12, color: colors.textMuted, marginTop: 10, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  btn: {
    flexGrow: 1,
    flexBasis: 160,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnPrimary: { backgroundColor: colors.concluida },
  btnPrimaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  btnSecondary: { backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border },
  btnSecondaryText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});
