import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  ModalProps,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  Text,
  TextStyle,
  ViewStyle,
} from 'react-native';

// O driver nativo não existe na web; lá o Animated roda em JS.
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

// Transições CSS (somente web) para mudanças de cor/borda suaves.
// O react-native-web aceita as propriedades transition*.
export const webTransition = (
  properties = 'background-color, border-color, color, opacity',
  duration = 220,
): any =>
  Platform.OS === 'web'
    ? { transitionProperty: properties, transitionDuration: `${duration}ms`, transitionTimingFunction: 'ease-out' }
    : null;

// --- Preferência "reduzir movimento" do sistema ---
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => { reduceMotion = v; })
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => { reduceMotion = v; });
export const prefersReducedMotion = () => reduceMotion;

// --- Entrada com fade + deslize ---
interface FadeInProps {
  children?: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  offsetX?: number;
  scaleFrom?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeInView({ children, delay = 0, duration = 420, offsetY = 12, offsetX = 0, scaleFrom = 1, style }: FadeInProps) {
  const progress = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: easeOut,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, []);

  const transform: any[] = [];
  if (offsetY) transform.push({ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [offsetY, 0] }) });
  if (offsetX) transform.push({ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [offsetX, 0] }) });
  if (scaleFrom !== 1) transform.push({ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [scaleFrom, 1] }) });

  return <Animated.View style={[style, { opacity: progress, transform }]}>{children}</Animated.View>;
}

// --- Pressable com "mola" ao tocar ---
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
  extraScale?: Animated.Value; // ex.: escala de "pop" combinada com a do toque
  hoverStyle?: StyleProp<ViewStyle>; // estilo extra quando o mouse está em cima (web)
  children?: React.ReactNode;
}

export function ScalePressable({ style, pressedScale = 0.97, extraScale, hoverStyle, onPressIn, onPressOut, children, ...rest }: ScalePressableProps) {
  const [hovered, setHovered] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const combined = useRef(extraScale ? Animated.multiply(scale, extraScale) : scale).current;

  const springTo = (toValue: number) =>
    Animated.spring(scale, { toValue, speed: 40, bounciness: toValue === 1 ? 8 : 0, useNativeDriver: USE_NATIVE_DRIVER }).start();

  return (
    <AnimatedPressable
      {...rest}
      {...({ onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) } as any)}
      onPressIn={(e: any) => { springTo(pressedScale); onPressIn?.(e); }}
      onPressOut={(e: any) => { springTo(1); onPressOut?.(e); }}
      style={[style, hovered && hoverStyle, { transform: [{ scale: combined }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

// --- Barra de progresso animada ---
interface ProgressBarProps {
  progress: number; // 0-100
  color: string;
  trackColor: string;
  height?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

export function AnimatedProgressBar({ progress, color, trackColor, height = 8, delay = 0, style }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const value = useRef(new Animated.Value(prefersReducedMotion() ? clamped : 0)).current;
  const first = useRef(true);

  useEffect(() => {
    const anim = Animated.timing(value, {
      toValue: clamped,
      duration: prefersReducedMotion() ? 0 : first.current ? 900 : 500,
      delay: first.current ? delay : 0,
      easing: easeOut,
      useNativeDriver: false, // width não roda no driver nativo
    });
    first.current = false;
    anim.start();
    return () => anim.stop();
  }, [clamped]);

  return (
    <Animated.View style={[{ height, backgroundColor: trackColor, borderRadius: height / 2, overflow: 'hidden' }, style]}>
      <Animated.View
        style={{
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color,
          width: value.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
        }}
      />
    </Animated.View>
  );
}

// --- Número que "conta" até o valor ---
interface CounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  delay?: number;
  style?: StyleProp<TextStyle>;
}

export function AnimatedCounter({ value, decimals = 0, prefix = '', suffix = '', duration = 800, delay = 0, style }: CounterProps) {
  const anim = useRef(new Animated.Value(prefersReducedMotion() ? value : 0)).current;
  const [display, setDisplay] = useState(prefersReducedMotion() ? value : 0);
  const first = useRef(true);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setDisplay(v));
    return () => anim.removeListener(id);
  }, []);

  useEffect(() => {
    const a = Animated.timing(anim, {
      toValue: value,
      duration: prefersReducedMotion() ? 0 : first.current ? duration : 400,
      delay: first.current ? delay : 0,
      easing: easeOut,
      useNativeDriver: false,
    });
    first.current = false;
    a.start();
    return () => a.stop();
  }, [value]);

  return (
    <Text style={style}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </Text>
  );
}

// --- "Pulo" quando uma chave muda (ex.: status do card) ---
export function usePopOnChange(key: unknown, amount = 1.04) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(key);

  useEffect(() => {
    if (prev.current === key) return;
    prev.current = key;
    if (prefersReducedMotion()) return;
    scale.setValue(1);
    Animated.sequence([
      Animated.timing(scale, { toValue: amount, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.spring(scale, { toValue: 1, speed: 18, bounciness: 12, useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
  }, [key]);

  return scale;
}

// --- Modal com fade + leve deslize, inclusive ao fechar ---
// Substituto direto do <Modal> do React Native para modais "transparent".

export function AppModal({ visible, children, animationType: _ignored, ...rest }: ModalProps) {
  const [mounted, setMounted] = useState(!!visible);
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(anim, { toValue: 1, duration: prefersReducedMotion() ? 0 : 260, easing: easeOut, useNativeDriver: USE_NATIVE_DRIVER }).start();
    } else if (mounted) {
      Animated.timing(anim, { toValue: 0, duration: prefersReducedMotion() ? 0 : 180, easing: Easing.in(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER })
        .start(() => setMounted(false));
    }
  }, [visible]);

  return (
    <Modal {...rest} transparent visible={mounted} animationType="none">
      <Animated.View style={{ flex: 1, opacity: anim }}>
        <Animated.View
          style={{
            flex: 1,
            transform: [
              { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
              { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
            ],
          }}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
