import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, ClipboardPaste, Search, Trash2 } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useLayout } from '../theme/layout';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { useFeedback } from './feedback';
import { ScalePressable, webTransition } from './animations';
import {
  ItemImportacao,
  SituacaoHistorico,
  mapearParaGrade,
  parseHistorico,
} from '../utils/importarHistorico';
import { Disciplina } from '../types';

const LABEL_SITUACAO: Record<SituacaoHistorico, string> = {
  aprovado: 'Aprovado',
  reprovado_nota: 'Reprov. nota',
  reprovado_falta: 'Reprov. falta',
  cancelado: 'Cancelada',
  outro: 'Outro',
};

function isImportavel(item: ItemImportacao): boolean {
  return (
    item.id !== null &&
    (item.tentativa.situacao === 'aprovado' ||
      item.tentativa.situacao === 'reprovado_nota' ||
      item.tentativa.situacao === 'reprovado_falta')
  );
}

function corSituacao(item: ItemImportacao): string {
  const { situacao } = item.tentativa;
  if (situacao === 'cancelado' || item.id === null) return colors.textMuted;
  if (situacao === 'aprovado') return colors.concluida;
  if (situacao === 'reprovado_nota' || situacao === 'reprovado_falta') return colors.error;
  return colors.textMuted;
}

function formatarMedia(media: number): string {
  return media.toFixed(1).replace('.', ',');
}

export function ImportarHistoricoCard() {
  const { disciplinas, aplicarHistorico } = useDisciplinas();
  const { notify, confirm } = useFeedback();
  const { isDesktop } = useLayout();

  const [texto, setTexto] = useState('');
  const [itens, setItens] = useState<ItemImportacao[] | null>(null);

  const disciplinasPorId = useMemo(() => {
    const mapa = new Map<string, Disciplina>();
    for (const d of disciplinas) {
      mapa.set(d.id, d);
    }
    return mapa;
  }, [disciplinas]);

  const resumo = useMemo(() => {
    if (!itens) return null;
    let aprovacoes = 0;
    let reprovacoes = 0;
    let semCorrespondencia = 0;
    let canceladas = 0;
    let importaveis = 0;

    for (const item of itens) {
      const { situacao } = item.tentativa;
      if (situacao === 'cancelado') {
        canceladas++;
      } else if (item.id === null) {
        semCorrespondencia++;
      } else if (situacao === 'aprovado') {
        aprovacoes++;
        importaveis++;
      } else if (situacao === 'reprovado_nota' || situacao === 'reprovado_falta') {
        reprovacoes++;
        importaveis++;
      }
    }

    return {
      total: itens.length,
      aprovacoes,
      reprovacoes,
      semCorrespondencia,
      canceladas,
      importaveis,
    };
  }, [itens]);

  const handleAnalisar = () => {
    const tentativas = parseHistorico(texto);
    if (tentativas.length === 0) {
      setItens(null);
      notify({
        type: 'warning',
        title: 'Nada reconhecido',
        message:
          'Cole a tabela do histórico do portal (Ano/Sem, Período, Disciplina, CH, Faltas, Média, Situação).',
      });
      return;
    }

    setItens(mapearParaGrade(tentativas, disciplinas));
  };

  const handleLimpar = () => {
    setTexto('');
    setItens(null);
  };

  const handleImportar = async () => {
    if (!itens || !resumo || resumo.importaveis === 0) return;

    const ok = await confirm({
      title: 'Importar histórico?',
      message:
        'Os dados importados serão somados ao seu progresso; notas já lançadas são mantidas.',
      confirmLabel: 'Importar',
    });
    if (!ok) return;

    const r = aplicarHistorico(itens);
    notify({
      type: 'success',
      title: 'Histórico importado',
      message: `${r.aprovadasNovas} aprovação(ões) e ${r.reprovacoesNovas} reprovação(ões) novas. ${r.ignoradas} item(ns) ignorado(s) ou já existente(s).`,
    });
    setTexto('');
    setItens(null);
  };

  const textoVazio = texto.trim().length === 0;
  const podeLimpar = texto.length > 0 || itens !== null;
  const podeImportar = resumo !== null && resumo.importaveis > 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ClipboardPaste size={20} color={colors.primary} />
        <Text style={styles.title}>Importar histórico do portal</Text>
      </View>
      <Text style={styles.text}>
        Copie a tabela &quot;Histórico de Disciplinas&quot; do portal do aluno e cole abaixo. Você
        confere o que foi reconhecido antes de importar; nada é sobrescrito e notas já lançadas são
        mantidas.
      </Text>

      <TextInput
        multiline
        value={texto}
        onChangeText={setTexto}
        placeholder='Cole aqui a tabela "Histórico de Disciplinas" do portal...'
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Histórico colado do portal"
        textAlignVertical="top"
        style={styles.input}
      />

      {itens && resumo && (
        <View style={styles.previewBox}>
          <View style={styles.chips}>
            <View style={[styles.chip, styles.chipNeutral]}>
              <Text style={styles.chipNeutralText}>{resumo.total} linhas reconhecidas</Text>
            </View>
            <View style={[styles.chip, styles.chipSuccess]}>
              <Text style={styles.chipSuccessText}>{resumo.aprovacoes} aprovações</Text>
            </View>
            <View style={[styles.chip, styles.chipError]}>
              <Text style={styles.chipErrorText}>{resumo.reprovacoes} reprovações</Text>
            </View>
            <View style={[styles.chip, styles.chipWarning]}>
              <Text style={styles.chipWarningText}>
                {resumo.semCorrespondencia} sem correspondência na grade (ignoradas)
              </Text>
            </View>
            <View style={[styles.chip, styles.chipMuted]}>
              <Text style={styles.chipMutedText}>{resumo.canceladas} canceladas (ignoradas)</Text>
            </View>
          </View>

          <ScrollView style={styles.lista} nestedScrollEnabled>
            {itens.map((item, index) => {
              const discGrade = item.id ? disciplinasPorId.get(item.id) : undefined;
              const statusColor = corSituacao(item);
              const ehCancelada = item.tentativa.situacao === 'cancelado';
              const importavel = isImportavel(item);

              return (
                <View
                  key={`${item.tentativa.periodo}-${item.tentativa.nome}-${index}`}
                  style={[styles.linha, index === itens.length - 1 && styles.linhaUltima]}
                >
                  <View style={styles.linhaEsquerda}>
                    <Text style={[styles.periodo, !importavel && styles.textoApagado]}>
                      {item.tentativa.periodo}
                    </Text>
                    <Text
                      style={[styles.nomeHistorico, !importavel && styles.textoApagado]}
                      numberOfLines={1}
                    >
                      {item.tentativa.nome}
                    </Text>
                    <Text style={[styles.media, { color: statusColor }]}>
                      {formatarMedia(item.tentativa.media)}
                    </Text>
                    <Text style={[styles.situacao, { color: statusColor }]}>
                      {LABEL_SITUACAO[item.tentativa.situacao]}
                    </Text>
                    {item.tentativa.ambigua && (
                      <View style={styles.seloAmbigua}>
                        <Text style={styles.seloAmbiguaText}>conferir faltas/nota</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.linhaDireita}>
                    {discGrade ? (
                      <Text style={styles.nomeGrade} numberOfLines={1}>
                        {discGrade.nome}
                      </Text>
                    ) : ehCancelada ? (
                      <Text style={styles.textoApagado} numberOfLines={1}>
                        Sem correspondência
                      </Text>
                    ) : (
                      <Text style={styles.semCorrespondencia} numberOfLines={1}>
                        Sem correspondência
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      <View style={[styles.actions, isDesktop ? styles.actionsRow : styles.actionsColumn]}>
        <ScalePressable
          style={[
            styles.btn,
            isDesktop && styles.btnDesktop,
            styles.btnSecondary,
            textoVazio && styles.btnDisabled,
            webTransition(),
          ]}
          onPress={handleAnalisar}
          disabled={textoVazio}
          accessibilityRole="button"
          accessibilityLabel="Analisar histórico colado"
        >
          <Search size={18} color={colors.text} />
          <Text style={styles.btnSecondaryText}>Analisar</Text>
        </ScalePressable>

        {podeImportar && resumo && (
          <ScalePressable
            style={[styles.btn, isDesktop && styles.btnDesktop, styles.btnPrimary, webTransition()]}
            onPress={handleImportar}
            accessibilityRole="button"
            accessibilityLabel={`Importar ${resumo.importaveis} itens`}
          >
            <Check size={18} color={colors.onAccent} />
            <Text style={styles.btnPrimaryText}>Importar {resumo.importaveis} itens</Text>
          </ScalePressable>
        )}

        <ScalePressable
          style={[
            styles.btn,
            isDesktop && styles.btnDesktop,
            styles.btnSecondary,
            !podeLimpar && styles.btnDisabled,
            webTransition(),
          ]}
          onPress={handleLimpar}
          disabled={!podeLimpar}
          accessibilityRole="button"
          accessibilityLabel="Limpar histórico colado"
        >
          <Trash2 size={18} color={colors.text} />
          <Text style={styles.btnSecondaryText}>Limpar</Text>
        </ScalePressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  input: {
    minHeight: 120,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
  },
  previewBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipNeutral: {
    backgroundColor: 'rgba(139, 123, 255, 0.14)',
    borderColor: 'rgba(139, 123, 255, 0.4)',
  },
  chipNeutralText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  chipSuccess: {
    backgroundColor: colors.concluidaBg,
    borderColor: colors.concluidaBorder,
  },
  chipSuccessText: { fontSize: 12, fontWeight: '600', color: colors.concluida },
  chipError: {
    backgroundColor: colors.surface,
    borderColor: colors.error,
  },
  chipErrorText: { fontSize: 12, fontWeight: '600', color: colors.error },
  chipWarning: {
    backgroundColor: colors.cursandoBg,
    borderColor: colors.cursandoBorder,
  },
  chipWarningText: { fontSize: 12, fontWeight: '600', color: colors.cursando },
  chipMuted: {
    backgroundColor: colors.bloqueadaBg,
    borderColor: colors.bloqueadaBorder,
  },
  chipMutedText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  lista: {
    maxHeight: 320,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  linhaUltima: {
    borderBottomWidth: 0,
  },
  linhaEsquerda: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    minWidth: 0,
  },
  linhaDireita: {
    maxWidth: '42%',
    alignItems: 'flex-end',
  },
  periodo: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  nomeHistorico: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  media: {
    fontSize: 12,
    fontWeight: '700',
  },
  situacao: {
    fontSize: 12,
    fontWeight: '600',
  },
  seloAmbigua: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.cursandoBg,
    borderWidth: 1,
    borderColor: colors.cursandoBorder,
  },
  seloAmbiguaText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.cursando,
  },
  nomeGrade: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'right',
  },
  semCorrespondencia: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.cursando,
    textAlign: 'right',
  },
  textoApagado: {
    fontSize: 12,
    color: colors.textMuted,
  },
  actions: { gap: 12, marginTop: 14 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  actionsColumn: { flexDirection: 'column' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  btnDesktop: {
    flexGrow: 1,
    flexBasis: 160,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  btnSecondary: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnSecondaryText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
});
