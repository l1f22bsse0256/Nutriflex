import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { MacroBar } from '../../src/components/ui/MacroBar';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { ProgressRing } from '../../src/components/ui/ProgressRing';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { AnimatedStatCard, DashboardHeroBanner } from '../../src/components/premium';
import { PremiumBadge } from '../../src/components/PremiumGate';
import { useUser } from '../../src/context/UserContext';
import { usePremium } from '../../src/context/PremiumContext';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useDashboardStats } from '../../src/hooks/useDashboardStats';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

const actions = [
  { title: 'Diet Plan', sub: 'Personalized macros & meals', icon: 'restaurant', color: theme.colors.accent, route: '/diet-plan' },
  { title: 'Workout Plan', sub: 'Smart training split', icon: 'barbell', color: theme.colors.primary, route: '/workout-plan' },
  { title: 'Goal Timeline', sub: 'BMR · TDEE · projection', icon: 'analytics', color: theme.colors.secondary, route: '/time-to-goal' },
  { title: 'Fitness Coach', sub: 'Nutrition & training help', icon: 'sparkles', color: '#8B5CF6', route: '/(tabs)/chat' },
];

export default function DashboardScreen() {
  const router = useRouter();
  const { profile, plan, aiDiet } = useUser();
  const { isPremium, chatUsage } = usePremium();
  const { wp } = useResponsiveLayout();
  const {
    waterGlasses,
    waterGoal,
    mealProgress,
    todayWorkoutProgress,
    addWaterGlass,
    removeWaterGlass,
    caloriesConsumed,
    caloriesRemaining,
    calorieTarget,
    workoutBurn,
    macros,
    macroGoals,
    todayProgress,
  } = useDashboardStats(plan);

  const heroRingSize = Math.min(wp(26), RS(100));
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const calorieProgress = calorieTarget > 0 ? Math.min(1, caloriesConsumed / calorieTarget) : 0;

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
          <View style={styles.heroTopRow}>
            <PremiumBadge compact />
          </View>
          <View style={styles.heroStats}>
            <ProgressRing
              size={heroRingSize}
              stroke={Math.max(7, heroRingSize * 0.09)}
              progress={calorieProgress}
              value={String(caloriesConsumed)}
              label={`of ${calorieTarget}`}
              color="#fff"
              trackColor="rgba(255,255,255,0.25)"
            />
            <View style={styles.heroMeta}>
              <Text style={styles.heroLabel}>Calories remaining</Text>
              <Text style={styles.heroBig}>{caloriesRemaining}</Text>
              {workoutBurn > 0 ? (
                <Text style={styles.burnNote}>+{workoutBurn} kcal from today&apos;s workout</Text>
              ) : null}
              <View style={styles.streak}>
                <Ionicons name="restaurant" size={16} color={theme.colors.accent} />
                <Text style={styles.streakText}>
                  {todayProgress.mealsDone}/{todayProgress.totalMeals} meals done today
                </Text>
              </View>
            </View>
          </View>
        </DashboardHeroBanner>

        <PremiumCard style={styles.macrosCard} variant="elevated">
          <SectionHeader title="Today's macros (eaten)" icon="nutrition-outline" />
          <MacroBar label="Protein" current={macros.protein} goal={macroGoals.protein} color={theme.colors.protein} />
          <MacroBar label="Carbs" current={macros.carbs} goal={macroGoals.carbs} color={theme.colors.carbs} />
          <MacroBar label="Fat" current={macros.fat} goal={macroGoals.fat} color={theme.colors.fat} />
        </PremiumCard>

        {plan || aiDiet ? (
          <PremiumCard style={styles.planStatsCard} variant="elevated">
            <SectionHeader title="Plan progress" icon="calendar-outline" />
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Meals today</Text>
              <Text style={styles.planValue}>
                {mealProgress.completed}/{mealProgress.total || '—'}
              </Text>
            </View>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Workout today</Text>
              <Text style={styles.planValue}>
                {todayWorkoutProgress?.total
                  ? `${todayWorkoutProgress.completed}/${todayWorkoutProgress.total} exercises`
                  : '—'}
              </Text>
            </View>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Calorie budget</Text>
              <Text style={styles.planValue}>{calorieTarget} kcal</Text>
            </View>
          </PremiumCard>
        ) : null}

        <PremiumCard style={styles.subCard} variant="elevated">
          <SectionHeader
            title={isPremium ? 'Premium active' : 'Subscription'}
            icon={isPremium ? 'diamond-outline' : 'lock-closed-outline'}
          />
          {isPremium ? (
            <Text style={styles.subText}>All Premium diet, chat, and analytics features are unlocked.</Text>
          ) : (
            <>
              <Text style={styles.subText}>
                Free plan: {chatUsage.limit ?? 5} coach messages/day · basic diet & workouts
              </Text>
              <Pressable style={styles.upgradeLink} onPress={() => router.push('/subscription')}>
                <Text style={styles.upgradeLinkText}>Upgrade to Premium →</Text>
              </Pressable>
            </>
          )}
        </PremiumCard>

        <View style={styles.miniRow}>
          <AnimatedStatCard
            value={
              todayWorkoutProgress?.total
                ? `${todayWorkoutProgress.completed}/${todayWorkoutProgress.total}`
                : '0'
            }
            label="Exercises today"
            delay={0}
          >
            <Ionicons name="walk" size={24} color={theme.colors.primary} />
          </AnimatedStatCard>
          <AnimatedStatCard value={String(profile.bmi)} label={profile.bmiLevel} delay={80}>
            <ProgressRing size={48} stroke={4} progress={profile.bmi / 35} value="" color={theme.colors.primary} />
          </AnimatedStatCard>
          <View style={styles.waterCol}>
            <Pressable style={styles.waterTap} onPress={() => void addWaterGlass()}>
              <AnimatedStatCard value={`${waterGlasses}/${waterGoal}`} label="Water +1" delay={160}>
                <Ionicons name="water" size={24} color={theme.colors.secondary} />
              </AnimatedStatCard>
            </Pressable>
            {waterGlasses > 0 ? (
              <Pressable style={styles.waterRemove} onPress={() => void removeWaterGlass()}>
                <Text style={styles.waterRemoveText}>−1 glass</Text>
              </Pressable>
            ) : null}
          </View>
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
  heroTopRow: { flexDirection: 'row', marginBottom: theme.spacing.sm },
  subCard: { marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  subText: { fontSize: RF(13), color: theme.colors.textSecondary, lineHeight: RF(20) },
  upgradeLink: { marginTop: theme.spacing.sm },
  upgradeLinkText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(14) },
  heroMeta: { flex: 1 },
  heroLabel: { fontSize: RF(13), color: 'rgba(255,255,255,0.85)' },
  heroBig: { fontSize: RF(36), fontWeight: '800', color: '#fff', marginTop: RS(4) },
  burnNote: { fontSize: RF(11), color: 'rgba(255,255,255,0.8)', marginTop: RS(4), fontWeight: '600' },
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
  planStatsCard: { marginTop: theme.spacing.md },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: RS(8),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  planLabel: { fontSize: RF(14), color: theme.colors.textSecondary, fontWeight: '600' },
  planValue: { fontSize: RF(15), color: theme.colors.text, fontWeight: '800' },
  miniRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  waterCol: { flex: 1 },
  waterTap: { flex: 1 },
  waterRemove: { alignItems: 'center', marginTop: RS(4) },
  waterRemoveText: { fontSize: RF(11), color: theme.colors.textMuted, fontWeight: '600' },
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
