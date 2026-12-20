import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { feedback } from '../feedback';
import { getMediaAprovacao, parsePeriodo, PERIODO_INICIO_MEDIA_ATUAL, MEDIA_ANTIGA, MEDIA_ATUAL } from '../../utils/regrasAprovacao';
import { Plus, Trash2, GraduationCap } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useDisciplinas } from '../../contexts/DisciplinasContext';
import { Disciplina, Reprovacao } from '../../types';
import {
  ModalShell,
  Secao,
  Campo,
  Segmentado,
  Aviso,
  BotaoPrimario,
  BotaoSecundario,
  BotaoTonal,
  primaryBg,
  primaryBorder,
} from './ui';

interface Props {
  visible: boolean;
  disciplina: Disciplina;
  onClose: () => void;
}

const SEMESTRES = [
  { valor: '1' as const, rotulo: '1º semestre' },
  { valor: '2' as const, rotulo: '2º semestre' },
];

const MOTIVOS = [
  { valor: 'nota' as const, rotulo: 'Nota' },
  { valor: 'falta' as const, rotulo: 'Falta' },
  { valor: 'ambos' as const, rotulo: 'Nota e falta' },
];

export function AproveitamentoModal({ visible, disciplina, onClose }: Props) {
  const { updateDisciplinaData } = useDisciplinas();

  const [notaFinal, setNotaFinal] = useState('');
  // Semestre em que a nota final foi obtida: define se vale a média antiga (70) ou a atual (60)
  const [aprovAno, setAprovAno] = useState('');
  const [aprovSemestre, setAprovSemestre] = useState<'1' | '2'>('1');
  const [reprovacoes, setReprovacoes] = useState<Reprovacao[]>([]);

  // Formulário de nova reprovação
  const [mostrarFormReprovacao, setMostrarFormReprovacao] = useState(false);
  const [motivoReprovacao, setMotivoReprovacao] = useState<'nota' | 'falta' | 'ambos'>('nota');
  const [notaReprovacao, setNotaReprovacao] = useState('');
  const [periodoAno, setPeriodoAno] = useState('');
  const [periodoSemestre, setPeriodoSemestre] = useState<'1' | '2'>('1');

  useEffect(() => {
    if (visible) {
      setNotaFinal(disciplina.notaFinal !== undefined ? disciplina.notaFinal.toString() : '');
      const p = parsePeriodo(disciplina.periodoAprovacao);
      setAprovAno(p ? String(p.ano) : '');
      setAprovSemestre(p ? (String(p.semestre) as '1' | '2') : '1');
      setReprovacoes(disciplina.reprovacoes || []);
      setMostrarFormReprovacao(false);
      resetReprovacaoForm();
    }
  }, [visible, disciplina]);

  const resetReprovacaoForm = () => {
    setMotivoReprovacao('nota');
    setNotaReprovacao('');
    setPeriodoAno('');
    setPeriodoSemestre('1');
  };

  const showAlert = (title: string, message: string) => {
    const type = title === 'Sucesso' ? 'success' : title === 'Aviso' ? 'warning' : 'error';
    feedback.notify({ type, message });
  };

  // --- Regra de média aplicada à nota final ---
  const anoValido = /^[0-9]{4}$/.test(aprovAno.trim());
  const periodoNotaFinal = anoValido ? `${aprovAno.trim()}.${aprovSemestre}` : undefined;
  const mediaNotaFinal = getMediaAprovacao(periodoNotaFinal);
  const notaFinalNum = parseFloat(notaFinal.replace(',', '.'));
  const notaAbaixoDaMedia = !isNaN(notaFinalNum) && notaFinalNum < mediaNotaFinal;

  // --- Regra de média aplicada à reprovação sendo cadastrada ---
  const anoReprovValido = /^[0-9]{4}$/.test(periodoAno.trim());
  const mediaReprovacao = getMediaAprovacao(anoReprovValido ? `${periodoAno.trim()}.${periodoSemestre}` : undefined);
  const notaReprovNum = parseFloat(notaReprovacao.replace(',', '.'));
  const notaReprovAprovaria = motivoReprovacao === 'nota' && !isNaN(notaReprovNum) && notaReprovNum >= mediaReprovacao;

  const handleSaveGlobal = () => {
    const updates: Partial<Pick<Disciplina, 'notaFinal' | 'periodoAprovacao' | 'reprovacoes'>> = {};

    if (notaFinal.trim() !== '') {
      const parsedNota = parseFloat(notaFinal.replace(',', '.'));
      if (isNaN(parsedNota) || parsedNota < 0 || parsedNota > 100) {
        showAlert('Erro', 'A nota final deve ser de 0 a 100.');
        return;
      }
      updates.notaFinal = parsedNota;
    } else {
      updates.notaFinal = undefined;
    }

    if (aprovAno.trim() !== '' && !anoValido) {
      showAlert('Erro', 'Informe o ano com 4 dígitos (ex: 2026).');
      return;
    }
    updates.periodoAprovacao = periodoNotaFinal;

    updates.reprovacoes = reprovacoes;

    updateDisciplinaData(disciplina.id, updates);
    onClose();
  };

  const handleAddReprovacao = () => {
    // A nota é obrigatória: o CR conta todas as tentativas, inclusive as reprovadas (mesmo por falta)
    const parsedNota = parseFloat(notaReprovacao.replace(',', '.'));
    if (notaReprovacao.trim() === '' || isNaN(parsedNota) || parsedNota < 0 || parsedNota > 100) {
      showAlert('Erro', 'Informe a média final da reprovação (0 a 100) — ela entra no cálculo do CR.');
      return;
    }

    if (!anoReprovValido) {
      showAlert('Erro', 'Informe o ano com 4 dígitos (ex: 2023).');
      return;
    }

    const novaReprovacao: Reprovacao = {
      id: Math.random().toString(36).substring(2, 9),
      motivo: motivoReprovacao,
      nota: parsedNota,
      periodo: `${periodoAno.trim()}.${periodoSemestre}`,
    };

    setReprovacoes([...reprovacoes, novaReprovacao]);
    setMostrarFormReprovacao(false);
    resetReprovacaoForm();
  };

  const handleRemoveReprovacao = (id: string) => {
    setReprovacoes(reprovacoes.filter((r) => r.id !== id));
  };

  const getMotivoLabel = (motivo: string) => {
    if (motivo === 'nota') return 'Nota';
    if (motivo === 'falta') return 'Falta';
    return 'Nota e falta';
  };

  return (
    <ModalShell
      visible={visible}
      onClose={onClose}
      titulo="Desempenho"
      subtitulo={disciplina.nome}
      icone={<GraduationCap size={19} color={colors.primary} />}
      rodape={
        <>
          <BotaoSecundario rotulo="Cancelar" onPress={onClose} />
          <BotaoPrimario rotulo="Salvar desempenho" onPress={handleSaveGlobal} style={{ flex: 1.4 }} />
        </>
      }
    >
      {/* Nota final */}
      <Secao titulo="Nota final">
        <View style={s.cartao}>
          <Campo
            rotulo="Nota final / atual"
            sufixo="de 100"
            value={notaFinal}
            onChangeText={setNotaFinal}
            placeholder="Ex: 85"
            keyboardType="numeric"
            ajuda="A nota final que você tirou (ou está tirando) nesta disciplina."
          />

          <View style={s.separador} />

          <Text style={s.rotulo}>Semestre da nota</Text>
          <View style={s.linhaPeriodo}>
            <View style={{ flex: 1 }}>
              <Campo
                rotulo="Ano"
                value={aprovAno}
                onChangeText={setAprovAno}
                placeholder="Ex: 2026"
                keyboardType="numeric"
                maxLength={4}
              />
            </View>
            <View style={{ flex: 1.5 }}>
              <Text style={s.rotuloSemEspaco}>Semestre</Text>
              <Segmentado opcoes={SEMESTRES} valor={aprovSemestre} onChange={setAprovSemestre} />
            </View>
          </View>
          <Text style={s.dica}>Necessário para o CR por semestre.</Text>

          <Aviso tipo={notaAbaixoDaMedia ? 'alerta' : 'info'} style={{ marginTop: 14 }}>
            {notaAbaixoDaMedia
              ? `Abaixo da média de aprovação (${mediaNotaFinal})${periodoNotaFinal ? ` em ${periodoNotaFinal}` : ''}. Com essa nota a disciplina não seria aprovada por média.`
              : periodoNotaFinal
                ? `Em ${periodoNotaFinal} a média para aprovação ${mediaNotaFinal === MEDIA_ATUAL ? 'é' : 'era'} ${mediaNotaFinal}.`
                : `Média para aprovação: ${MEDIA_ATUAL} desde ${PERIODO_INICIO_MEDIA_ATUAL} (antes era ${MEDIA_ANTIGA}). Informe o semestre para notas antigas.`}
          </Aviso>
        </View>
      </Secao>

      {/* Reprovações */}
      <Secao
        titulo={`Histórico de reprovações${reprovacoes.length ? ` · ${reprovacoes.length}` : ''}`}
        acao={
          !mostrarFormReprovacao ? (
            <BotaoTonal
              rotulo="Adicionar"
              onPress={() => setMostrarFormReprovacao(true)}
              icone={<Plus size={14} color={colors.primary} />}
            />
          ) : undefined
        }
      >
        {reprovacoes.length === 0 && !mostrarFormReprovacao && (
          <View style={s.vazio}>
            <Text style={s.vazioTxt}>Você não registrou reprovações para esta disciplina.</Text>
          </View>
        )}

        {reprovacoes.length > 0 && (
          <View style={s.lista}>
            {reprovacoes.map((rep, i) => (
              <View key={rep.id} style={[s.linha, i > 0 && s.linhaDivisor]}>
                <View style={s.periodoChip}>
                  <Text style={s.periodoChipTxt}>{rep.periodo}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.repMotivo}>{`Reprovado por ${getMotivoLabel(rep.motivo).toLowerCase()}`}</Text>
                  {rep.nota === undefined && (
                    <Text style={s.repSemNota}>Sem nota — não entra no CR. Remova e cadastre de novo.</Text>
                  )}
                </View>
                {rep.nota !== undefined && <Text style={s.repNota}>{rep.nota}</Text>}
                <TouchableOpacity
                  onPress={() => handleRemoveReprovacao(rep.id)}
                  style={s.remover}
                  accessibilityRole="button"
                  accessibilityLabel="Remover reprovação"
                >
                  <Trash2 size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {mostrarFormReprovacao && (
          <View style={s.cartao}>
            <Text style={s.formTitulo}>Nova reprovação</Text>

            <Text style={s.rotulo}>Motivo</Text>
            <Segmentado opcoes={MOTIVOS} valor={motivoReprovacao} onChange={setMotivoReprovacao} />

            <View style={{ marginTop: 14 }}>
              <Campo
                rotulo={motivoReprovacao === 'falta' ? 'Média final no histórico' : 'Nota tirada'}
                sufixo="de 100"
                value={notaReprovacao}
                onChangeText={setNotaReprovacao}
                placeholder="Ex: 35"
                keyboardType="numeric"
              />
            </View>

            <View style={[s.linhaPeriodo, { marginTop: 14 }]}>
              <View style={{ flex: 1 }}>
                <Campo
                  rotulo="Ano"
                  value={periodoAno}
                  onChangeText={setPeriodoAno}
                  placeholder="Ex: 2023"
                  keyboardType="numeric"
                  maxLength={4}
                />
              </View>
              <View style={{ flex: 1.5 }}>
                <Text style={s.rotuloSemEspaco}>Semestre</Text>
                <Segmentado opcoes={SEMESTRES} valor={periodoSemestre} onChange={setPeriodoSemestre} />
              </View>
            </View>

            {notaReprovAprovaria && (
              <Aviso tipo="alerta" style={{ marginTop: 14 }}>
                {`Nota ${notaReprovNum} atinge a média de aprovação (${mediaReprovacao})${anoReprovValido ? ` vigente em ${periodoAno.trim()}.${periodoSemestre}` : ''}. Confira se foi mesmo reprovação por nota.`}
              </Aviso>
            )}

            <View style={s.acoesForm}>
              <BotaoSecundario rotulo="Cancelar" onPress={() => setMostrarFormReprovacao(false)} />
              <BotaoPrimario rotulo="Adicionar" onPress={handleAddReprovacao} />
            </View>
          </View>
        )}
      </Secao>
    </ModalShell>
  );
}

const s = StyleSheet.create({
  cartao: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  separador: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  rotulo: { fontSize: 13, color: colors.text, fontWeight: '500', marginBottom: 8 },
  rotuloSemEspaco: { fontSize: 13, color: colors.text, fontWeight: '500', marginBottom: 6 },
  dica: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  linhaPeriodo: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  formTitulo: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 14 },
  acoesForm: { flexDirection: 'row', gap: 10, marginTop: 16 },

  vazio: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
  },
  vazioTxt: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  lista: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  linhaDivisor: { borderTopWidth: 1, borderTopColor: colors.border },
  periodoChip: {
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 7,
    backgroundColor: primaryBg,
    borderWidth: 1,
    borderColor: primaryBorder,
  },
  periodoChipTxt: { fontSize: 13, fontWeight: '700', color: colors.primary },
  repMotivo: { fontSize: 14, color: colors.text, fontWeight: '500' },
  repSemNota: { fontSize: 12, color: colors.cursando, marginTop: 2 },
  repNota: { fontSize: 18, fontWeight: '700', color: colors.error },
  remover: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
