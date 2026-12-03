import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { easeOut, USE_NATIVE_DRIVER, prefersReducedMotion } from './animations';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  type?: ToastType;
  title?: string;
  message: string;
  duration?: number;
  action?: { label: string; onPress: () => void };
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface FeedbackApi {
  notify: (opts: ToastOptions) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

interface ToastItem extends ToastOptions {
  id: number;
}

// ---------------------------------------------------------------------------
// API global: permite chamar fora de componentes (ex.: funções utilitárias)
// ---------------------------------------------------------------------------
let api: FeedbackApi | null = null;

export const feedback: FeedbackApi = {
  notify: (opts) => api?.notify(opts),
  confirm: (opts) => (api ? api.confirm(opts) : Promise.resolve(false)),
};

const FeedbackContext = createContext<FeedbackApi>(feedback);
export const useFeedback = () => useContext(FeedbackContext);

const TOAST_STYLE: Record<ToastType, { color: string; Icon: React.ComponentType<{ size?: number; color?: string }> }> = {
  success: { color: colors.concluida, Icon: CheckCircle2 },
  error: { color: colors.error, Icon: XCircle },
  warning: { color: colors.cursando, Icon: AlertTriangle },
  info: { color: colors.disponivel, Icon: Info },
};

// ---------------------------------------------------------------------------
// Toast individual
// ---------------------------------------------------------------------------
function Toast({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  const { color, Icon } = TOAST_STYLE[item.type ?? 'info'];

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: USE_NATIVE_DRIVER }).start(() => onDone(item.id));
  }, []);

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, speed: 16, bounciness: 6, useNativeDriver: USE_NATIVE_DRIVER }).start();
    const t = setTimeout(close, item.duration ?? (item.action ? 5000 : 3500));
    return () => clearTimeout(t);
  }, []);

  return (
    <Animated.View
      accessibilityRole="alert"
      style={[
        styles.toast,
        {
          opacity: anim,
          transform: [
            { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) },
            { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          ],
        },
      ]}
    >
      <View style={[styles.toastAccent, { backgroundColor: color }]} />
      <Icon size={20} color={color} />
      <View style={{ flex: 1 }}>
        {item.title && <Text style={styles.toastTitle}>{item.title}</Text>}
        <Text style={styles.toastMessage}>{item.message}</Text>
      </View>
      {item.action && (
        <TouchableOpacity
          onPress={() => { item.action!.onPress(); close(); }}
          style={[styles.toastAction, { borderColor: color }]}
          activeOpacity={0.7}
        >
          <Text style={[styles.toastActionText, { color }]}>{item.action.label}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={close} hitSlop={10} accessibilityLabel="Fechar aviso">
        <X size={16} color={colors.textMuted} />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Diálogo de confirmação
// ---------------------------------------------------------------------------
function ConfirmDialog({ opts, onResult }: { opts: ConfirmOptions | null; onResult: (v: boolean) => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<ConfirmOptions | null>(opts);

  useEffect(() => {
    if (opts) {
      setShown(opts);
      anim.setValue(0);
      Animated.timing(anim, { toValue: 1, duration: prefersReducedMotion() ? 0 : 220, easing: easeOut, useNativeDriver: USE_NATIVE_DRIVER }).start();
    } else if (shown) {
      Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: USE_NATIVE_DRIVER }).start(() => setShown(null));
    }
  }, [opts]);

  if (!shown) return null;
  const accent = shown.destructive ? colors.error : colors.disponivel;

  return (
    <Modal transparent visible animationType="none" onRequestClose={() => onResult(false)}>
      <Animated.View style={[styles.backdrop, { opacity: anim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => onResult(false)} />
        <Animated.View
          style={[
            styles.dialog,
            { transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] },
          ]}
        >
          <View style={[styles.dialogIcon, { backgroundColor: shown.destructive ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)' }]}>
            {shown.destructive ? <AlertTriangle size={24} color={accent} /> : <Info size={24} color={accent} />}
          </View>
          <Text style={styles.dialogTitle}>{shown.title}</Text>
          {shown.message && <Text style={styles.dialogMessage}>{shown.message}</Text>}
          <View style={styles.dialogButtons}>
            <TouchableOpacity style={[styles.dialogBtn, styles.dialogBtnCancel]} onPress={() => onResult(false)} activeOpacity={0.7}>
              <Text style={styles.dialogBtnCancelText}>{shown.cancelLabel ?? 'Cancelar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.dialogBtn, { backgroundColor: accent }]}
              onPress={() => onResult(true)}
              activeOpacity={0.8}

            >
              <Text style={styles.dialogBtnConfirmText}>{shown.confirmLabel ?? 'Confirmar'}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmOpts, setConfirmOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const nextId = useRef(1);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const notify = useCallback((opts: ToastOptions) => {
    const id = nextId.current++;
    // Mantém no máximo 3 avisos na tela
    setToasts((prev) => [...prev.slice(-2), { ...opts, id }]);
  }, []);

  const confirm = useCallback((opts: ConfirmOptions) => {
    resolver.current?.(false);
    setConfirmOpts(opts);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  const handleResult = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setConfirmOpts(null);
  };

  const value = useRef<FeedbackApi>({ notify, confirm }).current;
  api = value;

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <View
        style={[styles.toastHost, { top: Math.max(insets.top, 12) + 4 }, isWide && { alignItems: 'flex-end', paddingHorizontal: 20 }, Platform.OS === 'web' && ({ position: 'fixed' } as any)]}
      >
        {toasts.map((t) => (
          <Toast key={t.id} item={t} onDone={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))} />
        ))}
      </View>
      <ConfirmDialog opts={confirmOpts} onResult={handleResult} />
    </FeedbackContext.Provider>
  );
}

const styles = StyleSheet.create({
  toastHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    zIndex: 10000,
    pointerEvents: 'box-none',
  },
  toast: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 18,
    paddingRight: 14,
    borderRadius: 14,
    backgroundColor: '#20203a',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  toastAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  toastTitle: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 2 },
  toastMessage: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  toastAction: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  toastActionText: { fontSize: 13, fontWeight: '700' },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 15, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: 'center',
  },
  dialogIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  dialogTitle: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  dialogMessage: { color: colors.textMuted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  dialogButtons: { flexDirection: 'row', gap: 12, marginTop: 24, alignSelf: 'stretch' },
  dialogBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  dialogBtnCancel: { backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border },
  dialogBtnCancelText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  dialogBtnConfirmText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
