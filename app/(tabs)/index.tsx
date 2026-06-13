import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { MacroBar } from '../../src/components/ui/MacroBar';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { ProgressRing } from '../../src/components/ui/ProgressRing';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { AnimatedStatCard, DashboardHeroBanner } from '../../src/components/premium';
import { useUser } from '../../src/context/UserContext';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import {
  getTodayDietMacros,
  macroGoalsFromCalories,
  resolveHealthFromProfile,
} from '../../src/utils/healthMetrics';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

const actions = [
  { title: 'AI Diet Plan', sub: 'Personalized macros & meals', icon: 'restaurant', color: theme.colors.accent, route: '/diet-plan' },
  { title: 'ML Workout', sub: 'Smart training split', icon: 'barbell', color: theme.colors.primary, route: '/workout-plan' },
  { title: 'Goal Timeline', sub: 'BMR · TDEE · projection', icon: 'analytics', color: theme.colors.secondary, route: '/time-to-goal' },
  { title: 'AI Coach', sub: 'ChatGPT fitness assistant', icon: 'sparkles', color: '#8B5CF6', route: '/(tabs)/chat' },
];

export default function DashboardScreen() {
  const router = useRouter();
  const { profile, plan, aiDiet } = useUser();
  const { wp } = useResponsiveLayout();
  const heroRingSize = Math.min(wp(26), RS(100));
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const health = useMemo(
    () => resolveHealthFromProfile(profile, plan?.health),
    [profile, plan?.health],
  );
  const todayMacros = useMemo(() => getTodayDietMacros(aiDiet), [aiDiet]);
  const macroGoals = useMemo(
    () => macroGoalsFromCalories(health.calorieTarget),
    [health.calorieTarget],
  );

  const calorieGoal = health.calorieTarget;
  const caloriesEaten = todayMacros?.kcal ?? 0;
  const caloriesRemaining = Math.max(0, calorieGoal - caloriesEaten);
  const calorieProgress = calorieGoal > 0 ? Math.min(1, caloriesEaten / calorieGoal) : 0;

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.sm }}>
        <DashboardHeroBanner
          greeting={greeting}
          name={profile.name}
          avatar={
            <Pressable style={styles.avatar} onPress={() => router.push('/(tabs)/profile')}>
              <Text style={styles.avatarText}>{profile.name.charAt(0)}</Text>
            </Pressable>
          }
        >
          <View style={styles.heroStats}>
            <ProgressRing
              size={heroRingSize}
              stroke={Math.max(7, heroRingSize * 0.09)}
              progress={calorieProgress}
              value={String(caloriesEaten)}
              label={`of ${calorieGoal}`}
              color="#fff"
              trackColor="rgba(255,255,255,0.25)"
            />
            <View style={styles.heroMeta}>
              <Text style={styles.heroLabel}>Calories remaining</Text>
              <Text style={styles.heroBig}>{caloriesRemaining}</Text>
              <View style={styles.streak}>
                <Ionicons name="flame" size={16} color={theme.colors.accent} />
                <Text style={styles.streakText}>3 day streak</Text>
              </View>
            </View>
          </View>
        </DashboardHeroBanner>

        <PremiumCard style={styles.macrosCard} variant="elevated">
          <SectionHeader title="Today's macros" icon="nutrition-outline" />
          <MacroBar label="Protein" current={todayMacros?.protein ?? 0} goal={macroGoals.protein} color={theme.colors.protein} />
          <MacroBar label="Carbs" current={todayMacros?.carbs ?? 0} goal={macroGoals.carbs} color={theme.colors.carbs} />
          <MacroBar label="Fat" current={todayMacros?.fat ?? 0} goal={macroGoals.fat} color={theme.colors.fat} />
        </PremiumCard>

        <View style={styles.miniRow}>
          <AnimatedStatCard value="3" label="Workouts" delay={0}>
            <Ionicons name="walk" size={24} color={theme.colors.primary} />
          </AnimatedStatCard>
          <AnimatedStatCard value={String(profile.bmi)} label={profile.bmiLevel} delay={80}>
            <ProgressRing size={48} stroke={4} progress={profile.bmi / 35} value="" color={theme.colors.primary} />
          </AnimatedStatCard>
          <AnimatedStatCard value="6/8" label="Water" delay={160}>
            <Ionicons name="water" size={24} color={theme.colors.secondary} />
          </AnimatedStatCard>
        </View>

        <SectionHeader title="Quick actions" icon="flash-outline" />
        {actions.map((a, i) => (
          <MotiView
            key={a.title}
            from={{ opacity: 0, translateY: 16 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 400, delay: i * 70 }}
          >
            <Pressable style={styles.actionCard} onPress={() => router.push(a.route as never)}>
              <LinearGradient colors={[`${a.color}18`, `${a.color}08`]} style={styles.actionGrad}>
                <View style={[styles.actionIcon, { backgroundColor: a.color }]}>
                  <Ionicons name={a.icon as 'restaurant'} size={22} color="#fff" />
                </View>
                <View style={styles.actionText}>
                  <Text style={styles.actionTitle}>{a.title}</Text>
                  <Text style={styles.actionSub}>{a.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </LinearGradient>
            </Pressable>
          </MotiView>
        ))}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  heroStats: { flexDirection: 'row', alignItems: 'center', marginTop: theme.spacing.xl, gap: theme.spacing.lg },
  heroMeta: { flex: 1 },
  heroLabel: { fontSize: RF(13), color: 'rgba(255,255,255,0.85)' },
  heroBig: { fontSize: RF(36), fontWeight: '800', color: '#fff', marginTop: RS(4) },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  streakText: { color: '#fff', fontSize: RF(12), fontWeight: '600' },
  avatar: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    borderRadius: theme.layout.avatarMd / 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: { fontSize: RF(18), fontWeight: '800', color: '#fff' },
  macrosCard: { marginTop: -theme.spacing.lg },
  miniRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  actionCard: { marginBottom: theme.spacing.md, borderRadius: theme.radius.xl, overflow: 'hidden', ...theme.shadow.md },
  actionGrad: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.lg, backgroundColor: theme.colors.surface },
  actionIcon: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  actionText: { flex: 1 },
  actionTitle: { fontSize: RF(16), fontWeight: '700', color: theme.colors.text },
  actionSub: { fontSize: RF(13), color: theme.colors.textSecondary, marginTop: RS(2) },
});
