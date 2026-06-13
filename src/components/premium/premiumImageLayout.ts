import type { ImageStyle, ViewStyle } from 'react-native';

/** Map image layout props onto the PremiumImage wrapper (absolute fill, etc.) */
export function getPremiumImageWrapStyle(flat: ImageStyle): ViewStyle {
  const absolute =
    flat.position === 'absolute' ||
    flat.top != null ||
    flat.left != null ||
    flat.right != null ||
    flat.bottom != null;

  if (absolute) {
    return {
      position: flat.position ?? 'absolute',
      top: flat.top ?? 0,
      left: flat.left ?? 0,
      right: flat.right ?? 0,
      bottom: flat.bottom ?? 0,
      width: typeof flat.width === 'number' ? flat.width : '100%',
      height: typeof flat.height === 'number' ? flat.height : '100%',
      borderRadius: flat.borderRadius,
      opacity: flat.opacity,
    };
  }

  return {
    width: flat.width ?? '100%',
    height: flat.height ?? 200,
    minHeight: typeof flat.height === 'number' ? flat.height : undefined,
    borderRadius: flat.borderRadius,
    alignSelf: flat.width === '100%' ? 'stretch' : undefined,
  };
}

export function getPremiumImageSkeletonSize(flat: ImageStyle) {
  const w = flat.width;
  const h = flat.height;
  return {
    width: typeof w === 'number' ? w : undefined,
    height: typeof h === 'number' ? h : undefined,
  };
}
