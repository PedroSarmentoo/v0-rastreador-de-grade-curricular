import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Line } from 'react-native-svg';
import { colors } from '../theme/colors';

export interface PontoCR { rotulo: string; valor: number }

/** Gráfico de área do CR por semestre; toque/passe o mouse num ponto para ver o valor. */
export function AreaChartCR({ pontos, altura = 170 }: { pontos: PontoCR[]; altura?: number }) {
  const [largura, setLargura] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  if (pontos.length === 0) return null;

  const padX = 18, padTop = 16, padBottom = 6;
  const min = Math.max(0, Math.floor(Math.min(...pontos.map((p) => p.valor)) / 10) * 10 - 10);
  const max = Math.min(100, Math.ceil(Math.max(...pontos.map((p) => p.valor)) / 10) * 10 + 5);
  const w = Math.max(largura, 1);
  const h = altura;
  const x = (i: number) => (pontos.length === 1 ? w / 2 : padX + (i * (w - padX * 2)) / (pontos.length - 1));
  const y = (v: number) => padTop + (1 - (v - min) / Math.max(1, max - min)) * (h - padTop - padBottom);
  const linha = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.valor)}`).join(' ');
  const area = `${linha} L${x(pontos.length - 1)},${h} L${x(0)},${h} Z`;
  const ativo = sel ?? pontos.length - 1;

  return (
    <View onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}>
      <View style={s.tip}>
        <Text style={s.tipLabel}>{pontos[ativo].rotulo}</Text>
        <Text style={s.tipValor}>CR {pontos[ativo].valor.toFixed(1)}</Text>
      </View>
      <View style={{ height: h }}>
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id="gcr" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primary} stopOpacity={0.35} />
              <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0, 1, 2].map((i) => (
            <Line key={i} x1={0} x2={w} y1={padTop + (i * (h - padTop - padBottom)) / 2} y2={padTop + (i * (h - padTop - padBottom)) / 2} stroke={colors.border} strokeWidth={1} strokeDasharray="3 4" />
          ))}
          <Path d={area} fill="url(#gcr)" />
          <Path d={linha} stroke={colors.primary} strokeWidth={2} fill="none" />
          {pontos.map((p, i) => (
            <Circle key={i} cx={x(i)} cy={y(p.valor)} r={i === ativo ? 5 : 3.5} fill={colors.background} stroke={colors.primary} strokeWidth={2} />
          ))}
        </Svg>
        {pontos.map((p, i) => (
          <Pressable
            key={i}
            accessibilityLabel={`${p.rotulo}: CR ${p.valor.toFixed(1)}`}
            onPress={() => setSel(i)}
            // @ts-ignore eventos de mouse existem só no react-native-web
            onHoverIn={() => setSel(i)}
            style={{ position: 'absolute', left: x(i) - 20, top: 0, width: 40, height: h }}
          />
        ))}
      </View>
      <View style={s.eixo}>
        {pontos.map((p, i) => (
          <Text key={i} style={[s.eixoTxt, i === ativo && { color: colors.text }]} numberOfLines={1}>{p.rotulo}</Text>
        ))}
      </View>
    </View>
  );
}

export interface FatiaDonut { rotulo: string; valor: number; cor: string }

export function DonutStatus({ fatias, tamanho = 176 }: { fatias: FatiaDonut[]; tamanho?: number }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const total = fatias.reduce((a, f) => a + f.valor, 0);
  const base = total || 1;
  const traco = 20;
  const folga = 5; // espaço visível entre as fatias
  const r = (tamanho - traco) / 2;
  const c = tamanho / 2;
  const circ = 2 * Math.PI * r;
  const pct = (v: number) => Math.round((v / base) * 100);
  // Centro: a fatia em foco; sem foco, destaca a primeira (concluídas)
  const foco = ativo ?? 0;
  const fFoco = fatias[foco];
  let acumulado = 0;
  const resumo = fatias.map((f) => `${f.valor} ${f.rotulo.toLowerCase()}`).join(', ');

  return (
    <View style={s.donutRow}>
      <View accessible accessibilityRole="image" accessibilityLabel={`Status das disciplinas: ${resumo}`} style={{ width: tamanho, height: tamanho }}>
        <Svg width={tamanho} height={tamanho}>
          <Circle cx={c} cy={c} r={r} stroke={colors.surfaceLight} strokeWidth={traco} fill="none" />
          {fatias.map((f, i) => {
            const len = (f.valor / base) * circ;
            const inicio = acumulado;
            acumulado += len;
            if (f.valor <= 0) return null;
            // com pontas arredondadas, cada ponta avança traco/2: descontamos para manter a folga
            const seg = Math.max(0.01, len - folga - traco);
            const dim = ativo !== null && ativo !== i;
            return (
              <Circle
                key={f.rotulo} cx={c} cy={c} r={r} stroke={f.cor} fill="none"
                strokeWidth={ativo === i ? traco + 4 : traco}
                strokeLinecap="round"
                opacity={dim ? 0.28 : 1}
                strokeDasharray={`${seg} ${circ - seg}`}
                strokeDashoffset={-(inicio + (folga + traco) / 2)}
                transform={`rotate(-90 ${c} ${c})`}
                onPress={() => setAtivo((a) => (a === i ? null : i))}
              />
            );
          })}
        </Svg>
        <View pointerEvents="none" style={s.centro}>
          <Text style={[s.centroPct, { color: fFoco?.cor ?? colors.text }]}>{pct(fFoco?.valor ?? 0)}%</Text>
          <Text style={s.centroRotulo}>{fFoco?.rotulo ?? ''}</Text>
          <Text style={s.centroSub}>{fFoco?.valor ?? 0} de {total}</Text>
        </View>
      </View>

      <View style={s.legenda}>
        {fatias.map((f, i) => {
          const dim = ativo !== null && ativo !== i;
          return (
            <Pressable
              key={f.rotulo}
              onHoverIn={() => setAtivo(i)}
              onHoverOut={() => setAtivo(null)}
              onPress={() => setAtivo((a) => (a === i ? null : i))}
              accessibilityRole="button"
              accessibilityLabel={`${f.rotulo}: ${f.valor} disciplinas, ${pct(f.valor)}%`}
              style={[s.linha, ativo === i && s.linhaAtiva, dim && { opacity: 0.45 }]}
            >
              <View style={s.linhaTopo}>
                <View style={[s.legDot, { backgroundColor: f.cor }]} />
                <Text style={s.legTxt}>{f.rotulo}</Text>
                <Text style={s.legVal}>{f.valor}</Text>
                <Text style={s.legPct}>{pct(f.valor)}%</Text>
              </View>
              <View style={s.trilho}>
                <View style={[s.barra, { width: `${pct(f.valor)}%`, backgroundColor: f.cor }]} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 4 },
  tipLabel: { color: colors.textMuted, fontSize: 12 },
  tipValor: { color: colors.text, fontSize: 15, fontWeight: '700' },
  eixo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  eixoTxt: { color: colors.textMuted, fontSize: 11 },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 32, flexWrap: 'wrap', marginTop: 16 },
  centro: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  centroPct: { fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  centroRotulo: { color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 2 },
  centroSub: { color: colors.textMuted, fontSize: 11.5, marginTop: 2 },
  legenda: { flex: 1, minWidth: 240, gap: 6 },
  linha: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  linhaAtiva: { backgroundColor: colors.surfaceLight, borderColor: colors.border },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legDot: { width: 10, height: 10, borderRadius: 5 },
  legTxt: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '500' },
  legVal: { color: colors.text, fontSize: 15, fontWeight: '700', minWidth: 26, textAlign: 'right' },
  legPct: { color: colors.textMuted, fontSize: 13, minWidth: 40, textAlign: 'right' },
  trilho: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceLight, marginTop: 8, overflow: 'hidden' },
  barra: { height: '100%', borderRadius: 2 },
});
