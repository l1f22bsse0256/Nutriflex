import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { PremiumBadge } from '../../src/components/PremiumGate';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { usePremium } from '../../src/context/PremiumContext';
import { useUser } from '../../src/context/UserContext';
import { logout, getToken } from '../../src/services/api';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

const menu = [
  { label: 'Edit profile', icon: 'person-circle-outline', color: theme.colors.primary, route: '/edit-profile' },
  { label: 'Premium features', icon: 'list-outline', color: '#8B5CF6', route: '/premium-features' },
  { label: 'Upgrade plan', icon: 'diamond-outline', color: '#8B5CF6', route: '/subscription' },
  { label: 'Notifications', icon: 'notifications-outline', color: theme.colors.accent, route: '/notifications' },
  { label: 'Privacy', icon: 'shield-checkmark-outline', color: theme.colors.secondary, route: '/privacy' },
  { label: 'Password', icon: 'key-outline', color: theme.colors.primaryDark, route: '/change-password' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { profile } = useUser();
  const { isPremium, subscription, transactions } = usePremium();

  const subtitle = getToken()
    ? profile.email
      ? profile.email
      : 'Signed in'
    : 'Guest mode · Sign in to sync your data';

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <PremiumCard variant="gradient" style={styles.hero}>
          <LinearGradient colors={['rgba(255,255,255,0.25)', 'transparent']} style={styles.avatarRing}>
            <Text style={styles.avatar}>{profile.name.charAt(0)}</Text>
          </LinearGradient>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.email}>{subtitle}</Text>
          <View style={styles.badgeRow}>
            <PremiumBadge />
            <View style={[styles.planPill, isPremium && styles.planPillPremium]}>
              <Text style={styles.planPillText}>{isPremium ? 'Premium' : 'Free plan'}</Text>
            </View>
          </View>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.subCard}>
          <SectionHeader title="Subscription" icon="card-outline" />
          <Text style={styles.subLine}>Current plan: {subscription?.planName || 'Free Plan'}</Text>
          <Text style={styles.subLine}>Status: {isPremium ? 'Active Premium' : subscription?.status || 'Free'}</Text>
          {subscription?.purchaseDate ? (
            <Text style={styles.subLine}>
              Purchase date: {new Date(subscription.purchaseDate).toLocaleDateString()}
            </Text>
          ) : null}
          {subscription?.expiresAt && isPremium ? (
            <Text style={styles.subLine}>
              Valid until: {new Date(subscription.expiresAt).toLocaleDateString()}
            </Text>
          ) : null}
          {subscription?.transactionId ? (
            <Text style={styles.subLine}>Latest transaction: {subscription.transactionId}</Text>
          ) : null}
          {!isPremium ? (
            <Pressable style={styles.upgradeBtn} onPress={() => router.push('/subscription')}>
              <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
            </Pressable>
          ) : null}
        </PremiumCard>

        {transactions.length ? (
          <PremiumCard variant="elevated" style={styles.subCard}>
            <SectionHeader title="Transaction history" icon="receipt-outline" />
            {transactions.slice(0, 5).map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>
                    {tx.plan} · {tx.paymentProvider}
                  </Text>
                  <Text style={styles.txMeta}>{new Date(tx.purchaseDate).toLocaleString()}</Text>
                </View>
                <Text style={styles.txAmount}>
                  {tx.currency} {tx.amount}
                </Text>
              </View>
            ))}
          </PremiumCard>
        ) : null}

        <View style={styles.stats}>
          {[
            { l: 'Age', v: profile.age || '—' },
            { l: 'Height', v: profile.height ? `${profile.height}cm` : '—' },
            { l: 'Weight', v: profile.weight ? `${profile.weight}kg` : '—' },
            { l: 'BMI', v: profile.bmi ? String(profile.bmi) : '—' },
          ].map((s) => (
            <PremiumCard key={s.l} style={styles.stat} padding={theme.spacing.md}>
              <Text style={styles.statV}>{s.v}</Text>
              <Text style={styles.statL}>{s.l}</Text>
            </PremiumCard>
          ))}
        </View>

        <PremiumCard style={styles.menu}>
          {menu.map((item, i) => (
            <Pressable
              key={item.label}
              style={[styles.menuRow, i < menu.length - 1 && styles.menuBorder]}
              onPress={() => item.route && router.push(item.route as never)}
            >
              <View style={[styles.menuIcon, { backgroundColor: `${item.color}18` }]}>
                <Ionicons name={item.icon as 'person-circle-outline'} size={22} color={item.color} />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </Pressable>
          ))}
        </PremiumCard>

        <Pressable
          style={styles.logout}
          onPress={() =>
            Alert.alert('Log out', 'Sign out of NutriFlex?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Log out',
                style: 'destructive',
                onPress: async () => {
                  await logout();
                  router.replace('/sign-in');
                },
              },
            ])
          }
        >
          <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: theme.spacing.xxl, marginBottom: theme.spacing.md },
  avatarRing: {
    width: RS(96),
    height: RS(96),
    borderRadius: RS(48),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: RS(12),
  },
  avatar: { fontSize: RF(40), fontWeight: '800', color: '#fff' },
  name: { fontSize: RF(24), fontWeight: '800', color: '#fff' },
  email: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(4), textAlign: 'center' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: RS(12), alignItems: 'center' },
  planPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  planPillPremium: { backgroundColor: '#8B5CF6' },
  planPillText: { color: '#fff', fontWeight: '700', fontSize: RF(12) },
  subCard: { marginBottom: theme.spacing.md },
  subLine: { fontSize: RF(13), color: theme.colors.textSecondary, marginBottom: RS(6) },
  upgradeBtn: {
    marginTop: RS(8),
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: RS(10),
    alignItems: 'center',
  },
  upgradeBtnText: { color: '#fff', fontWeight: '700', fontSize: RF(14) },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: RS(8),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.borderLight,
  },
  txTitle: { fontSize: RF(13), fontWeight: '700', color: theme.colors.text },
  txMeta: { fontSize: RF(11), color: theme.colors.textMuted, marginTop: 2 },
  txAmount: { fontWeight: '800', color: theme.colors.primary, fontSize: RF(13) },
  stats: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md },
  stat: { flex: 1, alignItems: 'center' },
  statV: { fontSize: RF(16), fontWeight: '800', color: theme.colors.primary },
  statL: { fontSize: RF(10), color: theme.colors.textSecondary, marginTop: RS(4), fontWeight: '600' },
  menu: { padding: 0, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.lg, gap: 14 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderLight },
  menuIcon: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { flex: 1, fontSize: RF(16), fontWeight: '600', color: theme.colors.text },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: theme.colors.errorSoft,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  logoutText: { color: theme.colors.error, fontWeight: '700', fontSize: RF(16) },
});
