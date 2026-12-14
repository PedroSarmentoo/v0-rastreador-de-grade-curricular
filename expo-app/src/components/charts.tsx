import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme/colors';

export interface RingProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label: string;
  sublabel?: string;
  accessibilityLabel?: string;
}

export function RingProgress({
  value,
  size = 150,
  strokeWidth = 14,
  color = colors.concluida,
  label,
  sublabel,
  accessibilityLabel,
}: RingProgressProps): React.JSX.Element {
  const clamped = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const center = size / 2;
  const radius = Math.max(0, (size - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped);
  const computedA11yLabel =
    accessibilityLabel ?? (sublabel ? `${label} — ${sublabel}` : label);

  return (
    <View
      style={styles.ringContainer}
      accessible
      accessibilityRole="image"
      accessibilityLabel={computedA11yLabel}
    >
      <View style={[styles.ringWrapper, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={colors.surfaceLight}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {clamped > 0 && (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}
        </Svg>
        <View
          style={[
            styles.ringCenter,
            { paddingHorizontal: strokeWidth + 6 },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.ringLabel} numberOfLines={1}>
            {label}
          </Text>
          {sublabel !== undefined && sublabel !== '' && (
            <Text style={styles.ringSublabel} numberOfLines={2}>
              {sublabel}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

export interface HistogramBarsProps {
  labels: string[];
  values: number[];
  colors?: string[];
  height?: number;
  accessibilityLabel?: string;
}

const VALUE_LABEL_SPACE = 22;

export function HistogramBars({
  labels,
  values,
  colors: barColors,
  height = 160,
  accessibilityLabel,
}: HistogramBarsProps): React.JSX.Element {
  const count = Math.max(labels.length, values.length);
  const safeValues = Array.from({ length: count }, (_, i) => {
    const raw = values[i] ?? 0;
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  });
  const maxValue = safeValues.reduce((acc, v) => (v > acc ? v : acc), 0);
  const maxBarHeight = Math.max(4, height - VALUE_LABEL_SPACE);

  const computedA11yLabel =
    accessibilityLabel ??
    Array.from(
      { length: count },
      (_, i) => `${labels[i] ?? ''}: ${safeValues[i] ?? 0}`,
    ).join(', ');

  return (
    <View
      style={styles.histogramContainer}
      accessible
      accessibilityRole="image"
      accessibilityLabel={computedA11yLabel}
    >
      <View style={[styles.plotArea, { height }]}>
        <View style={styles.guideLines} pointerEvents="none">
          <View style={styles.guideLine} />
          <View style={styles.guideLine} />
          <View style={styles.guideLine} />
        </View>

        <View style={styles.barsRow}>
          {safeValues.map((val, index) => {
            const barHeight =
              val > 0 && maxValue > 0
                ? Math.max(4, Math.round((val / maxValue) * maxBarHeight))
                : 2;
            const barColor = barColors?.[index] ?? colors.disponivel;

            return (
              <View key={`bar-${index}`} style={styles.barColumn}>
                <Text style={styles.barValue} numberOfLines={1}>
                  {val}
                </Text>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.labelsRow}>
        {Array.from({ length: count }, (_, index) => (
          <View key={`label-${index}`} style={styles.labelColumn}>
            <Text style={styles.barLabel} numberOfLines={1}>
              {labels[index] ?? ''}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  ringSublabel: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },

  histogramContainer: {
    width: '100%',
  },
  plotArea: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  guideLines: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
  },
  guideLine: {
    width: '100%',
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.5,
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  bar: {
    width: '60%',
    maxWidth: 48,
    minWidth: 16,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  labelsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  labelColumn: {
    flex: 1,
    alignItems: 'center',
  },
  barLabel: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
