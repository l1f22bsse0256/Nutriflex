import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { VideoSource } from '../data/exerciseVideos';
import { getExerciseGuide } from '../data/exerciseGuides';
import { resolveExerciseImage } from '../utils/exerciseMediaHelpers';
import { resolveExerciseYouTubeId, resolveExerciseYouTubeIds } from '../utils/exerciseYouTubeLookup';
import { theme } from '../theme';
import { PremiumImage } from './premium/PremiumImage';
import { ExerciseVideoPlayer } from './ExerciseVideoPlayer';
import { ExerciseYouTubePlayer } from './ExerciseYouTubePlayer';
import { RF, RS } from '../theme/responsive';

type Props = {
  exerciseName: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  youtubeVideoId?: string | null;
  instructions?: string[];
  fallbackVideo: VideoSource;
  fallbackTitle: string;
  showHeroImage?: boolean;
};

type PlayerMode = 'youtube' | 'bundled' | 'none';

function pickInitialMode(youtubeId: string | null, bundledFallback?: VideoSource): PlayerMode {
  if (youtubeId) return 'youtube';
  if (bundledFallback) return 'bundled';
  return 'none';
}

export function ExerciseDemo({
  exerciseName,
  imageUrl,
  thumbnailUrl,
  videoUrl,
  youtubeUrl,
  youtubeVideoId,
  instructions = [],
  fallbackVideo,
  fallbackTitle,
  showHeroImage = true,
}: Props) {
  const youtubeId = useMemo(
    () => resolveExerciseYouTubeId(exerciseName, youtubeUrl ?? videoUrl, youtubeVideoId),
    [exerciseName, youtubeUrl, videoUrl, youtubeVideoId],
  );
  const youtubeIds = useMemo(
    () => resolveExerciseYouTubeIds(exerciseName, youtubeUrl, youtubeVideoId, videoUrl),
    [exerciseName, youtubeUrl, youtubeVideoId, videoUrl],
  );
  const guide = useMemo(() => getExerciseGuide(exerciseName), [exerciseName]);
  const bundledFallback = guide.videoSource ?? fallbackVideo;
  const steps = instructions.length ? instructions : guide.cues;

  const poseImage = useMemo(
    () => resolveExerciseImage(exerciseName, imageUrl, thumbnailUrl, youtubeId),
    [exerciseName, imageUrl, thumbnailUrl, youtubeId],
  );

  const initialMode = useMemo(
    () => pickInitialMode(youtubeId, bundledFallback),
    [youtubeId, bundledFallback],
  );

  const [mode, setMode] = useState<PlayerMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [exerciseName, initialMode]);

  const onYoutubeFailed = useCallback(() => {
    setMode(bundledFallback ? 'bundled' : 'none');
  }, [bundledFallback]);

  return (
    <View style={styles.wrap}>
      {showHeroImage ? (
        <View style={styles.posterWrap}>
          <PremiumImage uri={poseImage} style={styles.poster} priority="high" />
          <View style={styles.posterBadge}>
            <Ionicons name="body-outline" size={14} color="#fff" />
            <Text style={styles.posterBadgeText}>Preview</Text>
          </View>
        </View>
      ) : null}

      {mode !== 'none' ? (
        <View style={styles.videoBlock}>
          <View style={styles.videoLabelRow}>
            <Ionicons name="videocam" size={18} color={theme.colors.primary} />
            <Text style={styles.videoLabel}>Exercise video</Text>
          </View>
          {mode === 'youtube' && youtubeIds.length ? (
            <ExerciseYouTubePlayer
              key={`yt-${exerciseName}-${youtubeIds.join('-')}`}
              videoIds={youtubeIds}
              title={exerciseName}
              onAllFailed={onYoutubeFailed}
            />
          ) : bundledFallback ? (
            <ExerciseVideoPlayer videoSource={bundledFallback} title={fallbackTitle || exerciseName} />
          ) : null}
        </View>
      ) : null}

      <View style={styles.stepsBox}>
        <Text style={styles.stepsTitle}>Step-by-step instructions</Text>
        {steps.map((step, i) => (
          <View key={i} style={styles.stepRow}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  posterWrap: {
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  poster: {
    width: '100%',
    height: RS(240),
  },
  posterBadge: {
    position: 'absolute',
    left: RS(10),
    bottom: RS(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: RS(10),
    paddingVertical: RS(6),
    borderRadius: theme.radius.full,
  },
  posterBadgeText: { color: '#fff', fontSize: RF(12), fontWeight: '700' },
  videoBlock: { marginBottom: theme.spacing.md },
  videoLabelRow: { flexDirection: 'row', alignItems: 'center', gap: RS(8), marginBottom: RS(8) },
  videoLabel: { fontSize: RF(14), fontWeight: '800', color: theme.colors.text },
  stepsBox: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  stepsTitle: { fontSize: RF(15), fontWeight: '800', color: theme.colors.text, marginBottom: RS(12) },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: RS(10), gap: RS(10) },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: RF(14), lineHeight: RF(20), color: theme.colors.textSecondary },
});
