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

export function DonutStatus({ fatias, tamanho = 150 }: { fatias: FatiaDonut[]; tamanho?: number }) {
  const total = fatias.reduce((a, f) => a + f.valor, 0) || 1;
  const traco = 16;
  const r = (tamanho - traco) / 2;
  const c = tamanho / 2;
  const circ = 2 * Math.PI * r;
  let acumulado = 0;
  return (
    <View style={s.donutRow}>
      <Svg width={tamanho} height={tamanho}>
        <Circle cx={c} cy={c} r={r} stroke={colors.surfaceLight} strokeWidth={traco} fill="none" />
        {fatias.filter((f) => f.valor > 0).map((f) => {
          const len = (f.valor / total) * circ;
          const el = (
            <Circle
              key={f.rotulo} cx={c} cy={c} r={r} stroke={f.cor} strokeWidth={traco} fill="none"
              strokeDasharray={`${Math.max(0, len - 2)} ${circ - Math.max(0, len - 2)}`}
              strokeDashoffset={-acumulado}
              transform={`rotate(-90 ${c} ${c})`}
            />
          );
          acumulado += len;
          return el;
        })}
      </Svg>
      <View style={{ gap: 8 }}>
        {fatias.map((f) => (
          <View key={f.rotulo} style={s.leg}>
            <View style={[s.legDot, { backgroundColor: f.cor }]} />
            <Text style={s.legVal}>{f.valor}</Text>
            <Text style={s.legTxt}>{f.rotulo}</Text>
          </View>
        ))}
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
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 22, flexWrap: 'wrap' },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legDot: { width: 9, height: 9, borderRadius: 5 },
  legVal: { color: colors.text, fontWeight: '700', fontSize: 14, minWidth: 20 },
  legTxt: { color: colors.textMuted, fontSize: 13 },
});
