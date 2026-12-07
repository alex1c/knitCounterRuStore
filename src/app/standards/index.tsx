/**
 * Craft standards reference: CYC needle/hook sizes, yarn weights, US/UK terms.
 */

import { useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { US_UK_CROCHET_TERMS, US_UK_GENERAL_TERMS } from '@/domain/standards/crochetTerms';
import { CROCHET_HOOK_SIZES, STEEL_HOOK_SIZES } from '@/domain/standards/hooks';
import { KNITTING_NEEDLE_SIZES } from '@/domain/standards/needles';
import { YARN_WEIGHT_CATEGORIES } from '@/domain/standards/yarnWeights';
import { colors, spacing, typography } from '@/theme/tokens';

function SizeTable({
  rows,
}: {
  rows: readonly { mm: number; us: string | null; uk: string | null }[];
}) {
  return (
    <View style={styles.table}>
      <Text style={styles.rowHead}>
        {uiT('units.mm')} · {uiT('units.us')} · {uiT('units.uk')}
      </Text>
      {rows.map((row) => (
        <Text key={`${row.mm}-${row.us ?? 'x'}-${row.uk ?? 'x'}`} style={styles.row}>
          {row.mm} · {row.us ?? uiT('units.unpublished')} · {row.uk ?? uiT('units.unpublished')}
        </Text>
      ))}
    </View>
  );
}

export default function StandardsScreen() {
  useOptionalI18n();
  return (
    <Screen scroll>
      <Text style={styles.title}>{uiT('units.standardsTitle')}</Text>
      <Text style={styles.hint}>{uiT('units.disclaimer')}</Text>
      <Text style={styles.hint}>{uiT('units.sourceCyc')}</Text>
      <Text style={styles.hint}>{uiT('units.sourceUk')}</Text>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.needles')}</Text>
        <SizeTable rows={KNITTING_NEEDLE_SIZES} />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.hooks')}</Text>
        <SizeTable rows={CROCHET_HOOK_SIZES} />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.steelHooks')}</Text>
        {STEEL_HOOK_SIZES.map((row) => (
          <Text key={`${row.mm}-${row.us}`} style={styles.row}>
            {row.mm} · {row.us}
          </Text>
        ))}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.yarnWeights')}</Text>
        {YARN_WEIGHT_CATEGORIES.map((row) => (
          <View key={row.id} style={styles.block}>
            <Text style={styles.cardTitle}>{uiT(row.nameKey)}</Text>
            <Text style={styles.row}>{uiT(row.examplesKey)}</Text>
            <Text style={styles.row}>
              {uiT('units.knitGauge')}: {row.knitGaugePer4In}
            </Text>
            <Text style={styles.row}>
              {uiT('units.recommendedNeedle')}: {row.needleMm} mm / US {row.needleUs}
            </Text>
            <Text style={styles.row}>
              {uiT('units.crochetGauge')}: {row.crochetGaugePer4In}
            </Text>
            <Text style={styles.row}>
              {uiT('units.recommendedHook')}: {row.hookMm} / US {row.hookUs}
            </Text>
          </View>
        ))}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.crochetTerms')}</Text>
        {[...US_UK_CROCHET_TERMS, ...US_UK_GENERAL_TERMS].map((row) => (
          <Text key={row.us} style={styles.row}>
            {uiT('units.usTerm')}: {row.us} · {uiT('units.ukTerm')}: {row.uk}
          </Text>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.title, color: colors.text, marginBottom: spacing.sm },
  hint: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  card: { gap: spacing.sm, marginBottom: spacing.md },
  cardTitle: { ...typography.subtitle, color: colors.text },
  table: { gap: spacing.xs },
  rowHead: { ...typography.caption, color: colors.textMuted },
  row: { ...typography.body, color: colors.text },
  block: { gap: spacing.xs, marginBottom: spacing.sm },
});
