import { scale, verticalScale, moderateScale } from 'react-native-size-matters';

export { scale, verticalScale, moderateScale };

/** Responsive font size (RFValue-style via moderateScale) */
export function RF(size: number, factor = 0.35) {
  return moderateScale(size, factor);
}

/** Horizontal scale shorthand */
export function RS(size: number) {
  return scale(size);
}

/** Vertical scale shorthand */
export function RV(size: number) {
  return verticalScale(size);
}

/** Base tab bar content height (excluding safe area inset) */
export const TAB_BAR_BASE_HEIGHT = verticalScale(58);

/** FAB center button overhang above the tab bar row */
export const TAB_BAR_FAB_OVERHANG = verticalScale(28);

/** Default stack screen bottom padding */
export const STACK_BOTTOM_PAD = verticalScale(24);

/** Scroll padding so content clears the floating tab bar + home indicator */
export function getTabBarScrollPadding(bottomInset: number) {
  return (
    TAB_BAR_BASE_HEIGHT +
    TAB_BAR_FAB_OVERHANG +
    Math.max(bottomInset, scale(8)) +
    scale(12)
  );
}
