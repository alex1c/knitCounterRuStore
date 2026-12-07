/**
 * Yarn detail screen — stock, usage, and actions.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import type { KnittingProject, ProjectYarn, Yarn } from '@/domain/types';
import { useDatabase } from '@/providers/DatabaseProvider';
import { colors, spacing, typography } from '@/theme/tokens';
import {
  formatYarnColorLine,
  formatYarnInventoryValue,
  formatYarnPriceLine,
  formatYarnQuantitySummary,
  formatYarnTitle,
} from '@/utils/yarnDisplay';
import { formatSkeinQuantity } from '@/utils/yarnQuantity';
import { formatWeightG, formatYarnLengthM } from '@/units/format';

type UsageRow = ProjectYarn & { project: KnittingProject | null };

export default function YarnDetailScreen() {
  useOptionalI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { yarnRepository, projectYarnRepository, projectRepository } =
    useDatabase();
  const [yarn, setYarn] = useState<Yarn | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);

  const reload = useCallback(() => {
    if (!id || !yarnRepository || !projectYarnRepository || !projectRepository) {
      return;
    }
    const loaded = yarnRepository.getYarnById(id);
    setYarn(loaded);
    if (loaded) {
      const links = projectYarnRepository.listLinksByYarn(loaded.id);
      setUsage(
        links.map((link) => ({
          ...link,
          project: projectRepository.getProjectById(link.projectId),
        }))
      );
    }
  }, [id, yarnRepository, projectYarnRepository, projectRepository]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const handleDelete = () => {
    if (!yarn || !yarnRepository) return;
    Alert.alert(
      uiT('m0736'),
      uiT('m0229'),
      [
        { text: uiT('m0477'), style: 'cancel' },
        {
          text: uiT('m0728'),
          style: 'destructive',
          onPress: () => {
            try {
              yarnRepository.deleteYarn(yarn.id);
              router.back();
            } catch (err) {
              const message =
                err instanceof Error ? err.message : uiT('m0379');
              Alert.alert(uiT('m0484'), message);
            }
          },
        },
      ]
    );
  };

  if (!yarn) {
    return (
      <Screen banner="yarn">
        <Text style={styles.loading}>{uiT('m0211')}</Text>
      </Screen>
    );
  }

  const colorLine = formatYarnColorLine(yarn);
  const priceLine = formatYarnPriceLine(yarn);
  const inventoryValue = formatYarnInventoryValue(yarn);

  return (
    <Screen scroll banner="yarn">
      <View style={styles.header}>
        <Text style={styles.title}>{formatYarnTitle(yarn)}</Text>
        <Pressable
          accessibilityLabel={uiT('m0602')}
          onPress={() => router.push(`/yarn/form?id=${yarn.id}`)}
          hitSlop={12}
        >
          <Ionicons name="pencil-outline" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0569')}</Text>
        {yarn.brand ? (
          <Text style={styles.row}>{uiT('yarn.brand', { p0: yarn.brand })}</Text>
        ) : null}
        {colorLine ? (
          <Text style={styles.rowHighlight}>{colorLine}</Text>
        ) : null}
        {yarn.composition ? (
          <Text style={styles.row}>{yarn.composition}</Text>
        ) : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0322')}</Text>
        {yarn.weightPerSkeinG != null ? (
          <Text style={styles.row}>{formatWeightG(yarn.weightPerSkeinG)}</Text>
        ) : null}
        {yarn.lengthPerSkeinM != null ? (
          <Text style={styles.row}>{formatYarnLengthM(yarn.lengthPerSkeinM)}</Text>
        ) : null}
        {yarn.weightPerSkeinG == null && yarn.lengthPerSkeinM == null ? (
          <Text style={styles.muted}>{uiT('m0380')}</Text>
        ) : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0087')}</Text>
        <Text style={styles.quantityBig}>
          {formatYarnQuantitySummary(yarn)}
        </Text>
      </Card>

      {usage.length > 0 ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{uiT('m0245')}</Text>
          {usage.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => router.push(`/project/${row.projectId}`)}
              style={styles.usageRow}
            >
              <Text style={styles.row}>
                {row.project?.name ?? uiT('m0556')}
              </Text>
              <Text style={styles.usageMeta}>
                {uiT('yarn.used', { p0: '' })}{' '}
                {formatSkeinQuantity(row.usedQuantityMilliskeins)}
              </Text>
            </Pressable>
          ))}
        </Card>
      ) : null}

      {priceLine || inventoryValue ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{uiT('m0688')}</Text>
          {priceLine ? <Text style={styles.row}>{priceLine}</Text> : null}
          {inventoryValue ? (
            <Text style={styles.row}>{uiT('yarn.stock', { p0: inventoryValue })}</Text>
          ) : null}
        </Card>
      ) : null}

      {yarn.notes ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{uiT('m0216')}</Text>
          <Text style={styles.row}>{yarn.notes}</Text>
        </Card>
      ) : null}

      <View style={styles.actions}>
        <Button
          title={uiT('m0602')}
          variant="secondary"
          onPress={() => router.push(`/yarn/form?id=${yarn.id}`)}
        />
        <Button title={uiT('m0728')} variant="danger" onPress={handleDelete} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { ...typography.body, color: colors.textSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: { ...typography.title, color: colors.text, flex: 1 },
  section: { gap: spacing.xs, marginBottom: spacing.md },
  sectionTitle: { ...typography.subtitle, color: colors.text },
  row: { ...typography.body, color: colors.textSecondary },
  rowHighlight: { ...typography.body, color: colors.text, fontWeight: '600' },
  quantityBig: {
    ...typography.subtitle,
    color: colors.primary,
    fontWeight: '700',
  },
  muted: { ...typography.caption, color: colors.textMuted },
  usageRow: { gap: spacing.xs, paddingVertical: spacing.xs },
  usageMeta: { ...typography.caption, color: colors.textMuted },
  actions: { gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.xl },
});
