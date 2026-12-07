/**
 * Пряжа — personal yarn inventory list.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { YarnCard } from '@/components/yarn/YarnCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useYarnInventory } from '@/hooks/useYarnInventory';
import type { YarnSortMode } from '@/repositories/YarnRepository';
import { colors, radii, spacing, typography } from '@/theme/tokens';

function sortOptions(): { value: YarnSortMode; label: string }[] {
  return [
    { value: 'name', label: uiT('m0513') },
    { value: 'updated', label: uiT('m0387') },
  ];
}

export default function YarnScreen() {
  useOptionalI18n();
  const { items, loading, query, setQuery, sort, setSort } = useYarnInventory();

  if (!loading && items.length === 0 && query.trim() === '') {
    return (
      <Screen banner="yarn">
        <EmptyState
          icon={
            <Ionicons name="ellipse-outline" size={48} color={colors.primaryMuted} />
          }
          title={uiT('m0577')}
          description={uiT('m0184')}
        />
        <View style={styles.cta}>
          <Button
            title={uiT('m0178')}
            onPress={() => router.push('/yarn/form')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll banner="yarn">
      <Text style={styles.title}>{uiT('m0569')}</Text>

      <TextInput
        style={styles.search}
        placeholder={uiT('m0527')}
        placeholderTextColor={colors.textMuted}
        value={query}
        onChangeText={setQuery}
        accessibilityLabel={uiT('m0528')}
      />

      <View style={styles.sortRow}>
        {sortOptions().map((opt) => {
          const selected = sort === opt.value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setSort(opt.value)}
              style={[styles.sortChip, selected && styles.sortChipOn]}
            >
              <Text style={[styles.sortText, selected && styles.sortTextOn]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <Text style={styles.loading}>{uiT('m0211')}</Text>
      ) : items.length === 0 ? (
        <Text style={styles.emptySearch}>{uiT('m0414')}</Text>
      ) : (
        <View style={styles.list}>
          {items.map((yarn) => (
            <YarnCard
              key={yarn.id}
              yarn={yarn}
              onPress={() => router.push(`/yarn/${yarn.id}`)}
            />
          ))}
        </View>
      )}

      <View style={styles.fabArea}>
        <Button
          title={uiT('m0178')}
          onPress={() => router.push('/yarn/form')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.title, color: colors.text, marginBottom: spacing.md },
  search: {
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 48,
    color: colors.text,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  sortChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  sortChipOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  sortText: { ...typography.caption, color: colors.textSecondary },
  sortTextOn: { color: colors.primary, fontWeight: '600' },
  list: { gap: spacing.sm },
  loading: { ...typography.body, color: colors.textSecondary },
  emptySearch: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  cta: { marginTop: spacing.lg },
  fabArea: { marginTop: spacing.lg, marginBottom: spacing.xl },
});
