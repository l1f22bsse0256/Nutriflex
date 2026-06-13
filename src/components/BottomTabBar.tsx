import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RF, RS, RV } from '../theme/responsive';
import { theme } from '../theme';

const tabs = [
  { name: 'index', label: 'Home', icon: 'home' as const, href: '/(tabs)/' },
  { name: 'plans', label: 'Diary', icon: 'restaurant' as const, href: '/(tabs)/plans' },
  { name: 'chat', label: 'Coach', icon: 'sparkles' as const, href: '/(tabs)/chat', center: true },
  { name: 'progress', label: 'Progress', icon: 'trending-up' as const, href: '/(tabs)/progress' },
  { name: 'profile', label: 'More', icon: 'grid' as const, href: '/(tabs)/profile' },
];

export function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const isActive = (name: string) => {
    if (name === 'index') {
      return pathname === '/' || pathname === '/(tabs)' || pathname.endsWith('/index') || pathname === '/(tabs)/';
    }
    return pathname.includes(name);
  };

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, RS(8)) }]}>
      <View style={styles.bar}>
        {tabs.map((tab) => {
          const active = isActive(tab.name);
          if (tab.center) {
            return (
              <Pressable key={tab.name} style={styles.centerWrap} onPress={() => router.push(tab.href as never)}>
                <LinearGradient colors={[...theme.colors.gradientPrimary]} style={styles.fab}>
                  <Ionicons name={tab.icon} size={theme.layout.iconLg} color="#fff" />
                </LinearGradient>
                <Text style={[styles.centerLabel, active && styles.labelActive]}>{tab.label}</Text>
              </Pressable>
            );
          }
          return (
            <Pressable key={tab.name} style={styles.tab} onPress={() => router.push(tab.href as never)}>
              <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
                <Ionicons
                  name={tab.icon}
                  size={theme.layout.iconMd}
                  color={active ? theme.colors.primary : theme.colors.tabInactive}
                />
              </View>
              <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const FAB = RS(56);

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xxl,
    paddingVertical: RS(10),
    paddingHorizontal: RS(6),
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.lg,
  },
  tab: { flex: 1, alignItems: 'center' },
  iconWrap: { padding: RS(6), borderRadius: theme.radius.md },
  iconWrapActive: { backgroundColor: theme.colors.successSoft },
  label: { fontSize: RF(10), fontWeight: '600', color: theme.colors.tabInactive, marginTop: RS(2) },
  labelActive: { color: theme.colors.primary },
  centerWrap: { flex: 1, alignItems: 'center', marginTop: RV(-28) },
  fab: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.glow,
  },
  centerLabel: { fontSize: RF(10), fontWeight: '600', color: theme.colors.tabInactive, marginTop: RS(4) },
});
