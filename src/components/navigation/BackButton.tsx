import { Ionicons } from '@expo/vector-icons';
import { type Href } from 'expo-router';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useAppBack } from '../../navigation/useAppBack';
import { RS } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  fallbackHref?: Href;
  light?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const BTN = RS(42);

export function BackButton({
  fallbackHref,
  light,
  onPress,
  style,
  accessibilityLabel = 'Go back',
}: Props) {
  const goBack = useAppBack(fallbackHref);

  return (
    <Pressable
      style={[styles.btn, light && styles.btnLight, style]}
      onPress={onPress ?? goBack}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Ionicons
        name="chevron-back"
        size={theme.layout.iconMd}
        color={light ? '#fff' : theme.colors.primaryDark}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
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
  btnLight: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
