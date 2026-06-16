import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { DietFoodItem } from '../services/api';
import {
  getMealYoutubeSearchUrl,
  hasVerifiedMealVideo,
  isMealMediaMissing,
  isVerifiedMealMedia,
  mealMediaLabel,
  resolveMealImage,
} from '../utils/mealMediaHelpers';
import { openYoutubeUrl, recipeVideoHtml, resolveYouTubeVideoId, toYouTubeEmbedUrl } from '../utils/youtube';
import { PremiumImage } from './premium/PremiumImage';
import { RF, RS } from '../theme/responsive';
import { theme } from '../theme';

type Props = {
  visible: boolean;
  item: DietFoodItem | null;
  onClose: () => void;
  onWatchTutorial?: (item: DietFoodItem) => void;
};

function resolveName(item: DietFoodItem) {
  return String(item.name || item.food || 'Dish').trim();
}

export function RecipeModal({ visible, item, onClose, onWatchTutorial }: Props) {
  if (!item) return null;

  const name = resolveName(item);
  const steps = item.instructions?.length ? item.instructions : item.recipeSteps ?? [];
  const youtubeUrl = item.youtubeUrl || item.recipeVideoUrl || null;
  const resolvedVideoId = resolveYouTubeVideoId(item.youtubeVideoId, item.youtubeUrl, item.recipeVideoUrl);
  const embedUrl = item.recipeEmbedUrl || toYouTubeEmbedUrl(youtubeUrl) || toYouTubeEmbedUrl(resolvedVideoId);
  const imageUri = resolveMealImage(item);
  const mediaMissing = isMealMediaMissing(item);
  const verifiedVideo = hasVerifiedMealVideo(item);
  const youtubeSearchUrl = getMealYoutubeSearchUrl(item);

  const openTutorial = () => {
    if (onWatchTutorial) onWatchTutorial(item);
  };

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
          <Pressable onPress={onClose} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {mediaMissing || !imageUri ? (
            <View style={styles.mediaPlaceholder}>
              <Ionicons name="image-outline" size={36} color={theme.colors.textMuted} />
              <Text style={styles.mediaPlaceholderText}>Photo unavailable</Text>
            </View>
          ) : (
            <PremiumImage uri={imageUri} style={styles.hero} priority="high" />
          )}
          <Text style={styles.mediaLabel}>{mealMediaLabel(item)}</Text>

          <View style={styles.metaRow}>
            <Text style={styles.meta}>{item.kcal} kcal</Text>
            <Text style={styles.meta}>P {item.protein}g</Text>
            <Text style={styles.meta}>C {item.carbs}g</Text>
            <Text style={styles.meta}>F {item.fat}g</Text>
          </View>

          {isVerifiedMealMedia(item) && item.mealCategory ? (
            <Text style={styles.tag}>{item.mealCategory}</Text>
          ) : null}

          <Text style={styles.sectionTitle}>Cooking instructions</Text>
          {steps.length ? (
            steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>No cooking steps available for this dish.</Text>
          )}

          {embedUrl && verifiedVideo ? (
            <View style={styles.videoBlock}>
              <Text style={styles.sectionTitle}>Cooking video</Text>
              <Text style={styles.videoHint}>Cooking video</Text>
              <View style={styles.videoFrame}>
                <WebView
                  source={{ html: recipeVideoHtml(embedUrl) }}
                  style={styles.webview}
                  allowsFullscreenVideo
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                />
              </View>
            </View>
          ) : null}

          <View style={styles.actions}>
            {verifiedVideo ? (
              <Pressable style={styles.youtubeBtn} onPress={openTutorial}>
                <Ionicons name="logo-youtube" size={18} color="#fff" />
                <Text style={styles.youtubeBtnText}>Open full-screen tutorial</Text>
              </Pressable>
            ) : youtubeSearchUrl ? (
              <Pressable style={styles.searchBtn} onPress={openYoutubeSearch}>
                <Ionicons name="logo-youtube" size={18} color="#fff" />
                <Text style={styles.youtubeBtnText}>Search recipe on YouTube</Text>
              </Pressable>
            ) : null}
          </View>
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
  closeBtn: { marginLeft: RS(8) },
  body: { padding: theme.spacing.lg, paddingBottom: RS(40) },
  hero: { width: '100%', height: RS(220), borderRadius: theme.radius.xl, marginBottom: theme.spacing.sm },
  mediaPlaceholder: {
    width: '100%',
    height: RS(220),
    borderRadius: theme.radius.xl,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.backgroundAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(10),
  },
  mediaPlaceholderText: {
    fontSize: RF(13),
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  mediaLabel: {
    fontSize: RF(12),
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: theme.spacing.md,
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: RS(10), marginBottom: RS(8) },
  meta: { fontSize: RF(13), fontWeight: '700', color: theme.colors.textSecondary },
  tag: { fontSize: RF(12), color: theme.colors.textMuted, marginBottom: RS(12) },
  sectionTitle: { fontSize: RF(16), fontWeight: '800', color: theme.colors.text, marginTop: RS(8), marginBottom: RS(12) },
  stepRow: { flexDirection: 'row', gap: RS(10), marginBottom: RS(10), alignItems: 'flex-start' },
  stepNum: {
    width: RS(26),
    height: RS(26),
    borderRadius: RS(13),
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { color: '#fff', fontWeight: '800', fontSize: RF(12) },
  stepText: { flex: 1, fontSize: RF(14), lineHeight: RF(21), color: theme.colors.textSecondary },
  empty: { fontSize: RF(14), color: theme.colors.textMuted, lineHeight: RF(20) },
  videoBlock: { marginTop: RS(8) },
  videoHint: { fontSize: RF(11), color: theme.colors.textMuted, marginBottom: RS(8), fontWeight: '600' },
  videoFrame: {
    height: RS(220),
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
  },
  webview: { flex: 1 },
  actions: { marginTop: RS(20), gap: RS(12) },
  youtubeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(8),
    backgroundColor: '#c4302b',
    paddingVertical: RS(14),
    borderRadius: theme.radius.lg,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(8),
    backgroundColor: theme.colors.textSecondary,
    paddingVertical: RS(14),
    borderRadius: theme.radius.lg,
  },
  youtubeBtnText: { color: '#fff', fontWeight: '800', fontSize: RF(14) },
});
