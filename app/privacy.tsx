import { StyleSheet, Text } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { BottomTabBar } from '../src/components/BottomTabBar';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

const sections = [
  { title: 'Information we collect', body: 'Name, email, age, height, weight, fitness goals, and progress logs for personalized AI diet and ML workout plans.' },
  { title: 'How we use data', body: 'Data powers ChatGPT diet generation, workout recommendations, and progress analytics. We never sell your information.' },
  { title: 'Security', body: 'Encryption in transit (HTTPS) and at rest. JWT authentication for all API access.' },
  { title: 'Your rights', body: 'Access, edit, or delete your data anytime from Profile settings.' },
];

export default function PrivacyScreen() {
  return (
    <ScreenBackground>
      <ScreenScroll withTabBar contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Privacy" showBack backFallbackHref="/(tabs)/profile" />
        <Text style={styles.updated}>Last updated April 27, 2026</Text>
        {sections.map((s) => (
          <PremiumCard key={s.title} style={styles.card}>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </PremiumCard>
        ))}
      </ScreenScroll>
      <BottomTabBar />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  updated: { color: theme.colors.textMuted, marginBottom: theme.spacing.lg },
  card: { marginBottom: theme.spacing.md },
  title: { ...theme.typography.h3, marginBottom: theme.spacing.sm },
  body: { fontSize: RF(15), color: theme.colors.textSecondary, lineHeight: RF(24) },
});
