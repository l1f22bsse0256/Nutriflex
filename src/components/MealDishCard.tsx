import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getCountryByCode } from '../data/countries';
import type { DietFoodItem } from '../services/api';
import { hasVerifiedMealVideo, resolveMealImage, resolveMealImageFallback } from '../utils/mealMediaHelpers';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { PremiumImage } from './premium/PremiumImage';
import { RF, RS } from '../theme/responsive';
import { theme } from '../theme';

type Props = {
  item: DietFoodItem;
  countryCode?: string;
  onViewRecipe?: (item: DietFoodItem) => void;
  onWatchTutorial?: (item: DietFoodItem) => void;
};

function resolveFoodName(item: DietFoodItem) {
  return String(item.name || item.food || 'Dish').trim();
}

export function MealDishCard({ item, countryCode, onViewRecipe, onWatchTutorial }: Props) {
  const { mealImageSize, width, isSmallPhone } = useResponsiveLayout();
  const foodName = resolveFoodName(item);
  const country = getCountryByCode(countryCode || item.countryCode || 'PK');
  const countryName = item.countryName || country?.name || 'your country';
  const verifiedPhoto = item.source === 'themealdb' || item.mediaMatched;
  const verifiedVideo = hasVerifiedMealVideo(item);
  const primaryImage = resolveMealImage(item);
  const imageFallback = resolveMealImageFallback(item, primaryImage);

  const stackLayout = width < 420 || isSmallPhone;
  const imageSize = stackLayout ? Math.min(width - RS(32), RS(280)) : Math.min(mealImageSize, RS(100));

  return (
    <View style={styles.card}>
      <View style={[styles.row, stackLayout && styles.rowStack]}>
        <View style={[styles.thumbWrap, { width: imageSize, height: imageSize }]}>
          <PremiumImage
            uri={primaryImage}
            fallbackUri={imageFallback}
            style={[
              styles.image,
              stackLayout ? styles.imageStack : null,
              { width: imageSize, height: imageSize },
            ]}
            priority="normal"
            maxRetries={2}
            transition={0}
          />
          {verifiedVideo ? (
            <View style={styles.playOverlay}>
              <Ionicons name="play-circle" size={28} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={[styles.info, stackLayout && styles.infoStack]}>
          <Text style={styles.foodName} numberOfLines={4} ellipsizeMode="tail">
            {foodName}
          </Text>
          {item.mealArea || item.mealCategory ? (
            <Text style={styles.areaTag} numberOfLines={2}>
              {[item.mealCategory, item.mealArea].filter(Boolean).join(' · ')} · {countryName}
            </Text>
          ) : (
            <Text style={styles.areaTag} numberOfLines={2}>
              {countryName} · {verifiedPhoto ? 'verified photo' : 'personalized photo'}
            </Text>
          )}
          <View style={styles.macroPills}>
            <View style={[styles.pillWrap, { backgroundColor: theme.colors.calories + '18' }]}>
              <Text style={[styles.pill, { color: theme.colors.calories }]}>{item.kcal} kcal</Text>
            </View>
            <View style={[styles.pillWrap, { backgroundColor: theme.colors.protein + '18' }]}>
              <Text style={[styles.pill, { color: theme.colors.protein }]}>P {item.protein}g</Text>
            </View>
            <View style={[styles.pillWrap, { backgroundColor: theme.colors.carbs + '18' }]}>
              <Text style={[styles.pill, { color: theme.colors.carbs }]}>C {item.carbs}g</Text>
            </View>
            <View style={[styles.pillWrap, { backgroundColor: theme.colors.fat + '18' }]}>
              <Text style={[styles.pill, { color: theme.colors.fat }]}>F {item.fat}g</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable style={[styles.actionBtn, styles.recipeBtn]} onPress={() => onViewRecipe?.(item)}>
              <Ionicons name="book-outline" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>View Recipe</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, styles.tutorialBtn, !verifiedVideo && styles.tutorialBtnAlt]}
              onPress={() => onWatchTutorial?.(item)}
            >
              <Ionicons name="logo-youtube" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>
                {verifiedVideo ? 'Watch Tutorial' : 'Recipe steps'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {verifiedVideo ? (
        <Text style={styles.verifiedNote}>
          <Ionicons name="checkmark-circle" size={12} color={theme.colors.primary} /> Original YouTube recipe · in-app
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: RS(12),
    width: '100%',
  },
  rowStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  thumbWrap: {
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    flexShrink: 0,
  },
  image: {
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.backgroundAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  imageStack: {
    alignSelf: 'center',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  infoStack: {
    width: '100%',
    minWidth: 0,
  },
  foodName: {
    fontSize: RF(16),
    fontWeight: '800',
    color: theme.colors.text,
    lineHeight: RF(22),
    flexShrink: 1,
    width: '100%',
  },
  areaTag: {
    fontSize: RF(12),
    color: theme.colors.primary,
    fontWeight: '600',
    marginTop: RS(6),
    lineHeight: RF(17),
    flexShrink: 1,
  },
  macroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RS(6),
    marginTop: RS(10),
    width: '100%',
  },
  pillWrap: {
    borderRadius: theme.radius.sm,
    paddingHorizontal: RS(8),
    paddingVertical: RS(4),
  },
  pill: { fontSize: RF(11), fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: RS(8),
    marginTop: RS(12),
    width: '100%',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: RS(6),
    paddingHorizontal: RS(12),
    paddingVertical: RS(10),
    borderRadius: theme.radius.md,
    flexGrow: 1,
    minWidth: RS(130),
  },
  recipeBtn: {
    backgroundColor: theme.colors.primary,
  },
  tutorialBtn: {
    backgroundColor: '#c4302b',
  },
  tutorialBtnAlt: {
    backgroundColor: theme.colors.textSecondary,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: RF(12),
    fontWeight: '800',
  },
  verifiedNote: {
    marginTop: RS(10),
    fontSize: RF(11),
    color: theme.colors.primary,
    fontWeight: '600',
  },
});
