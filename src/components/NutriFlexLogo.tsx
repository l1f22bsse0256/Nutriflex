import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RF, RS } from '../theme/responsive';
import { theme } from '../theme';

export function NutriFlexLogo({
  size = 100,
  showTagline = true,
  showBrand = true,
  variant = 'default',
}: {
  size?: number;
  showTagline?: boolean;
  showBrand?: boolean;
  variant?: 'default' | 'onDark';
}) {
  const onDark = variant === 'onDark';

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[...theme.colors.gradientHero]}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, theme.shadow.glow]}
      >
        <Ionicons name="leaf" size={size * 0.42} color="#fff" />
      </LinearGradient>
      {showBrand ? (
        <Text style={styles.brand}>
          <Text style={[styles.nutri, onDark && styles.onDarkNutri]}>Nutri</Text>
          <Text style={[styles.flex, onDark && styles.onDarkFlex]}>Flex</Text>
        </Text>
      ) : null}
      {showTagline ? (
        <Text style={[styles.tagline, onDark && styles.onDarkTagline]}>Your AI Fitness Companion</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: RF(34), fontWeight: '800', marginTop: RS(22), letterSpacing: -0.5 },
  nutri: { color: theme.colors.primaryDark },
  flex: { color: theme.colors.secondary },
  onDarkNutri: { color: '#fff' },
  onDarkFlex: { color: theme.colors.primaryLight },
  tagline: { fontSize: RF(15), color: theme.colors.textSecondary, marginTop: RS(8), fontWeight: '500' },
  onDarkTagline: { color: 'rgba(255,255,255,0.85)' },
});
