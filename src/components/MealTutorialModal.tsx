import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DietFoodItem } from '../services/api';
import { hasVerifiedMealVideo, resolveMealImage } from '../utils/mealMediaHelpers';
import { extractYouTubeId } from '../utils/youtube';
import { ExerciseYouTubePlayer } from './ExerciseYouTubePlayer';
import { PremiumImage } from './premium/PremiumImage';
import { RF, RS } from '../theme/responsive';
import { theme } from '../theme';

type Props = {
  visible: boolean;
  item: DietFoodItem | null;
  onClose: () => void;
};

function resolveName(item: DietFoodItem) {
  return String(item.name || item.food || 'Dish').trim();
}

export function MealTutorialModal({ visible, item, onClose }: Props) {
  if (!item) return null;

  const name = resolveName(item);
  const poster = resolveMealImage(item);
  const videoId = extractYouTubeId(item.youtubeUrl || item.recipeVideoUrl);
  const verified = hasVerifiedMealVideo(item);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {name}
          </Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <PremiumImage uri={poster} style={styles.poster} priority="high" />
          {verified && videoId ? (
            <>
              <View style={styles.badgeRow}>
                <Ionicons name="checkmark-circle" size={16} color={theme.colors.primary} />
                <Text style={styles.badgeText}>Original recipe video · plays inside NutriFlex</Text>
              </View>
              <ExerciseYouTubePlayer videoIds={[videoId]} title={name} />
            </>
          ) : (
            <View style={styles.noVideo}>
              <Ionicons name="information-circle-outline" size={28} color={theme.colors.textMuted} />
              <Text style={styles.noVideoTitle}>No verified cooking video</Text>
              <Text style={styles.noVideoSub}>
                This dish uses a personalized photo and recipe steps. Regenerate your week to refresh media from
                TheMealDB when available.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  title: { flex: 1, fontSize: RF(20), fontWeight: '800', color: theme.colors.text, lineHeight: RF(26) },
  body: { padding: theme.spacing.lg, paddingBottom: RS(40) },
  poster: {
    width: '100%',
    height: RS(200),
    borderRadius: theme.radius.xl,
    marginBottom: theme.spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing.sm,
  },
  badgeText: { fontSize: RF(12), fontWeight: '700', color: theme.colors.primary },
  noVideo: {
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  noVideoTitle: { fontSize: RF(16), fontWeight: '800', color: theme.colors.text, marginTop: RS(10) },
  noVideoSub: {
    fontSize: RF(13),
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: RS(8),
    lineHeight: RF(20),
  },
});
