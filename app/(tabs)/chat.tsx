import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { AnimatedBlobs, PremiumImage } from '../../src/components/premium';
import { PREMIUM_IMAGES } from '../../src/data/premiumImages';
import { useUser } from '../../src/context/UserContext';
import { usePremium } from '../../src/context/PremiumContext';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { sendChatMessage, getChatHistory, getToken } from '../../src/services/api';
import { theme } from '../../src/theme';
import { RF, RS, RV } from '../../src/theme/responsive';

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function todayName() {
  return WEEK[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
}

export default function AIChatScreen() {
  const router = useRouter();
  const { profile, plan, aiDiet } = useUser();
  const { isPremium, chatUsage, refreshPremium } = usePremium();
  const { horizontalPad, tabBarOffset, wp } = useResponsiveLayout();
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const today = todayName();
  const country = profile.countryName || 'my country';
  const todayMeals = aiDiet?.days?.find((d) => d.dayName === today) ?? aiDiet?.days?.[0];
  const breakfast = todayMeals?.meals?.find((m) => /breakfast/i.test(m.name))?.items?.[0]?.food;
  const todayWorkout = plan?.workoutWeek?.days?.find((d) => d.dayName === today) ?? plan?.workoutWeek?.days?.[0];
  const firstExercise = todayWorkout?.exercises?.[0]?.name || 'squats';

  const prompts = useMemo(
    () => [
      {
        text: breakfast
          ? `I don't like "${breakfast}" for breakfast — suggest a ${country} alternative`
          : `Suggest a healthy ${country} breakfast for my goal`,
        icon: 'restaurant' as const,
      },
      {
        text: `How do I do ${firstExercise} with correct form?`,
        icon: 'barbell' as const,
      },
      {
        text: `What's on my ${today} workout and how should I approach it?`,
        icon: 'fitness' as const,
      },
      {
        text: `Swap my lunch for another authentic ${country} meal`,
        icon: 'nutrition' as const,
      },
    ],
    [breakfast, country, firstExercise, today],
  );

  useEffect(() => {
    if (!getToken() || historyLoaded) return;
    getChatHistory()
      .then(({ messages: history }) => {
        if (history?.length) {
          setMessages(
            history.map((m) => ({
              role: m.role === 'assistant' ? 'ai' : 'user',
              text: m.content,
            })),
          );
        }
      })
      .catch(() => {})
      .finally(() => setHistoryLoaded(true));
  }, [historyLoaded]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    if (!getToken()) {
      Alert.alert('Sign in required', 'Log in to chat with your fitness coach about meals and workouts');
      return;
    }
    setMessages((m) => [...m, { role: 'user', text: text.trim() }]);
    setQuery('');
    setLoading(true);
    try {
      const res = await sendChatMessage(text.trim());
      await refreshPremium();
      setMessages((m) => [
        ...m,
        {
          role: 'ai',
          text: res.reply + (res.source === 'fallback' ? '\n\n_(Limited connectivity — try again shortly.)_' : ''),
        },
      ]);
    } catch (e) {
      const err = e as Error & { code?: string };
      if (err.message.includes('Free plan limit') || err.code === 'CHAT_LIMIT') {
        Alert.alert('Chat limit reached', err.message, [
          { text: 'Upgrade', onPress: () => router.push('/subscription') },
          { text: 'OK', style: 'cancel' },
        ]);
        setMessages((m) => m.slice(0, -1));
        return;
      }
      setMessages((m) => [
        ...m,
        {
          role: 'ai',
          text: 'I could not reach the server right now. Please check your connection and try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <AnimatedBlobs />
      <KeyboardAvoidingView style={[styles.flex, { paddingBottom: tabBarOffset }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <LinearGradient colors={[...theme.colors.gradientHero]} style={[styles.header, { marginHorizontal: horizontalPad }]}>
          <Ionicons name="sparkles" size={theme.layout.iconLg} color="#fff" />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Fitness Coach</Text>
            <Text style={styles.headerSub}>
              {country} cuisine · {profile.goal} · {plan?.health.calorieTarget ?? '—'} kcal
              {!isPremium && chatUsage.limit
                ? ` · Chat ${chatUsage.used}/${chatUsage.limit} today`
                : isPremium
                  ? ' · Premium unlimited'
                  : ''}
            </Text>
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad }]}
        >
          {messages.length === 0 ? (
            <>
              <Text style={styles.intro}>
                Ask anything about your meals, {country} dishes, or how to perform exercises in your plan.
              </Text>
              <View style={styles.illusRow}>
                <PremiumImage uri={PREMIUM_IMAGES.chatFood} style={[styles.illus, { height: wp(22) }]} />
                <PremiumImage uri={PREMIUM_IMAGES.chatFitness} style={[styles.illus, { height: wp(22) }]} />
              </View>
              {prompts.map((p) => (
                <Pressable key={p.text} style={styles.prompt} onPress={() => send(p.text)}>
                  <View style={styles.promptIcon}>
                    <Ionicons name={p.icon} size={20} color={theme.colors.primary} />
                  </View>
                  <Text style={styles.promptText}>{p.text}</Text>
                  <Ionicons name="arrow-up-circle" size={28} color={theme.colors.primary} />
                </Pressable>
              ))}
            </>
          ) : (
            messages.map((msg, i) => (
              <View key={i} style={[styles.bubble, msg.role === 'user' ? styles.user : styles.ai]}>
                {msg.role === 'ai' ? (
                  <View style={styles.aiBadge}>
                    <Ionicons name="sparkles" size={12} color={theme.colors.primary} />
                  </View>
                ) : null}
                <Text style={msg.role === 'user' ? styles.userText : styles.aiText}>{msg.text}</Text>
              </View>
            ))
          )}
          {loading ? <ActivityIndicator style={{ marginTop: RS(12) }} color={theme.colors.primary} /> : null}
        </ScrollView>

        <View style={[styles.inputWrap, { marginHorizontal: horizontalPad }]}>
          <TextInput
            style={styles.input}
            placeholder="Ask about meals, swaps, or workout form…"
            placeholderTextColor={theme.colors.textMuted}
            value={query}
            onChangeText={setQuery}
            multiline
          />
          <Pressable style={styles.send} onPress={() => send(query)} disabled={loading}>
            <LinearGradient colors={[...theme.colors.gradientPrimary]} style={styles.sendGrad}>
              <Ionicons name="arrow-up" size={theme.layout.iconMd} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RS(14),
    marginTop: theme.spacing.sm,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    ...theme.shadow.md,
  },
  headerText: { flex: 1 },
  headerTitle: { fontSize: RF(18), fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: RF(12), color: 'rgba(255,255,255,0.9)' },
  scroll: { flex: 1 },
  scrollContent: { paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.md },
  intro: {
    fontSize: RF(14),
    color: theme.colors.textSecondary,
    lineHeight: RF(20),
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  illusRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  illus: { flex: 1, borderRadius: theme.radius.lg },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  promptIcon: {
    width: RS(40),
    height: RS(40),
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: RS(12),
  },
  promptText: { flex: 1, fontSize: RF(14), fontWeight: '500', color: theme.colors.text, lineHeight: RF(20) },
  bubble: { maxWidth: '88%', padding: RS(14), borderRadius: theme.radius.lg, marginBottom: RS(10) },
  user: { alignSelf: 'flex-end', backgroundColor: theme.colors.primary },
  ai: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    flexDirection: 'row',
    gap: RS(8),
  },
  aiBadge: {
    width: RS(24),
    height: RS(24),
    borderRadius: RS(12),
    backgroundColor: theme.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userText: { color: '#fff', fontSize: RF(15), lineHeight: RF(22) },
  aiText: { flex: 1, color: theme.colors.text, fontSize: RF(15), lineHeight: RF(22) },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xxl,
    padding: RS(8),
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.md,
  },
  input: {
    flex: 1,
    fontSize: RF(16),
    paddingHorizontal: RS(12),
    paddingVertical: RS(10),
    maxHeight: RV(100),
    color: theme.colors.text,
  },
  send: { borderRadius: RS(22), overflow: 'hidden' },
  sendGrad: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
