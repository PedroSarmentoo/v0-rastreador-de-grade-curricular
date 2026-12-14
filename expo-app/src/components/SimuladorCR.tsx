import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertTriangle, ArrowRight, Calculator, CheckCircle2, RotateCcw } from 'lucide-react-native';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { colors } from '../theme/colors';
import { useLayout } from '../theme/layout';
import { avaliarRiscoCR, NivelRisco, RiscoCR, simularCR } from '../utils/cr';
import { getMediaAprovacao } from '../utils/regrasAprovacao';
import { ScalePressable, webTransition } from './animations';

function getPeriodoAtual(): string {
  const agora = new Date();
  const semestre = agora.getMonth() <= 5 ? 1 : 2;
  return `${agora.getFullYear()}.${semestre}`;
}

function parseNotaValida(raw: string): number | null {
  const limpo = raw.trim().replace(',', '.');
  if (limpo === '') return null;
  const valor = Number(limpo);
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) return null;
  return valor;
}

const RISCO_VISUAL: Record<NivelRisco, { cor: string; fundo: string; borda: string }> = {
  ok: {
    cor: colors.concluida,
    fundo: colors.concluidaBg,
    borda: colors.concluidaBorder,
  },
  atencao: {
    cor: colors.cursando,
    fundo: colors.cursandoBg,
    borda: colors.cursandoBorder,
  },
  risco: {
    cor: colors.error,
    fundo: colors.surfaceLight,
    borda: colors.error,
  },
};

export function SimuladorCR() {
  const { disciplinas } = useDisciplinas();
  const { isDesktop } = useLayout();
  const [entradas, setEntradas] = useState<Record<string, string>>({});

  const periodo = useMemo(() => getPeriodoAtual(), []);
  const mediaAprovacao = useMemo(() => getMediaAprovacao(periodo), [periodo]);

  const risco: RiscoCR = useMemo(() => avaliarRiscoCR(disciplinas), [disciplinas]);
  const riscoEstilo = RISCO_VISUAL[risco.nivel];

  const cursando = useMemo(
    () => disciplinas.filter((d) => d.status === 'cursando'),
    [disciplinas],
  );

  const notasValidas = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const d of cursando) {
      const raw = entradas[d.id];
      if (raw === undefined) continue;
      const nota = parseNotaValida(raw);
      if (nota !== null) {
        mapa[d.id] = nota;
      }
    }
    return mapa;
  }, [cursando, entradas]);

  const temNotaValida = Object.keys(notasValidas).length > 0;
  const temAlgumTexto = cursando.some((d) => (entradas[d.id] ?? '').trim() !== '');

  const sim = useMemo(
    () => simularCR(disciplinas, notasValidas, periodo),
    [disciplinas, notasValidas, periodo],
  );

  const corDelta =
    sim.delta > 0 ? colors.concluida : sim.delta < 0 ? colors.error : colors.textMuted;

  const textoDelta =
    sim.delta > 0 ? `+${sim.delta}` : sim.delta < 0 ? `−${Math.abs(sim.delta)}` : '0';

  const handleAlterarNota = (id: string, texto: string) => {
    setEntradas((prev) => ({ ...prev, [id]: texto }));
  };

  const handleLimpar = () => {
    setEntradas({});
  };

  return (
    <View style={styles.card}>
      {/* Alerta de risco */}
      <View
        style={[
          styles.alertaBox,
          {
            backgroundColor: riscoEstilo.fundo,
            borderColor: riscoEstilo.borda,
          },
        ]}
        accessibilityRole={risco.nivel !== 'ok' ? 'alert' : undefined}
      >
        {risco.nivel === 'ok' ? (
          <CheckCircle2 size={18} color={riscoEstilo.cor} style={styles.alertaIcon} />
        ) : (
          <AlertTriangle size={18} color={riscoEstilo.cor} style={styles.alertaIcon} />
        )}
        <Text style={[styles.alertaText, { color: riscoEstilo.cor }]}>
          {risco.mensagem}
        </Text>
      </View>

      {/* Cabeçalho do simulador */}
      <View style={styles.sectionHeader}>
        <Calculator size={20} color={colors.primary} />
        <Text style={styles.sectionTitle}>Simulador de CR</Text>
      </View>

      {cursando.length === 0 ? (
        <Text style={styles.emptyText}>
          Você não tem disciplinas em andamento. Matricule-se na Grade Curricular para simular.
        </Text>
      ) : (
        <>
          <Text style={styles.description}>
            Digite a nota que você espera em cada disciplina que está cursando e veja o CR projetado.
          </Text>

          <View style={styles.fieldsGrid}>
            {cursando.map((d) => {
              const raw = entradas[d.id] ?? '';
              const invalida = raw.trim() !== '' && parseNotaValida(raw) === null;
              return (
                <View
                  key={d.id}
                  style={[styles.fieldRow, isDesktop ? styles.fieldColDesktop : styles.fieldColMobile]}
                >
                  <Text style={styles.disciplinaNome} numberOfLines={2}>
                    {d.nome}
                  </Text>
                  <TextInput
                    style={[styles.input, invalida && styles.inputError]}
                    value={raw}
                    onChangeText={(texto) => handleAlterarNota(d.id, texto)}
                    keyboardType="numeric"
                    placeholder="0–100"
                    placeholderTextColor={colors.textMuted}
                    maxLength={5}
                    accessibilityLabel={`Nota esperada em ${d.nome}`}
                  />
                </View>
              );
            })}
          </View>

          {temNotaValida && (
            <View style={styles.resultBox}>
              <View style={styles.resultCompareRow}>
                <View style={styles.resultCol}>
                  <Text style={styles.resultLabel}>CR atual</Text>
                  <Text style={styles.resultBigNumber}>
                    {sim.acumuladoAtual ?? '—'}
                  </Text>
                </View>

                <View style={styles.resultArrowCol}>
                  <ArrowRight size={20} color={colors.textMuted} />
                  <Text style={[styles.deltaText, { color: corDelta }]}>
                    {textoDelta}
                  </Text>
                </View>

                <View style={styles.resultCol}>
                  <Text style={styles.resultLabel}>CR projetado</Text>
                  <Text
                    style={[
                      styles.resultBigNumber,
                      {
                        color:
                          sim.acumuladoProjetado === null
                            ? colors.textMuted
                            : sim.acumuladoProjetado >= mediaAprovacao
                              ? colors.concluida
                              : colors.error,
                      },
                    ]}
                  >
                    {sim.acumuladoProjetado ?? '—'}
                  </Text>
                </View>
              </View>

              {sim.crDoPeriodo !== null && (
                <Text style={styles.periodoResumo}>
                  CR do semestre com essas notas:{' '}
                  <Text
                    style={[
                      styles.periodoResumoValor,
                      {
                        color:
                          sim.crDoPeriodo >= mediaAprovacao
                            ? colors.concluida
                            : colors.error,
                      },
                    ]}
                  >
                    {sim.crDoPeriodo}
                  </Text>
                </Text>
              )}
            </View>
          )}

          <View style={styles.actions}>
            <ScalePressable
              style={[
                styles.btnSecondary,
                !temAlgumTexto && styles.btnDisabled,
                webTransition(),
              ]}
              onPress={handleLimpar}
              disabled={!temAlgumTexto}
              accessibilityRole="button"
              accessibilityLabel="Limpar notas simuladas"
            >
              <RotateCcw size={16} color={colors.text} />
              <Text style={styles.btnSecondaryText}>Limpar</Text>
            </ScalePressable>
          </View>
        </>
      )}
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
  },
  alertaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  alertaIcon: {
    flexShrink: 0,
  },
  alertaText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  fieldColMobile: {
    width: '100%',
  },
  fieldColDesktop: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 0,
  },
  disciplinaNome: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    width: 72,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  inputError: {
    borderColor: colors.error,
  },
  resultBox: {
    marginTop: 16,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  resultCompareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 12,
  },
  resultCol: {
    alignItems: 'center',
    flex: 1,
  },
  resultArrowCol: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 4,
  },
  resultBigNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  deltaText: {
    fontSize: 14,
    fontWeight: '800',
  },
  periodoResumo: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  periodoResumoValor: {
    fontWeight: '800',
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnSecondaryText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
});
