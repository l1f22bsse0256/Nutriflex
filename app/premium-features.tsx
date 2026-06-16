import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { SectionHeader } from '../src/components/ui/SectionHeader';
import { FREE_FEATURES, PREMIUM_FEATURES, PREMIUM_CURRENCY, PREMIUM_MONTHLY_PRICE } from '../src/data/premiumPlans';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function PremiumFeaturesScreen() {
  const router = useRouter();

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Premium features" showBack backFallbackHref="/subscription" />

        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <Ionicons name="diamond" size={40} color="#fff" />
          <Text style={styles.heroTitle}>Free vs Premium</Text>
          <Text style={styles.heroSub}>Compare plans and choose what fits your fitness journey</Text>
        </LinearGradient>

        <PremiumCard variant="elevated">
          <SectionHeader title="Free Plan" icon="leaf-outline" />
          {FREE_FEATURES.map((feature) => (
            <View key={feature.id} style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.primary} />
              <Text style={styles.featureText}>{feature.label}</Text>
            </View>
          ))}
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.premiumCard}>
          <SectionHeader title="Premium Plan" icon="diamond-outline" color="#8B5CF6" />
          {PREMIUM_FEATURES.map((feature) => (
            <View key={feature.id} style={styles.row}>
              <Ionicons name="sparkles" size={18} color="#8B5CF6" />
              <Text style={styles.featureText}>{feature.label}</Text>
            </View>
          ))}
        </PremiumCard>

        <PremiumCard variant="elevated">
          <Text style={styles.priceLabel}>Premium monthly</Text>
          <Text style={styles.price}>
            {PREMIUM_CURRENCY} {PREMIUM_MONTHLY_PRICE.toFixed(2)} / month
          </Text>
          <Text style={styles.priceNote}>Billed monthly · 30 days access per purchase</Text>
        </PremiumCard>

        <Pressable style={styles.linkBtn} onPress={() => router.push('/subscription')}>
          <Text style={styles.linkText}>View upgrade options →</Text>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    padding: theme.spacing.xxl,
    borderRadius: theme.radius.xxl,
    marginBottom: theme.spacing.lg,
    ...theme.shadow.lg,
  },
  heroTitle: { fontSize: RF(22), fontWeight: '800', color: '#fff', marginTop: RS(12) },
  heroSub: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(6), textAlign: 'center' },
  premiumCard: { marginTop: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: RS(10) },
  featureText: { flex: 1, fontSize: RF(14), color: theme.colors.text, lineHeight: RF(21) },
  priceLabel: { fontSize: RF(13), color: theme.colors.textSecondary, fontWeight: '600' },
  price: { fontSize: RF(28), fontWeight: '800', color: theme.colors.primary, marginVertical: RS(8) },
  priceNote: { fontSize: RF(12), color: theme.colors.textMuted },
  linkBtn: { alignItems: 'center', paddingVertical: theme.spacing.lg },
  linkText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(15) },
});
