import Svg, { Circle } from 'react-native-svg';
import { StyleSheet, Text, View } from 'react-native';
import { RF, RS, scale } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  size?: number;
  stroke?: number;
  progress: number;
  value: string;
  label?: string;
  color?: string;
  trackColor?: string;
};

export function ProgressRing({
  size = scale(88),
  stroke = scale(8),
  progress,
  value,
  label,
  color = theme.colors.primary,
  trackColor = theme.colors.borderLight,
}: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {/* Rotate wrapper instead of SVG rotation/origin — fixes web "transform-origin" DOM error */}
      <View style={[styles.ringRotate, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <View style={styles.center}>
        <Text style={[styles.value, { fontSize: size * 0.22 }]}>{value}</Text>
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  ringRotate: { transform: [{ rotate: '-90deg' }] },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  value: { fontWeight: '800', color: theme.colors.text },
  label: { fontSize: RF(10), color: theme.colors.textMuted, marginTop: RS(2), fontWeight: '600' },
});
