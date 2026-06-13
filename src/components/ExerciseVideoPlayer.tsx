import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { VideoSource } from '../data/exerciseVideos';
import { theme } from '../theme';

type Props = {
  videoSource: VideoSource;
  title: string;
  onPlaybackError?: () => void;
};

function BundledVideoPlayer({
  source,
  title,
  onPlaybackError,
}: {
  source: VideoSource;
  title: string;
  onPlaybackError?: () => void;
}) {
  const [loadError, setLoadError] = useState(false);
  const [buffering, setBuffering] = useState(true);

  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    setLoadError(false);
    setBuffering(true);
    const t = setTimeout(() => {
      try {
        player.play();
      } catch {
        /* ignore */
      }
    }, 200);
    return () => clearTimeout(t);
  }, [source, player]);

  useEffect(() => {
    const statusSub = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'readyToPlay') {
        setBuffering(false);
        setLoadError(false);
      }
      if (status === 'loading') setBuffering(true);
      if (status === 'error' || error) {
        setLoadError(true);
        setBuffering(false);
        onPlaybackError?.();
      }
    });
    const loadSub = player.addListener('sourceLoad', () => {
      setBuffering(false);
      setLoadError(false);
    });
    const playingSub = player.addListener('playingChange', ({ isPlaying }) => {
      if (isPlaying) setBuffering(false);
    });
    return () => {
      statusSub.remove();
      loadSub.remove();
      playingSub.remove();
    };
  }, [player]);

  if (loadError) {
    return (
      <View style={styles.fallback}>
        <Ionicons name="fitness" size={48} color={theme.colors.primary} />
        <Text style={styles.fallbackTitle}>Could not play demo</Text>
        <Text style={styles.fallbackSub}>Tap retry — video is bundled in the app</Text>
        <Pressable
          style={styles.retryBtn}
          onPress={() => {
            setLoadError(false);
            setBuffering(true);
            player.replace(source);
            player.play();
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <VideoView
        style={styles.video}
        player={player}
        contentFit="cover"
        nativeControls
        allowsFullscreen
        allowsPictureInPicture={false}
      />
      {buffering ? (
        <View style={styles.buffer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.bufferText}>Loading demo…</Text>
        </View>
      ) : null}
    </>
  );
}

export function ExerciseVideoPlayer({ videoSource, title, onPlaybackError }: Props) {
  const playerKey = typeof videoSource === 'number' ? `asset-${videoSource}` : videoSource;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Ionicons name="videocam" size={18} color={theme.colors.primary} />
        <Text style={styles.label}>In-app demonstration · {title}</Text>
      </View>

      <View style={styles.playerBox}>
        <BundledVideoPlayer
          key={playerKey}
          source={videoSource}
          title={title}
          onPlaybackError={onPlaybackError}
        />
      </View>

      <View style={styles.hintRow}>
        <Ionicons name="phone-portrait-outline" size={14} color={theme.colors.textMuted} />
        <Text style={styles.hint}>Bundled demo — plays inside NutriFlex (no internet needed)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  label: { flex: 1, fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary },
  playerBox: {
    height: 240,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    ...theme.shadow.md,
  },
  video: { width: '100%', height: '100%' },
  buffer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  bufferText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  fallbackTitle: { color: '#fff', fontWeight: '800', fontSize: 16, marginTop: 12 },
  fallbackSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 6, textAlign: 'center' },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, justifyContent: 'center' },
  hint: { fontSize: 12, color: theme.colors.textMuted, fontWeight: '500' },
});
