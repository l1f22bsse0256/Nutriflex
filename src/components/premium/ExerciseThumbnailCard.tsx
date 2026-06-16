import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { WorkoutExercise } from '../../services/api';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { resolveExerciseImage, isGenericExerciseImage } from '../../utils/exerciseMediaHelpers';
import { resolveExerciseYouTubeId } from '../../utils/exerciseYouTubeLookup';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';
import { PremiumImage } from './PremiumImage';

type Props = {
  exercise: WorkoutExercise;
  index: number;
  done?: boolean;
  delay?: number;
  onPress: () => void;
};

export function ExerciseThumbnailCard({ exercise, index, done, delay = 0, onPress }: Props) {
  const { exerciseThumbSize } = useResponsiveLayout();
  const youtubeId = resolveExerciseYouTubeId(
    exercise.name,
    exercise.youtubeUrl ?? exercise.videoUrl,
    exercise.youtubeVideoId,
  );
  const imageUri = resolveExerciseImage(
    exercise.name,
    exercise.imageUrl,
    exercise.thumbnailUrl,
    youtubeId,
  );
  const hasBackendImage = Boolean(
    (exercise.imageUrl && !isGenericExerciseImage(exercise.imageUrl)) ||
      (exercise.thumbnailUrl && !isGenericExerciseImage(exercise.thumbnailUrl)),
  );
  const showImage = hasBackendImage || (imageUri && !isGenericExerciseImage(imageUri));
  const hasVideo = Boolean(youtubeId || exercise.videoUrl || exercise.youtubeUrl);
  const muscles = exercise.targetMuscles || exercise.muscles;

  return (
    <MotiView
      from={{ opacity: 0, translateX: -16 }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ type: 'timing', duration: 450, delay }}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, done && styles.done, pressed && styles.pressed]}
      >
        <View style={[styles.thumbWrap, { width: exerciseThumbSize, height: exerciseThumbSize }]}>
          {showImage ? (
            <PremiumImage
              uri={imageUri}
              style={[styles.thumb, { width: exerciseThumbSize, height: exerciseThumbSize }]}
              maxRetries={2}
              fallbackUri={undefined}
            />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder, { width: exerciseThumbSize, height: exerciseThumbSize }]}>
              <Ionicons name="barbell-outline" size={28} color={theme.colors.textMuted} />
            </View>
          )}
          {hasVideo ? (
            <View style={styles.playOverlay}>
              <Ionicons name="play-circle" size={28} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={[styles.num, done && styles.numDone]}>
          {done ? (
            <Ionicons name="checkmark" size={16} color="#fff" />
          ) : (
            <Text style={styles.numText}>{index + 1}</Text>
          )}
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, done && styles.nameDone]} numberOfLines={2}>
            {exercise.name}
          </Text>
          <Text style={styles.meta}>
            {exercise.sets} · {exercise.reps}
          </Text>
          {muscles ? (
            <Text style={styles.muscles} numberOfLines={1}>
              {muscles}
            </Text>
          ) : null}
          <Text style={styles.hint}>
            <Ionicons name="images-outline" size={12} color={theme.colors.primary} /> Pose guide
            {hasVideo ? ' · Video' : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={theme.colors.textMuted} />
      </Pressable>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  done: { backgroundColor: theme.colors.successSoft, borderColor: theme.colors.primary + '30' },
  pressed: { transform: [{ scale: 0.97 }] },
  thumbWrap: { borderRadius: theme.radius.md, marginRight: RS(10), overflow: 'hidden' },
  thumb: { borderRadius: theme.radius.md },
  thumbPlaceholder: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: {
    position: 'absolute',
    left: 6,
    top: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numDone: { backgroundColor: theme.colors.primary },
  numText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  info: { flex: 1, paddingRight: 4, minWidth: 0 },
  name: { fontSize: RF(15), fontWeight: '800', color: theme.colors.text },
  nameDone: { color: theme.colors.primaryDark },
  meta: { fontSize: RF(12), color: theme.colors.textMuted, marginTop: 2 },
  muscles: { fontSize: RF(11), color: theme.colors.primary, marginTop: 3, fontWeight: '600' },
  hint: { fontSize: RF(11), color: theme.colors.primary, marginTop: 4, fontWeight: '600' },
});
