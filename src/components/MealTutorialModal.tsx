import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DietFoodItem } from '../services/api';
import {
  getMealYoutubeSearchUrl,
  hasVerifiedMealVideo,
  mealMediaLabel,
  resolveMealImage,
} from '../utils/mealMediaHelpers';
import { openYoutubeUrl, resolveYouTubeVideoId } from '../utils/youtube';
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
  const youtubeId = resolveYouTubeVideoId(item.youtubeVideoId, item.youtubeUrl, item.recipeVideoUrl);
  const verified = hasVerifiedMealVideo(item);
  const youtubeSearchUrl = getMealYoutubeSearchUrl(item);

  const openYoutubeSearch = () => {
    if (youtubeSearchUrl) void openYoutubeUrl(youtubeSearchUrl);
  };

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
          {poster ? (
            <PremiumImage uri={poster} style={styles.poster} priority="high" fallbackUri={undefined} />
          ) : (
            <View style={[styles.poster, styles.posterPlaceholder]}>
              <Ionicons name="restaurant-outline" size={40} color={theme.colors.textMuted} />
              <Text style={styles.posterPlaceholderText}>Photo unavailable</Text>
            </View>
          )}
          <Text style={styles.mediaLabel}>{mealMediaLabel(item)}</Text>
          {verified && youtubeId ? (
            <>
              <View style={styles.badgeRow}>
                <Ionicons name="play-circle" size={16} color={theme.colors.primary} />
                <Text style={styles.badgeText}>Cooking tutorial</Text>
              </View>
              <ExerciseYouTubePlayer videoIds={[youtubeId]} title={name} />
            </>
          ) : (
            <View style={styles.noVideo}>
              <Ionicons name="logo-youtube" size={28} color="#c4302b" />
              <Text style={styles.noVideoTitle}>Video unavailable</Text>
              <Text style={styles.noVideoSub}>
                We could not load a cooking video for this dish. Try searching YouTube for a tutorial.
              </Text>
              {youtubeSearchUrl ? (
                <Pressable style={styles.searchBtn} onPress={openYoutubeSearch}>
                  <Ionicons name="search" size={18} color="#fff" />
                  <Text style={styles.searchBtnText}>Search recipe on YouTube</Text>
                </Pressable>
              ) : null}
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
    marginBottom: theme.spacing.sm,
  },
  posterPlaceholder: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  posterPlaceholderText: {
    fontSize: RF(12),
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  mediaLabel: {
    fontSize: RF(12),
    fontWeight: '700',
    color: theme.colors.primary,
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
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RS(8),
    marginTop: RS(16),
    backgroundColor: '#c4302b',
    paddingHorizontal: RS(16),
    paddingVertical: RS(12),
    borderRadius: theme.radius.lg,
  },
  searchBtnText: { color: '#fff', fontWeight: '800', fontSize: RF(14) },
});
