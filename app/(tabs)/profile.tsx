import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { useUser } from '../../src/context/UserContext';
import { logout } from '../../src/services/api';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

const menu = [
  { label: 'Edit profile', icon: 'person-circle-outline', color: theme.colors.primary, route: '/edit-profile' },
  { label: 'Notifications', icon: 'notifications-outline', color: theme.colors.accent, route: '/notifications' },
  { label: 'Privacy', icon: 'shield-checkmark-outline', color: theme.colors.secondary, route: '/privacy' },
  { label: 'Password', icon: 'key-outline', color: theme.colors.primaryDark, route: '/change-password' },
  { label: 'Premium', icon: 'diamond-outline', color: '#8B5CF6', route: '/subscription' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { profile } = useUser();

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <PremiumCard variant="gradient" style={styles.hero}>
          <LinearGradient colors={['rgba(255,255,255,0.25)', 'transparent']} style={styles.avatarRing}>
            <Text style={styles.avatar}>{profile.name.charAt(0)}</Text>
          </LinearGradient>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.email}>Premium member · Free trial</Text>
        </PremiumCard>

        <View style={styles.stats}>
          {[
            { l: 'Age', v: profile.age },
            { l: 'Height', v: `${profile.height}cm` },
            { l: 'Weight', v: `${profile.weight}kg` },
            { l: 'BMI', v: String(profile.bmi) },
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
  email: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(4) },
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
