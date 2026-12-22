import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, RotateCcw, X, GraduationCap } from 'lucide-react-native';
import { useDisciplinas } from '../contexts/DisciplinasContext';
import { colors } from '../theme/colors';
import { useLayout } from '../theme/layout';
import {
  Plano, RITMO_MAX, RITMO_MIN, RITMO_PADRAO, ofertaDoCurso, periodoDoIndice, pendentes, ritmoSugerido, visaoDoSemestre,
  proximoPeriodo, resultadoDoPlano, semestreMinimo,
} from '../utils/projecaoFormatura';

const COLUNAS = 6;

export function SimuladorFormatura() {
  const { disciplinas: disciplinasReais, nomeCurso } = useDisciplinas();
  const oferta = useMemo(() => ofertaDoCurso(nomeCurso, disciplinasReais), [nomeCurso, disciplinasReais]);
  const visao = useMemo(() => visaoDoSemestre(disciplinasReais), [disciplinasReais]);
  const disciplinas = visao.disciplinas;
  const { isWide } = useLayout();
  const [plano, setPlano] = useState<Plano>({});
  const [ritmo, setRitmo] = useState(() => ritmoSugerido(disciplinasReais));

  const periodoAtual = visao.periodoAtual;
  const emCurso = useMemo(() => disciplinas.some((d) => d.status === 'cursando'), [disciplinas]);
  const porId = useMemo(() => new Map(disciplinas.map((d) => [d.id, d])), [disciplinas]);
  const pend = useMemo(() => pendentes(disciplinas), [disciplinas]);

  // Rótulo de cada coluna: se há disciplinas em curso, a coluna 1 é o semestre seguinte ao atual.
  const periodos = useMemo(() => {
    const lista: string[] = [];
    let p = emCurso ? periodoAtual : periodoAtual;
    for (let i = 1; i <= COLUNAS; i++) {
      if (emCurso || i > 1) p = proximoPeriodo(p);
      lista.push(p);
    }
    return lista;
  }, [emCurso, periodoAtual]);

  const res = useMemo(() => resultadoDoPlano(disciplinas, plano, ritmo, periodoAtual, oferta), [disciplinas, plano, ritmo, periodoAtual, oferta]);
  const livres = pend.filter((d) => plano[d.id] === undefined).sort((a, b) => a.semestre - b.semestre || a.nome.localeCompare(b.nome));

  const colocar = (id: string, idx: number) => setPlano((p) => ({ ...p, [id]: idx }));
  const ofertaEmTodos = (d: (typeof pend)[number]) => oferta(d, '2000.1') && oferta(d, '2000.2');
  const nome = (id: string) => porId.get(id)?.nome ?? id;
  // Pré-requisitos não bloqueiam a escolha, mas avisamos quando o plano não os respeita
  const conflitoDe = (d: { id: string; preRequisitos: string[] }, idx: number): string[] =>
    (d.preRequisitos ?? []).filter((p) => {
      const pre = porId.get(p);
      if (!pre || pre.status === 'concluida' || pre.status === 'cursando') return false;
      return plano[p] === undefined || plano[p] >= idx;
    });
  const foraDeOferta = (d: (typeof pend)[number], idx: number) => !oferta(d, periodoDoIndice(periodoAtual, emCurso, idx));
  const temAviso = (d: (typeof pend)[number], idx: number) => conflitoDe(d, idx).length > 0 || foraDeOferta(d, idx);
  const totalConflitos = pend.filter((d) => plano[d.id] !== undefined && temAviso(d, plano[d.id])).length;
  const porPeriodo = useMemo(() => {
    const m = new Map<number, typeof livres>();
    for (const d of livres) m.set(d.semestre, [...(m.get(d.semestre) ?? []), d]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [livres]);

  if (pend.length === 0) {
    return (
      <View style={st.card}>
        <Text style={st.titulo}>Simulador de formatura</Text>
        <Text style={st.sub}>Não há disciplinas pendentes: todas as obrigatórias já foram concluídas ou estão em curso.</Text>
      </View>
    );
  }

  const concluido = res.periodoFormatura;
  const previsao = concluido ?? res.periodoEstimado;

  return (
    <View style={{ gap: 16 }}>
      <View style={st.card}>
        <Text style={st.titulo}>Como funciona</Text>
        <Text style={st.nota}>
          Na lista abaixo, toque no semestre em que pretende cursar cada disciplina. A previsão de formatura se atualiza a cada escolha; as que ficarem sem semestre são estimadas pelo número de disciplinas por semestre. O plano avisa quando falta um pré-requisito antes ou quando a disciplina não é ofertada naquele semestre.
        </Text>
      </View>

      <View style={[st.card, st.resultado]}>
        <View style={{ flex: 1, minWidth: 220 }}>
          <Text style={st.sub}>{concluido ? 'Formatura com este plano' : 'Formatura estimada'}</Text>
          <View style={st.bigRow}>
            <GraduationCap size={30} color={colors.primary} />
            <Text style={st.big} testID="formatura-sim">{previsao ?? '—'}</Text>
          </View>
          <Text style={st.nota}>
            {Object.keys(plano).length === 0
              ? 'Escolha em que semestre cursar cada disciplina na lista abaixo.'
              : concluido
                ? `Plano completo em ${res.semestres} ${res.semestres === 1 ? 'semestre' : 'semestres'} após o atual.`
                : `Faltam ${res.naoAlocadas} sem semestre; estimando as restantes a ${ritmo} por semestre.`}
          </Text>
          {totalConflitos > 0 && (
            <Text style={st.avisoConflito}>⚠ {totalConflitos} {totalConflitos === 1 ? 'disciplina precisa' : 'disciplinas precisam'} de ajuste: pré-requisito depois dela ou semestre em que não é ofertada.</Text>
          )}
        </View>
        <View style={st.ritmoBox}>
          <Text style={st.sub}>Disciplinas por semestre (estimativa)</Text>
          <View style={st.stepper}>
            <TouchableOpacity style={st.stepBtn} onPress={() => setRitmo((r) => Math.max(RITMO_MIN, r - 1))} accessibilityLabel="Diminuir ritmo"><Text style={st.stepTxt}>−</Text></TouchableOpacity>
            <Text style={st.stepVal}>{ritmo}</Text>
            <TouchableOpacity style={st.stepBtn} onPress={() => setRitmo((r) => Math.min(RITMO_MAX, r + 1))} accessibilityLabel="Aumentar ritmo"><Text style={st.stepTxt}>+</Text></TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TouchableOpacity style={st.acao} onPress={() => setPlano({})}>
              <RotateCcw size={14} color={colors.textMuted} /><Text style={st.acaoTxt}>Limpar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {periodos.map((per, i) => {
          const idx = i + 1;
          const doSem = pend.filter((d) => plano[d.id] === idx);
          const ultimo = concluido === per;
          return (
            <View key={per} style={[st.coluna, ultimo && { borderColor: colors.concluida }]}>
              <View style={st.colHead}>
                <Text style={st.colTitulo}>{per}</Text>
                <Text style={st.colQtd}>{doSem.length} {doSem.length === 1 ? 'disc.' : 'disc.'}</Text>
              </View>
              {ultimo && <Text style={st.colFormou}>🎓 Formatura</Text>}
              {doSem.length === 0 && <Text style={st.vazio}>Vazio</Text>}
              {doSem.map((d) => (
                <View key={d.id} style={[st.chip, temAviso(d, idx) && { borderLeftColor: colors.cursando }]}>
                  <Text style={st.chipTxt} numberOfLines={2}>{d.nome}</Text>
                  {temAviso(d, idx) && <AlertTriangle size={13} color={colors.cursando} />}
                  <TouchableOpacity onPress={() => setPlano((p) => { const n = { ...p }; delete n[d.id]; return n; })} accessibilityLabel={`Remover ${d.nome}`}>
                    <X size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>

      <View style={st.card}>
        <Text style={st.titulo}>Disciplinas sem semestre ({livres.length})</Text>
        <Text style={st.sub}>Disciplinas agrupadas pelo período da grade.</Text>
        <View style={{ gap: 6, marginTop: 8 }}>
          {porPeriodo.map(([per, lista]) => (
            <View key={per}>
              <Text style={st.periodoTitulo}>{per}º período</Text>
              {lista.map((d) => {
                const faltam = (d.preRequisitos ?? []).filter((p) => { const x = porId.get(p); return x && x.status !== 'concluida' && x.status !== 'cursando' && plano[p] === undefined; });
                return (
                  <View key={d.id} style={[st.linhaDisc, isWide && { flexDirection: 'row', alignItems: 'center' }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.discNome}>{d.nome}</Text>
                      {!ofertaEmTodos(d) && <Text style={st.discOferta}>Ofertada só no {oferta(d, periodos.find((x) => x.endsWith('.1')) ?? '') ? '1º' : '2º'} semestre de cada ano</Text>}
                      {faltam.length > 0 && <Text style={st.discAviso}>Pré-requisito pendente: {faltam.map(nome).join(', ')}</Text>}
                    </View>
                    <View style={st.botoes}>
                      {periodos.map((per2, i) => (
                        <TouchableOpacity key={per2} onPress={() => colocar(d.id, i + 1)} style={[st.per, !oferta(d, per2) && { opacity: 0.4 }]} accessibilityLabel={`${d.nome} em ${per2}`}>
                          <Text style={st.perTxt}>{per2}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
          {livres.length === 0 && <Text style={st.sub}>Todas as disciplinas pendentes têm semestre definido. 🎉</Text>}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 18 },
  resultado: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between' },
  titulo: { color: colors.text, fontWeight: '700', fontSize: 15 },
  sub: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  bigRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  big: { color: colors.text, fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  nota: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  ritmoBox: { minWidth: 220 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  stepBtn: { width: 34, height: 34, borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { color: colors.text, fontSize: 18, fontWeight: '600' },
  stepVal: { color: colors.text, fontSize: 20, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  acao: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLight },
  acaoTxt: { color: colors.text, fontSize: 13, fontWeight: '600' },
  coluna: { width: 190, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, gap: 8, minHeight: 120 },
  colHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  colTitulo: { color: colors.text, fontWeight: '700', fontSize: 14 },
  colQtd: { color: colors.textMuted, fontSize: 12 },
  colFormou: { color: colors.concluida, fontSize: 12, fontWeight: '700' },
  vazio: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceLight, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8, borderLeftWidth: 3, borderLeftColor: colors.primary },
  chipTxt: { flex: 1, color: colors.text, fontSize: 12.5 },
  periodoTitulo: { color: colors.textMuted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 14, marginBottom: 2 },
  avisoConflito: { color: colors.cursando, fontSize: 12.5, marginTop: 8 },
  linhaDisc: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  discNome: { color: colors.text, fontSize: 14, fontWeight: '600' },
  discOferta: { color: colors.textMuted, fontSize: 11.5, marginTop: 2 },
  discAviso: { color: colors.cursando, fontSize: 12, marginTop: 2 },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  per: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLight },
  perTxt: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
