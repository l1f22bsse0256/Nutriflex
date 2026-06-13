import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type Props = {
  imageUris: string[];
  title: string;
};

export function ExerciseIllustrationPlayer({ imageUris, title }: Props) {
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const uris = imageUris.length > 0 ? imageUris : [];

  useEffect(() => {
    setIndex(0);
    setLoading(true);
  }, [imageUris.join('|')]);

  useEffect(() => {
    if (uris.length <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % uris.length), 2200);
    return () => clearInterval(t);
  }, [uris.length]);

  const uri = uris[index] ?? uris[0];

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Ionicons name="body-outline" size={18} color={theme.colors.primary} />
        <Text style={styles.label}>Exercise-specific form guide · {title}</Text>
      </View>
      <View style={styles.frame}>
        {loading ? (
          <View style={styles.buffer}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        ) : null}
        {uri ? (
          <Image
            source={{ uri }}
            style={styles.image}
            resizeMode="contain"
            onLoadEnd={() => setLoading(false)}
            onError={() => setLoading(false)}
          />
        ) : (
          <View style={styles.buffer}>
            <Ionicons name="image-outline" size={40} color="#94a3b8" />
          </View>
        )}
        {uris.length > 1 ? (
          <View style={styles.stepBadge}>
            <Text style={styles.stepText}>
              Step {index + 1}/{uris.length}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.hint}>Official illustration for this movement (wger.de)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: theme.spacing.md },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  label: { flex: 1, fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary },
  frame: {
    height: 240,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    ...theme.shadow.md,
  },
  image: { width: '100%', height: '100%' },
  buffer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
  },
  stepBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  stepText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  hint: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '500',
  },
});
