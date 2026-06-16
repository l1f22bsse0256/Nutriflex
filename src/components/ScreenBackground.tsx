import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Edge } from 'react-native-safe-area-context';
import { SafeAreaShell } from './SafeAreaShell';
import { RS, RV } from '../theme/responsive';
import { theme } from '../theme';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'hero';
  edges?: Edge[];
};

export function ScreenBackground({
  children,
  style,
  variant = 'default',
  edges = ['top', 'left', 'right'],
}: Props) {
  return (
    <View style={[styles.root, style]}>
      <LinearGradient
        colors={
          variant === 'hero'
            ? ['#ECFDF5', '#F0F9FF', theme.colors.background]
            : [theme.colors.background, '#FFFFFF', theme.colors.backgroundAlt]
        }
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />
      <SafeAreaShell style={styles.safe} edges={edges}>
        {children}
      </SafeAreaShell>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  safe: { flex: 1 },
  blobTop: {
    position: 'absolute',
    top: RV(-80),
    right: RS(-60),
    width: '55%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(13, 148, 136, 0.08)',
  },
  blobBottom: {
    position: 'absolute',
    bottom: RV(120),
    left: RS(-80),
    width: '50%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(37, 99, 235, 0.06)',
  },
});
