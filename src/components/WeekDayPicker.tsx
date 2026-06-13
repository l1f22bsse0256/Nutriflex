import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { theme } from '../theme';

type Day = { day: number; dayName: string; theme?: string };

type Props = {
  days: Day[];
  selected: number;
  onSelect: (index: number) => void;
};

export function WeekDayPicker({ days, selected, onSelect }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
      {days.map((d, i) => {
        const active = i === selected;
        return (
          <Pressable
            key={d.day}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(i)}
          >
            <Text style={[styles.chipDay, active && styles.chipTextActive]}>{d.dayName.slice(0, 3)}</Text>
            <Text style={[styles.chipSub, active && styles.chipTextActive]} numberOfLines={1}>
              {d.theme || `Day ${d.day}`}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginBottom: theme.spacing.md },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
    minWidth: 88,
    ...theme.shadow.sm,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipDay: { fontSize: 14, fontWeight: '800', color: theme.colors.text },
  chipSub: { fontSize: 10, color: theme.colors.textMuted, marginTop: 2, maxWidth: 80 },
  chipTextActive: { color: '#fff' },
});
