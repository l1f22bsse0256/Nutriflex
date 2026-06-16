import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { PREMIUM_IMAGES } from '../../data/premiumImages';
import { RF, RS, RV } from '../../theme/responsive';
import { theme } from '../../theme';
import { PremiumImage } from './PremiumImage';

type Variant = 'diet' | 'workout' | 'general';

const STEPS: Record<Variant, string[]> = {
  diet: [
    'Calculating your macros…',
    'Matching meals to your cuisine…',
    'Adding photos and recipes…',
    'Building your 7-day plan…',
  ],
  workout: [
    'Reading your body metrics…',
    'Selecting exercises for your goals…',
    'Adding form guides and videos…',
    'Building your weekly program…',
  ],
  general: ['Loading NutriFlex…', 'Syncing your profile…', 'Almost ready…'],
};

export function GenerationLoader({
  variant = 'general',
  title,
}: {
  variant?: Variant;
  title?: string;
}) {
  const { wp } = useResponsiveLayout();
  const steps = STEPS[variant];
  const [step, setStep] = useState(0);
  const image = variant === 'workout' ? null : PREMIUM_IMAGES.loadingFood;

  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % steps.length), 1800);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <View style={styles.wrap}>
      <MotiView
        from={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 16 }}
        style={styles.card}
      >
        {variant === 'workout' ? (
          <LinearGradient
            colors={[...theme.colors.gradientPrimary]}
            style={[styles.heroImg, styles.workoutHero, { height: wp(36) }]}
          >
            <Ionicons name="barbell" size={48} color="#fff" />
          </LinearGradient>
        ) : (
          <PremiumImage uri={image!} style={[styles.heroImg, { height: wp(36) }]} />
        )}
        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.badge}>
          <Ionicons name={variant === 'workout' ? 'barbell' : 'restaurant'} size={theme.layout.iconLg} color="#fff" />
        </LinearGradient>
        <Text style={styles.title}>{title ?? 'Preparing your plan'}</Text>
        <MotiView
          key={step}
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400 }}
        >
          <Text style={styles.step}>{steps[step]}</Text>
        </MotiView>
        <View style={styles.dots}>
          {steps.map((_, i) => (
            <MotiView
              key={i}
              animate={{
                scale: i === step ? 1.2 : 1,
                backgroundColor: i === step ? theme.colors.primary : theme.colors.border,
              }}
              style={styles.dot}
            />
          ))}
        </View>
      </MotiView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.xl,
    alignItems: 'center',
    ...theme.shadow.lg,
  },
  heroImg: { width: '100%', borderRadius: theme.radius.lg },
  workoutHero: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    width: theme.layout.avatarLg,
    height: theme.layout.avatarLg,
    borderRadius: theme.layout.avatarLg / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: RV(-28),
    borderWidth: 3,
    borderColor: theme.colors.surface,
  },
  title: { ...theme.typography.h3, marginTop: theme.spacing.md, color: theme.colors.text },
  step: { fontSize: RF(14), color: theme.colors.textSecondary, marginTop: RS(8), textAlign: 'center' },
  dots: { flexDirection: 'row', gap: RS(8), marginTop: theme.spacing.lg },
  dot: { width: RS(8), height: RS(8), borderRadius: RS(4) },
});
