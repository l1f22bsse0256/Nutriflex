import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import { WebView } from 'react-native-webview';
import { youtubeEmbedUrl } from '../data/exerciseYouTube';
import { openYoutubeUrl } from '../utils/youtube';
import { theme } from '../theme';
import { RF, RS } from '../theme/responsive';

type Props = {
  videoIds: string[];
  title: string;
  onAllFailed?: () => void;
};

export function ExerciseYouTubePlayer({ videoIds, title, onAllFailed }: Props) {
  const ids = useMemo(() => videoIds.filter(Boolean), [videoIds]);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<'iframe' | 'webview'>('iframe');
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [userStarted, setUserStarted] = useState(false);

  const videoId = ids[index] ?? ids[0];

  useEffect(() => {
    setIndex(0);
    setMode('iframe');
    setPlaying(false);
    setReady(false);
    setError(false);
    setUserStarted(false);
  }, [ids.join('|')]);

  useEffect(() => {
    if (!userStarted || ready || error || !videoId) return;
    const timeout = setTimeout(() => {
      if (mode === 'iframe') {
        setMode('webview');
        setPlaying(true);
        setReady(false);
        return;
      }
      if (index < ids.length - 1) {
        setIndex((i) => i + 1);
        setMode('iframe');
        setReady(false);
        setPlaying(false);
        return;
      }
      setError(true);
      onAllFailed?.();
    }, 12000);
    return () => clearTimeout(timeout);
  }, [userStarted, ready, error, videoId, mode, index, ids.length, onAllFailed]);

  const openExternal = useCallback(() => {
    if (videoId) void openYoutubeUrl(`https://www.youtube.com/watch?v=${videoId}`);
  }, [videoId]);

  const startPlayback = useCallback(() => {
    setUserStarted(true);
    setPlaying(true);
    setError(false);
  }, []);

  const tryNext = useCallback(() => {
    if (index < ids.length - 1) {
      setIndex((i) => i + 1);
      setMode('iframe');
      setError(false);
      setReady(false);
      setPlaying(false);
      setUserStarted(false);
      return;
    }
    if (mode === 'iframe') {
      setMode('webview');
      setError(false);
      setReady(false);
      setUserStarted(true);
      setPlaying(true);
      return;
    }
    setError(true);
    onAllFailed?.();
  }, [index, ids.length, mode, onAllFailed]);

  const onStateChange = useCallback((state: string) => {
    if (state === 'ended') setPlaying(false);
    if (state === 'playing') {
      setError(false);
      setReady(true);
    }
  }, []);

  if (!videoId) {
    return null;
  }

  const embedHtml = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
<style>*{margin:0;padding:0}body{background:#0f172a}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head>
<body><iframe src="${youtubeEmbedUrl(videoId)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen playsinline></iframe></body></html>`;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Ionicons name="videocam" size={18} color={theme.colors.primary} />
        <Text style={styles.label}>Exercise video · {title}</Text>
      </View>
      <View style={styles.playerBox}>
        {!userStarted && !error ? (
          <Pressable style={styles.tapToPlay} onPress={startPlayback}>
            <Ionicons name="play-circle" size={56} color="#fff" />
            <Text style={styles.tapToPlayText}>Tap to play</Text>
          </Pressable>
        ) : null}
        {userStarted && !ready && !error ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading video…</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.loading}>
            <Ionicons name="alert-circle-outline" size={32} color="#f87171" />
            <Text style={styles.loadingText}>Could not load video</Text>
            <Pressable style={styles.retryBtn} onPress={openExternal}>
              <Text style={styles.retryText}>Open in YouTube</Text>
            </Pressable>
            <Pressable style={styles.altBtn} onPress={tryNext}>
              <Text style={styles.altBtnText}>Try another video</Text>
            </Pressable>
          </View>
        ) : userStarted ? (
          mode === 'webview' ? (
            <WebView
              key={`wv-${videoId}`}
              source={{ html: embedHtml }}
              style={styles.webview}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              onLoad={() => setReady(true)}
              onError={tryNext}
            />
          ) : (
            <YoutubePlayer
              key={`yt-${videoId}`}
              height={RS(240)}
              videoId={videoId}
              play={playing}
              onReady={() => setReady(true)}
              onChangeState={onStateChange}
              onError={tryNext}
              webViewProps={{
                androidLayerType: 'hardware',
                allowsInlineMediaPlayback: true,
                mediaPlaybackRequiresUserAction: false,
              }}
              initialPlayerParams={{
                preventFullScreen: false,
                modestbranding: true,
                rel: false,
              }}
            />
          )
        ) : null}
      </View>
      {userStarted && ready && !error ? (
        <Pressable style={styles.openBtn} onPress={openExternal}>
          <Ionicons name="logo-youtube" size={18} color={theme.colors.primary} />
          <Text style={styles.openBtnText}>Open in YouTube app</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  label: { flex: 1, fontSize: RF(13), fontWeight: '700', color: theme.colors.textSecondary },
  playerBox: {
    minHeight: RS(240),
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    ...theme.shadow.md,
  },
  webview: { flex: 1, minHeight: RS(240), backgroundColor: '#0f172a' },
  tapToPlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(10),
    backgroundColor: '#0f172a',
  },
  tapToPlayText: { color: '#e2e8f0', fontWeight: '700', fontSize: RF(14) },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(10),
    zIndex: 2,
    backgroundColor: '#0f172a',
  },
  loadingText: { color: '#94a3b8', fontWeight: '600', fontSize: RF(13) },
  retryBtn: {
    marginTop: RS(8),
    paddingHorizontal: RS(16),
    paddingVertical: RS(8),
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  altBtn: { marginTop: RS(6), paddingVertical: RS(6) },
  altBtnText: { color: '#94a3b8', fontWeight: '600', fontSize: RF(12) },
  openBtn: {
    marginTop: RS(10),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  openBtnText: { color: theme.colors.primary, fontWeight: '700', fontSize: RF(12) },
});
