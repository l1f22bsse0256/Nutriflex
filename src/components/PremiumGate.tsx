import { Ionicons } from '@expo/vector-icons';
import React, { type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePremium } from '../context/PremiumContext';
import type { PremiumFeatureId } from '../data/premiumPlans';
import { theme } from '../theme';
import { RF, RS } from '../theme/responsive';

export function PremiumBadge({ compact = false }: { compact?: boolean }) {
  const { isPremium, loading } = usePremium();
  if (loading || !isPremium) return null;
  return (
    <View style={[styles.badge, compact && styles.badgeCompact]}>
      <Ionicons name="diamond" size={compact ? 12 : 14} color="#fff" />
      {!compact ? <Text style={styles.badgeText}>Premium</Text> : null}
    </View>
  );
}

export function PremiumGate({
  featureId,
  title,
  children,
}: {
  featureId: PremiumFeatureId;
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { canAccess, isPremium } = usePremium();

  if (canAccess(featureId)) {
    return <>{children}</>;
  }

  return (
    <View style={styles.gate}>
      <Ionicons name="lock-closed" size={28} color={theme.colors.secondary} />
      <Text style={styles.gateTitle}>{title}</Text>
      <Text style={styles.gateSub}>
        {isPremium ? 'Feature unavailable' : 'Upgrade to NutriFlex Premium to unlock this feature.'}
      </Text>
      <Pressable style={styles.upgradeBtn} onPress={() => router.push('/subscription')}>
        <Text style={styles.upgradeText}>Upgrade to Premium</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  badgeCompact: { paddingHorizontal: 6, paddingVertical: 3 },
  badgeText: { color: '#fff', fontWeight: '800', fontSize: RF(11) },
  gate: {
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: RS(8),
  },
  gateTitle: { fontSize: RF(16), fontWeight: '800', color: theme.colors.text, textAlign: 'center' },
  gateSub: {
    fontSize: RF(13),
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: RF(20),
    marginBottom: RS(8),
  },
  upgradeBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
  },
  upgradeText: { color: '#fff', fontWeight: '700', fontSize: RF(14) },
});
