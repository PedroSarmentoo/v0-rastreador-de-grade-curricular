import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
} from 'react-native';
import { X, Plus, Trash2, GraduationCap, AlertTriangle, Info } from 'lucide-react-native';
import { AppModal } from '../animations';
import { colors } from '../../theme/colors';
import { useLayout } from '../../theme/layout';
import { useDisciplinas } from '../../contexts/DisciplinasContext';
import { AvaliacaoTipo, Disciplina } from '../../types';
import {
  getMediaAprovacao,
  notaNecessariaNaFinal,
  descricaoRegra,
} from '../../utils/regrasAprovacao';

interface Props {
  visible: boolean;
  disciplina: Disciplina;
  onClose: () => void;
}

const TIPOS_AVALIACAO: AvaliacaoTipo[] = [
  'Prova 1',
  'Prova 2',
  'Prova 3',
  'Extra Curricular',
  'Atividade em Sala',
  'Substitutiva',
  'Trabalho',
  'Outro',
];

function getPeriodoAtual(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const semestre = agora.getMonth() <= 5 ? 1 : 2;
  return `${ano}.${semestre}`;
}

function formatarNumero(valor: number): string {
  return valor.toFixed(1).replace('.', ',');
}

export function NotasParciaisModal({ visible, disciplina, onClose }: Props) {
  const { isDesktop } = useLayout();
  const { avaliacoes, addAvaliacao, removeAvaliacao, obterNotaMedia } = useDisciplinas();

  const [tipo, setTipo] = useState<AvaliacaoTipo>('Prova 1');
  const [nota, setNota] = useState('');
  const [peso, setPeso] = useState('1');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setTipo('Prova 1');
      setNota('');
      setPeso('1');
      setErro(null);
    }
  }, [visible, disciplina.id]);

  const periodo = useMemo(() => getPeriodoAtual(), []);
  const listaAvaliacoes = avaliacoes[disciplina.id] ?? [];
  const mediaStr = obterNotaMedia(disciplina.id);
  const mediaParcial = mediaStr !== null ? parseFloat(mediaStr) : null;
  const mediaValida =
    mediaStr !== null && mediaParcial !== null && !Number.isNaN(mediaParcial)
      ? { texto: mediaStr.replace('.', ','), valor: mediaParcial }
      : null;
  const mediaMinima = getMediaAprovacao(periodo);
  const necessaria =
    mediaValida !== null ? notaNecessariaNaFinal(mediaValida.valor, periodo) : undefined;

  const handleAdicionar = () => {
    const notaLimpa = nota.trim().replace(',', '.');
    const pesoLimpo = peso.trim().replace(',', '.');
    const notaNum = parseFloat(notaLimpa);
    const pesoNum = parseFloat(pesoLimpo);

    if (notaLimpa === '' || Number.isNaN(notaNum) || notaNum < 0 || notaNum > 100) {
      setErro('Informe uma nota válida entre 0 e 100.');
      return;
    }

    if (pesoLimpo === '' || Number.isNaN(pesoNum) || pesoNum <= 0) {
      setErro('Informe um peso válido maior que 0.');
      return;
    }

    addAvaliacao(disciplina.id, {
      tipo,
      nota: notaNum,
      peso: pesoNum,
    });

    setTipo('Prova 1');
    setNota('');
    setPeso('1');
    setErro(null);
  };

  return (
    <AppModal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, isDesktop && styles.overlayDesktop]}>
        <View
          style={[
            styles.modalContent,
            isDesktop ? styles.modalContentDesktop : styles.modalContentMobile,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <GraduationCap size={24} color={colors.primary} style={styles.headerIcon} />
              <Text style={styles.title} numberOfLines={1}>
                Notas parciais
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
            >
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.disciplinaName}>{disciplina.nome}</Text>

            <View style={styles.regraBox}>
              <Info size={16} color={colors.textMuted} />
              <Text style={styles.regraTexto}>{descricaoRegra(periodo)}</Text>
            </View>

            {mediaValida !== null && (
              <View style={styles.resultadoCard}>
                <Text style={styles.resultadoLabel}>Média parcial</Text>
                <Text style={styles.resultadoValor}>{mediaValida.texto}</Text>

                {necessaria === null ? (
                  <View style={[styles.faixaStatus, styles.faixaAprovado]}>
                    <Text style={[styles.faixaTexto, styles.faixaTextoAprovado]}>
                      {`Você já está aprovado por média (mínimo ${mediaMinima})`}
                    </Text>
                  </View>
                ) : necessaria !== undefined && necessaria > 100 ? (
                  <View style={[styles.faixaStatus, styles.faixaImpossivel]}>
                    <AlertTriangle size={16} color={colors.error} />
                    <Text style={[styles.faixaTexto, styles.faixaTextoImpossivel]}>
                      {`Não é mais possível aprovar por média (precisaria de ${formatarNumero(necessaria)} na final).`}
                    </Text>
                  </View>
                ) : necessaria !== undefined ? (
                  <View style={[styles.faixaStatus, styles.faixaFinal]}>
                    <AlertTriangle size={16} color={colors.cursando} />
                    <Text style={[styles.faixaTexto, styles.faixaTextoFinal]}>
                      {`Para ser aprovado na prova final você precisa tirar ${formatarNumero(necessaria)}`}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Avaliações lançadas</Text>

              {listaAvaliacoes.length === 0 ? (
                <Text style={styles.emptyText}>
                  Nenhuma avaliação lançada ainda para esta disciplina.
                </Text>
              ) : (
                listaAvaliacoes.map((av) => (
                  <View key={av.id} style={styles.avaliacaoCard}>
                    <View style={styles.avaliacaoInfo}>
                      <Text style={styles.avaliacaoTipo}>{av.tipo}</Text>
                      <Text style={styles.avaliacaoDetalhes}>
                        {`Nota: ${av.nota !== undefined ? formatarNumero(av.nota) : '—'} • Peso: ${av.peso ?? 1}`}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => removeAvaliacao(disciplina.id, av.id)}
                      style={styles.removeBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Remover avaliação"
                    >
                      <Trash2 size={18} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Adicionar avaliação</Text>
              <View style={styles.formBox}>
                <Text style={styles.inputLabel}>Tipo de avaliação</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsContainer}
                >
                  {TIPOS_AVALIACAO.map((item) => {
                    const ativo = tipo === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[styles.chip, ativo && styles.chipAtivo]}
                        onPress={() => setTipo(item)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: ativo }}
                      >
                        <Text style={[styles.chipText, ativo && styles.chipTextAtivo]}>
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.inputsRow}>
                  <View style={styles.inputCol}>
                    <Text style={styles.inputLabel}>Nota (0 a 100)</Text>
                    <TextInput
                      style={styles.input}
                      value={nota}
                      onChangeText={(v) => {
                        setNota(v);
                        if (erro) setErro(null);
                      }}
                      placeholder="Ex: 75,5"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      accessibilityLabel="Nota de 0 a 100"
                    />
                  </View>

                  <View style={styles.inputCol}>
                    <Text style={styles.inputLabel}>Peso</Text>
                    <TextInput
                      style={styles.input}
                      value={peso}
                      onChangeText={(v) => {
                        setPeso(v);
                        if (erro) setErro(null);
                      }}
                      placeholder="1"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      accessibilityLabel="Peso da avaliação"
                    />
                  </View>
                </View>

                {erro !== null && <Text style={styles.errorText}>{erro}</Text>}

                <TouchableOpacity
                  style={styles.addButton}
                  onPress={handleAdicionar}
                  accessibilityRole="button"
                  accessibilityLabel="Adicionar avaliação"
                >
                  <Plus size={18} color={colors.onAccent} />
                  <Text style={styles.addButtonText}>Adicionar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.closeFooterButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
            >
              <Text style={styles.closeFooterButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  overlayDesktop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: colors.surface,
    width: '100%',
  },
  modalContentMobile: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    minHeight: '50%',
  },
  modalContentDesktop: {
    maxWidth: 520,
    borderRadius: 24,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  headerIcon: {
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  closeButton: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: colors.surfaceHover,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 24,
  },
  disciplinaName: {
    fontSize: 18,
    color: colors.textMuted,
    marginBottom: 12,
    fontWeight: '500',
  },
  regraBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 20,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceLight,
  },
  regraTexto: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  resultadoCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 24,
  },
  resultadoLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  resultadoValor: {
    fontSize: 34,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 2,
    marginBottom: 12,
  },
  faixaStatus: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  faixaAprovado: {
    backgroundColor: colors.concluidaBg,
    borderColor: colors.concluidaBorder,
  },
  faixaFinal: {
    backgroundColor: colors.cursandoBg,
    borderColor: colors.cursandoBorder,
  },
  faixaImpossivel: {
    backgroundColor: colors.surfaceLight,
    borderColor: colors.error,
  },
  faixaTexto: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  faixaTextoAprovado: {
    color: colors.concluida,
  },
  faixaTextoFinal: {
    color: colors.cursando,
  },
  faixaTextoImpossivel: {
    color: colors.error,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginVertical: 4,
  },
  avaliacaoCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  avaliacaoInfo: {
    flex: 1,
    marginRight: 12,
  },
  avaliacaoTipo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.text,
  },
  avaliacaoDetalhes: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  removeBtn: {
    padding: 8,
    backgroundColor: colors.surfaceHover,
    borderRadius: 8,
  },
  formBox: {
    backgroundColor: colors.surfaceHover,
    padding: 16,
    borderRadius: 12,
  },
  inputLabel: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 6,
    fontWeight: '500',
  },
  chipsContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 12,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipAtivo: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  chipTextAtivo: {
    color: colors.onAccent,
    fontWeight: 'bold',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    color: colors.text,
    fontSize: 16,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 12,
  },
  addButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  addButtonText: {
    color: colors.onAccent,
    fontWeight: 'bold',
    fontSize: 15,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  closeFooterButton: {
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeFooterButtonText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 15,
  },
});
