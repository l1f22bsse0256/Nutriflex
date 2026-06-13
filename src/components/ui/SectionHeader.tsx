import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  color?: string;
};

export function SectionHeader({ icon, title, subtitle, color = theme.colors.primary }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.iconBox, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: RS(12), marginBottom: theme.spacing.md },
  iconBox: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { fontSize: RF(17), fontWeight: '800', color: theme.colors.text },
  sub: { fontSize: RF(13), color: theme.colors.textSecondary, marginTop: RS(2) },
});
