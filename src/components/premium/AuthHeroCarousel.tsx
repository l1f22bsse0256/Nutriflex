import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { PREMIUM_IMAGES } from '../../data/premiumImages';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';
import { PremiumImage } from './PremiumImage';

type Slide = { uri: string; title: string; subtitle: string };

export function AuthHeroCarousel({ slides = PREMIUM_IMAGES.authCarousel }: { slides?: readonly Slide[] }) {
  const [index, setIndex] = useState(0);
  const { authHeroHeight } = useResponsiveLayout();

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4200);
    return () => clearInterval(t);
  }, [slides.length]);

  const slide = slides[index];

  return (
    <View style={[styles.wrap, { height: authHeroHeight }]}>
      {slides.map((s, i) => (
        <MotiView
          key={s.uri}
          animate={{ opacity: i === index ? 1 : 0, translateX: (i - index) * RS(12) }}
          transition={{ type: 'timing', duration: 550 }}
          style={[StyleSheet.absoluteFill, styles.slideLayer, i !== index && styles.hidden]}
        >
          <PremiumImage uri={s.uri} style={styles.image} priority="high" />
        </MotiView>
      ))}
      <LinearGradient colors={['transparent', 'rgba(15,118,110,0.55)', 'rgba(15,118,110,0.92)']} style={styles.overlay}>
        <MotiView
          key={slide.title}
          from={{ opacity: 0, translateY: RS(16) }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 500 }}
        >
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.sub}>{slide.subtitle}</Text>
        </MotiView>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: theme.radius.xxl,
    overflow: 'hidden',
    alignSelf: 'center',
    width: '100%',
    maxWidth: '100%',
    ...theme.shadow.lg,
  },
  slideLayer: { borderRadius: theme.radius.xxl },
  hidden: { pointerEvents: 'none' },
  image: { width: '100%', height: '100%', borderRadius: theme.radius.xxl },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: theme.spacing.lg,
  },
  title: { fontSize: RF(22), fontWeight: '800', color: '#fff' },
  sub: { fontSize: RF(13), color: 'rgba(255,255,255,0.92)', marginTop: RS(6), lineHeight: RF(19) },
  dots: { flexDirection: 'row', gap: RS(6), marginTop: RS(14) },
  dot: { width: RS(6), height: RS(6), borderRadius: RS(3), backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: RS(22), backgroundColor: '#fff' },
});
