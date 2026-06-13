import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../../theme';

type Props = {
  label: string;
  current: number;
  goal: number;
  color: string;
  unit?: string;
};

export function MacroBar({ label, current, goal, color, unit = 'g' }: Props) {
  const pct = Math.min(100, (current / goal) * 100);
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.val}>
          {current}
          <Text style={styles.goal}> / {goal}{unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary },
  val: { ...theme.typography.caption, color: theme.colors.text, fontWeight: '700' },
  goal: { color: theme.colors.textMuted, fontWeight: '500' },
  track: { height: 8, backgroundColor: theme.colors.borderLight, borderRadius: theme.radius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: theme.radius.full },
});
