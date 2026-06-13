import { Ionicons } from '@expo/vector-icons';
import { type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../navigation/BackButton';
import { useHardwareBackHandler, useAppBack } from '../../navigation/useAppBack';
import { RS } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  backFallbackHref?: Href;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  large?: boolean;
  light?: boolean;
  safeTop?: boolean;
};

const BTN = RS(42);

export function AppHeader({
  title,
  subtitle,
  showBack,
  backFallbackHref,
  rightIcon,
  onRightPress,
  large,
  light,
  safeTop = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const goBack = useAppBack(backFallbackHref);
  useHardwareBackHandler(!!showBack, goBack);

  const textColor = light ? theme.colors.textInverse : theme.colors.text;
  const subColor = light ? 'rgba(255,255,255,0.85)' : theme.colors.textSecondary;

  return (
    <View style={[styles.wrap, safeTop && { paddingTop: insets.top > 0 ? RS(4) : 0 }]}>
      <View style={styles.top}>
        {showBack ? (
          <BackButton fallbackHref={backFallbackHref} light={light} onPress={goBack} />
        ) : (
          <View style={styles.spacer} />
        )}
        {rightIcon ? (
          <Pressable style={[styles.iconBtn, light && styles.iconBtnLight]} onPress={onRightPress}>
            <Ionicons name={rightIcon} size={theme.layout.iconMd} color={light ? '#fff' : theme.colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>
      {title ? (
        <Text style={[large ? styles.titleLarge : styles.title, { color: textColor }]}>{title}</Text>
      ) : null}
      {subtitle ? <Text style={[styles.sub, { color: subColor }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.lg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  iconBtn: {
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primary + '22',
    ...theme.shadow.sm,
  },
  iconBtnLight: { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.35)' },
  spacer: { width: BTN },
  title: { ...theme.typography.h1, color: theme.colors.text },
  titleLarge: { ...theme.typography.hero, color: theme.colors.text },
  sub: { ...theme.typography.body, marginTop: RS(4) },
});
