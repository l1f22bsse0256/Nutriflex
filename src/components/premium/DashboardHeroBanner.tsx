import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { PREMIUM_IMAGES } from '../../data/premiumImages';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';
import { PremiumImage } from './PremiumImage';

type Props = {
  greeting: string;
  name: string;
  children: ReactNode;
  avatar?: ReactNode;
};

export function DashboardHeroBanner({ greeting, name, children, avatar }: Props) {
  const { heroHeight, wp } = useResponsiveLayout();

  return (
    <MotiView
      from={{ opacity: 0, translateY: RS(24) }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 18 }}
      style={[styles.wrap, { minHeight: heroHeight }]}
    >
      <PremiumImage uri={PREMIUM_IMAGES.homeHero} style={styles.bg} priority="high" />
      <PremiumImage uri={PREMIUM_IMAGES.homeFitness} style={[styles.bgSecondary, { width: wp(34), height: wp(34) }]} />
      <LinearGradient
        colors={['rgba(15,118,110,0.72)', 'rgba(13,148,136,0.88)', 'rgba(20,184,166,0.95)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.top}>
          <View style={styles.titleCol}>
            <Text style={styles.greet}>{greeting}</Text>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
          </View>
          {avatar}
        </View>
        {children}
      </View>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing.sm,
    borderRadius: theme.radius.xxl,
    overflow: 'hidden',
    width: '100%',
    alignSelf: 'stretch',
    ...theme.shadow.lg,
  },
  bg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  bgSecondary: {
    position: 'absolute',
    right: RS(-20),
    bottom: RS(-10),
    borderRadius: 999,
    opacity: 0.35,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  content: { padding: theme.spacing.xl, flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.sm },
  titleCol: { flex: 1 },
  greet: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  name: { fontSize: RF(26), fontWeight: '800', color: '#fff', marginTop: RS(2) },
});
