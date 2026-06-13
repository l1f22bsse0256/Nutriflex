import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COUNTRIES, type Country, getCountryByCode } from '../../data/countries';
import { theme } from '../../theme';

type Props = {
  value: string;
  onChange: (country: Country) => void;
};

export function CountryPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = getCountryByCode(value) ?? COUNTRIES.find((c) => c.name === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setOpen(true)}>
        <View style={styles.triggerIcon}>
          <Text style={styles.flag}>{selected?.flag ?? '🌍'}</Text>
        </View>
        <View style={styles.triggerBody}>
          <Text style={styles.triggerLabel}>COUNTRY / CUISINE</Text>
          <Text style={styles.triggerValue}>{selected?.name ?? 'Select your country'}</Text>
          {selected ? (
            <Text style={styles.triggerHint} numberOfLines={1}>
              AI meals tailored to {selected.region} cuisine
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-down" size={22} color={theme.colors.primary} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select country</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12}>
              <Ionicons name="close" size={28} color={theme.colors.text} />
            </Pressable>
          </View>
          <Text style={styles.modalSub}>
            {COUNTRIES.length} countries — meals match local food culture
          </Text>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color={theme.colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search country or region…"
              placeholderTextColor={theme.colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={20} color={theme.colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const active = item.code === selected?.code;
              return (
                <Pressable
                  style={[styles.row, active && styles.rowActive]}
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  <Text style={styles.rowFlag}>{item.flag}</Text>
                  <View style={styles.rowText}>
                    <Text style={[styles.rowName, active && styles.rowNameActive]}>{item.name}</Text>
                    <Text style={styles.rowRegion}>{item.region}</Text>
                  </View>
                  {active ? <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.empty}>No country found for “{query}”</Text>
            }
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.primary + '40',
    ...theme.shadow.md,
    gap: theme.spacing.md,
  },
  triggerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: theme.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flag: { fontSize: 28 },
  triggerBody: { flex: 1 },
  triggerLabel: { ...theme.typography.label, color: theme.colors.primary, marginBottom: 4 },
  triggerValue: { fontSize: 17, fontWeight: '800', color: theme.colors.text },
  triggerHint: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  modal: { flex: 1, backgroundColor: theme.colors.background, paddingTop: theme.spacing.xl },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
  },
  modalTitle: { ...theme.typography.h1, fontSize: 24 },
  modalSub: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
    marginBottom: theme.spacing.md,
  },
  searchInput: { flex: 1, fontSize: 16, color: theme.colors.text },
  list: { paddingHorizontal: theme.spacing.lg, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    marginBottom: 4,
    gap: 12,
  },
  rowActive: { backgroundColor: theme.colors.successSoft },
  rowFlag: { fontSize: 26, width: 36 },
  rowText: { flex: 1 },
  rowName: { fontSize: 16, fontWeight: '600', color: theme.colors.text },
  rowNameActive: { color: theme.colors.primaryDark, fontWeight: '800' },
  rowRegion: { fontSize: 12, color: theme.colors.textMuted, marginTop: 2 },
  empty: { textAlign: 'center', color: theme.colors.textMuted, marginTop: 40 },
});
