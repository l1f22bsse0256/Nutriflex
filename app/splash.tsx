import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { SafeAreaShell } from '../src/components/SafeAreaShell';
import { GradientButton } from '../src/components/GradientButton';
import { PremiumImage } from '../src/components/premium';
import { useResponsiveLayout } from '../src/hooks/useResponsiveLayout';
import { PREMIUM_IMAGES } from '../src/data/premiumImages';
import { RF, RS } from '../src/theme/responsive';
import { theme } from '../src/theme';

const slides = [
  {
    uri: PREMIUM_IMAGES.dietHero,
    icon: 'restaurant' as const,
    title: 'Track like the pros',
    desc: 'Calorie rings, macro bars, and country-specific meal plans.',
    color: theme.colors.accent,
  },
  {
    uri: PREMIUM_IMAGES.workoutHero,
    icon: 'barbell' as const,
    title: 'Smart training',
    desc: 'Personalized splits built around your goals, schedule, and fitness level.',
    color: theme.colors.primary,
  },
  {
    uri: PREMIUM_IMAGES.homeHero,
    icon: 'sparkles' as const,
    title: 'Fitness coach',
    desc: 'Nutrition and training guidance tailored to your plan.',
    color: theme.colors.secondary,
  },
];

export default function SplashScreen() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const { horizontalPad, isSmallPhone } = useResponsiveLayout();
  const iconCircle = isSmallPhone ? RS(64) : Math.min(RS(72), RS(80));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <PremiumImage uri={slide.uri} style={StyleSheet.absoluteFillObject} priority="high" />
      <LinearGradient colors={['rgba(15,118,110,0.35)', 'rgba(15,23,42,0.88)']} style={StyleSheet.absoluteFill} />
      <SafeAreaShell style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.spacer} />
          <MotiView
            key={slide.uri}
            from={{ opacity: 0, translateX: RS(40) }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: 'timing', duration: 450 }}
            style={styles.slideCard}
          >
            <LinearGradient
              colors={[`${slide.color}33`, `${slide.color}11`]}
              style={[
                styles.iconBg,
                { width: iconCircle * 1.35, height: iconCircle * 1.35, borderRadius: iconCircle * 0.68 },
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: slide.color,
                    width: iconCircle,
                    height: iconCircle,
                    borderRadius: iconCircle / 2,
                  },
                ]}
              >
                <Ionicons name={slide.icon} size={iconCircle * 0.48} color="#fff" />
              </View>
            </LinearGradient>
            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.desc}>{slide.desc}</Text>
          </MotiView>

          <View style={styles.dots}>
            {slides.map((_, i) => (
              <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>

          <GradientButton
            title={index < slides.length - 1 ? 'Continue' : 'Create account'}
            icon="arrow-forward"
            onPress={() =>
              index < slides.length - 1 ? setIndex(index + 1) : router.replace('/register')
            }
            style={styles.btn}
          />
          <Pressable onPress={() => router.replace('/sign-in')} hitSlop={12}>
            <Text style={styles.skip}>Skip intro</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaShell>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.primaryDark },
  safe: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: theme.spacing.lg,
  },
  spacer: { flex: 1, minHeight: RS(80) },
  slideCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.xl,
    alignItems: 'center',
    width: '100%',
    alignSelf: 'stretch',
    ...theme.shadow.lg,
  },
  iconBg: { alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.md },
  iconCircle: { alignItems: 'center', justifyContent: 'center', ...theme.shadow.glow },
  title: { ...theme.typography.h2, textAlign: 'center', color: theme.colors.text },
  desc: {
    fontSize: RF(15),
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: RF(22),
    marginTop: theme.spacing.sm,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', marginVertical: theme.spacing.lg, gap: RS(8) },
  dot: { width: RS(8), height: RS(8), borderRadius: RS(4), backgroundColor: 'rgba(255,255,255,0.35)' },
  dotActive: { width: RS(28), backgroundColor: '#fff' },
  btn: { width: '100%' },
  skip: {
    textAlign: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    color: 'rgba(255,255,255,0.85)',
    fontSize: RF(15),
    fontWeight: '600',
  },
});
