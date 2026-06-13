import { useMemo } from 'react';
import { useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RF, RS, RV, STACK_BOTTOM_PAD, getTabBarScrollPadding, scale, verticalScale } from '../theme/responsive';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isTablet = width >= 768;
    const isSmallPhone = width <= 375;
    const isLargePhone = width >= 428;

    const wp = (percent: number) => (width * percent) / 100;
    const hp = (percent: number) => (height * percent) / 100;

    const horizontalPad = isTablet ? RS(24) : RS(16);
    const tabBarOffset = getTabBarScrollPadding(insets.bottom);
    const contentMaxWidth = isTablet ? Math.min(width * 0.92, 720) : width;
    const heroHeight = isSmallPhone
      ? Math.min(hp(24), RV(220))
      : Math.min(hp(28), RV(260));
    const authHeroHeight = Math.min(wp(55), RV(220));
    const mealImageSize = Math.min(wp(24), RS(96));
    const exerciseThumbSize = Math.min(wp(16), RS(64));

    return {
      width,
      height,
      insets,
      wp,
      hp,
      isTablet,
      isSmallPhone,
      isLargePhone,
      horizontalPad,
      tabBarOffset,
      contentMaxWidth,
      heroHeight,
      authHeroHeight,
      mealImageSize,
      exerciseThumbSize,
      scale,
      verticalScale,
      RF,
      RS,
      RV,
    };
  }, [width, height, insets.bottom, insets.top, insets.left, insets.right]);
}

/** Scroll content padding — use on ScrollView contentContainerStyle */
export function useScrollContentStyle(
  options: { withTabBar?: boolean; extra?: ViewStyle } = {},
): ViewStyle {
  const { horizontalPad, tabBarOffset } = useResponsiveLayout();
  const { withTabBar = false, extra } = options;
  return {
    paddingHorizontal: horizontalPad,
    paddingBottom: withTabBar ? tabBarOffset : STACK_BOTTOM_PAD,
    ...extra,
  };
}
