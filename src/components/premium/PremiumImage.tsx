import { Image as ExpoImage, type ImageContentFit } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { SkeletonBox } from './SkeletonBox';
import { getPremiumImageSkeletonSize, getPremiumImageWrapStyle } from './premiumImageLayout';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';

const DEFAULT_FALLBACK_URI =
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80';

type Props = {
  uri: string;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch';
  priority?: 'low' | 'normal' | 'high';
  fallbackUri?: string;
  maxRetries?: number;
  transition?: number;
  showRetry?: boolean;
};

/** Expo Go + web + dev builds — uses expo-image with skeleton, retry, and fallback. */
export function PremiumImage({
  uri,
  style,
  containerStyle,
  resizeMode = 'cover',
  priority = 'normal',
  fallbackUri,
  maxRetries = 2,
  transition = 300,
  showRetry = true,
}: Props) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [activeUri, setActiveUri] = useState(() => sanitizeUri(uri));

  const flat = StyleSheet.flatten(style) ?? {};
  const wrapStyle = getPremiumImageWrapStyle(flat);
  const { width: numericW, height: numericH } = getPremiumImageSkeletonSize(flat);
  const showSkeleton = !loaded && !failed && typeof numericW === 'number' && typeof numericH === 'number';

  useEffect(() => {
    setActiveUri(sanitizeUri(uri));
    setLoaded(false);
    setFailed(false);
    setRetryCount(0);
  }, [uri]);

  const contentFit: ImageContentFit =
    resizeMode === 'contain' ? 'contain' : resizeMode === 'stretch' ? 'fill' : 'cover';

  const handleError = useCallback(() => {
    if (retryCount < maxRetries) {
      setRetryCount((c) => c + 1);
      setLoaded(false);
      setActiveUri(`${sanitizeUri(uri)}${uri.includes('?') ? '&' : '?'}retry=${retryCount + 1}`);
      return;
    }
    const next = fallbackUri ? sanitizeUri(fallbackUri) : DEFAULT_FALLBACK_URI;
    if (activeUri !== next) {
      setActiveUri(next);
      setRetryCount(0);
      setLoaded(false);
      return;
    }
    setFailed(true);
    setLoaded(true);
  }, [activeUri, fallbackUri, maxRetries, retryCount, uri]);

  const retry = () => {
    setFailed(false);
    setLoaded(false);
    setRetryCount(0);
    setActiveUri(sanitizeUri(uri));
  };

  return (
    <View style={[styles.wrap, wrapStyle, containerStyle]}>
      {showSkeleton ? (
        <SkeletonBox width={numericW} height={numericH} borderRadius={(flat.borderRadius as number) ?? 0} />
      ) : null}
      {!failed ? (
        <ExpoImage
          source={{ uri: activeUri }}
          style={StyleSheet.absoluteFillObject}
          contentFit={contentFit}
          cachePolicy="memory-disk"
          priority={priority}
          transition={transition}
          recyclingKey={activeUri}
          onLoad={() => {
            setLoaded(true);
            setFailed(false);
          }}
          onError={handleError}
        />
      ) : (
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>Image unavailable</Text>
          {showRetry ? (
            <Pressable style={styles.retryBtn} onPress={retry}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

function sanitizeUri(value: string | undefined | null): string {
  const trimmed = String(value || '').trim();
  if (!trimmed) return DEFAULT_FALLBACK_URI;
  if (trimmed.startsWith('http://')) return `https://${trimmed.slice(7)}`;
  return trimmed;
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#E2E8F0' },
  errorWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.backgroundAlt,
    padding: RS(8),
  },
  errorText: { fontSize: RF(11), color: theme.colors.textMuted, marginBottom: RS(6) },
  retryBtn: {
    paddingHorizontal: RS(10),
    paddingVertical: RS(6),
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.primary,
  },
  retryText: { color: '#fff', fontSize: RF(11), fontWeight: '700' },
});
