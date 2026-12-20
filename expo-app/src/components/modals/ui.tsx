import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  TextInputProps,
  ScrollView,
  Platform,
} from 'react-native';
import { X, AlertTriangle, Info, CheckCircle2, XCircle } from 'lucide-react-native';
import { AppModal } from '../animations';
import { colors } from '../../theme/colors';
import { useLayout } from '../../theme/layout';

// Tons do acento violeta usados em seleções e destaques (derivados de colors.primary)
export const primaryBg = 'rgba(139, 123, 255, 0.14)';
export const primaryBorder = 'rgba(139, 123, 255, 0.45)';

/* ------------------------------------------------------------------ */
/* Casca do modal: folha na base (celular) ou cartão central (desktop) */
/* ------------------------------------------------------------------ */

interface ShellProps {
  visible: boolean;
  onClose: () => void;
  titulo: string;
  subtitulo?: string;
  icone: React.ReactNode;
  children: React.ReactNode;
  rodape?: React.ReactNode;
}

export function ModalShell({ visible, onClose, titulo, subtitulo, icone, children, rodape }: ShellProps) {
  const { isDesktop } = useLayout();
  return (
    <AppModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[s.overlay, isDesktop && s.overlayDesktop]}>
        <View style={[s.card, isDesktop ? s.cardDesktop : s.cardMobile]}>
          {!isDesktop && <View style={s.grabber} />}

          <View style={s.header}>
            <View style={s.iconTile}>{icone}</View>
            <View style={s.headerTexts}>
              <Text style={s.title} numberOfLines={1}>{titulo}</Text>
              {subtitulo ? <Text style={s.subtitle} numberOfLines={1}>{subtitulo}</Text> : null}
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={s.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
            >
              <X size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={s.scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.body}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {rodape ? <View style={s.footer}>{rodape}</View> : null}
        </View>
      </View>
    </AppModal>
  );
}

/* ----------------------------- Seção ------------------------------ */

export function Secao({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={s.secao}>
      <View style={s.secaoTopo}>
        <Text style={s.secaoTitulo}>{titulo}</Text>
        {acao}
      </View>
      {children}
    </View>
  );
}

/* ----------------------------- Campo ------------------------------ */

interface CampoProps extends TextInputProps {
  rotulo: string;
  ajuda?: string;
  sufixo?: string;
}

export function Campo({ rotulo, ajuda, sufixo, style, ...rest }: CampoProps) {
  const [foco, setFoco] = useState(false);
  return (
    <View style={s.campo}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <View style={[s.inputBox, foco && s.inputBoxFoco]}>
        <TextInput
          {...rest}
          onFocus={(e) => {
            setFoco(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFoco(false);
            rest.onBlur?.(e);
          }}
          placeholderTextColor={colors.textMuted}
          style={[s.input, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null, style]}
        />
        {sufixo ? <Text style={s.sufixo}>{sufixo}</Text> : null}
      </View>
      {ajuda ? <Text style={s.ajuda}>{ajuda}</Text> : null}
    </View>
  );
}

/* ------------------------- Controle segmentado -------------------- */

export function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.segmentado}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <TouchableOpacity
            key={o.valor}
            style={[s.segmento, ativo && s.segmentoAtivo]}
            onPress={() => onChange(o.valor)}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
          >
            <Text style={[s.segmentoTxt, ativo && s.segmentoTxtAtivo]} numberOfLines={1}>{o.rotulo}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/* ------------------------------ Aviso ----------------------------- */

type TipoAviso = 'info' | 'alerta' | 'erro' | 'ok';

const AVISO: Record<TipoAviso, { cor: string; bg: string; borda: string }> = {
  info: { cor: colors.textMuted, bg: colors.surfaceLight, borda: colors.border },
  alerta: { cor: colors.cursando, bg: colors.cursandoBg, borda: colors.cursandoBorder },
  erro: { cor: colors.error, bg: 'rgba(248, 113, 113, 0.10)', borda: 'rgba(248, 113, 113, 0.40)' },
  ok: { cor: colors.concluida, bg: colors.concluidaBg, borda: colors.concluidaBorder },
};

export function Aviso({ tipo = 'info', children, style }: { tipo?: TipoAviso; children: React.ReactNode; style?: object }) {
  const c = AVISO[tipo];
  const Icone = tipo === 'alerta' ? AlertTriangle : tipo === 'erro' ? XCircle : tipo === 'ok' ? CheckCircle2 : Info;
  return (
    <View style={[s.aviso, { backgroundColor: c.bg, borderColor: c.borda }, style]}>
      <Icone size={16} color={c.cor} style={{ marginTop: 1 }} />
      <Text style={[s.avisoTxt, { color: tipo === 'info' ? colors.textMuted : c.cor }]}>{children}</Text>
    </View>
  );
}

/* ------------------------------ Botões ---------------------------- */

export function BotaoPrimario({
  rotulo,
  onPress,
  icone,
  style,
}: {
  rotulo: string;
  onPress: () => void;
  icone?: React.ReactNode;
  style?: object;
}) {
  return (
    <TouchableOpacity style={[s.btnPrimario, style]} onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo}>
      {icone}
      <Text style={s.btnPrimarioTxt}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

export function BotaoSecundario({ rotulo, onPress, style }: { rotulo: string; onPress: () => void; style?: object }) {
  return (
    <TouchableOpacity style={[s.btnSecundario, style]} onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo}>
      <Text style={s.btnSecundarioTxt}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

export function BotaoTonal({
  rotulo,
  onPress,
  icone,
}: {
  rotulo: string;
  onPress: () => void;
  icone?: React.ReactNode;
}) {
  return (
    <TouchableOpacity style={s.btnTonal} onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo}>
      {icone}
      <Text style={s.btnTonalTxt}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.68)', justifyContent: 'flex-end' },
  overlayDesktop: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    backgroundColor: colors.surface,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardMobile: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomWidth: 0,
    maxHeight: '92%',
  },
  cardDesktop: { maxWidth: 540, borderRadius: 20, maxHeight: '88%' },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: primaryBg,
    borderWidth: 1,
    borderColor: primaryBorder,
  },
  headerTexts: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  // flexShrink: o corpo rola dentro do cartão e o rodapé fica sempre visível
  scroll: { flexShrink: 1, flexGrow: 0 },
  body: { padding: 20, paddingBottom: 24, gap: 22 },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },

  secao: { gap: 10 },
  secaoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 30 },
  secaoTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  campo: { flex: 1 },
  rotulo: { fontSize: 13, color: colors.text, fontWeight: '500', marginBottom: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  inputBoxFoco: { borderColor: colors.primary },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 11 },
  sufixo: { color: colors.textMuted, fontSize: 13, marginLeft: 8 },
  ajuda: { fontSize: 12, color: colors.textMuted, marginTop: 6, lineHeight: 17 },

  segmentado: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 3,
    gap: 3,
  },
  segmento: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentoAtivo: { backgroundColor: primaryBg, borderColor: primaryBorder },
  segmentoTxt: { fontSize: 13, fontWeight: '500', color: colors.textMuted },
  segmentoTxtAtivo: { color: colors.text, fontWeight: '700' },

  aviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  avisoTxt: { flex: 1, fontSize: 12.5, lineHeight: 18 },

  btnPrimario: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 11,
  },
  btnPrimarioTxt: { color: colors.onAccent, fontWeight: '700', fontSize: 15 },
  btnSecundario: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 11,
  },
  btnSecundarioTxt: { color: colors.text, fontWeight: '600', fontSize: 15 },
  btnTonal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8,
    backgroundColor: primaryBg,
    borderWidth: 1,
    borderColor: primaryBorder,
  },
  btnTonalTxt: { color: colors.primary, fontWeight: '700', fontSize: 13 },
});
