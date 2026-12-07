/**
 * Calculators hub — card list of knitting calculators.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { getCalculatorRoutes } from '@/domain/calculators';
import { Analytics } from '@/services/AnalyticsService';
import { colors, spacing, typography } from '@/theme/tokens';

export default function CalculatorsScreen() {
  useOptionalI18n();
  return (
    <Screen scroll banner="calculators">
      <Text style={styles.title}>{uiT('m0601')}</Text>
      <Text style={styles.subtitle}>
		{uiT('m0541')}</Text>
      <View style={styles.list}>
        {getCalculatorRoutes().map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => {
              // Hub id uses dashes; analytics expects underscores
              Analytics.calculatorOpened(item.id.replace(/-/g, '_'));
              router.push(item.href);
            }}
          >
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.title, color: colors.text, marginBottom: spacing.xs },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  list: { gap: spacing.sm },
  card: { minHeight: 56, justifyContent: 'center' },
  cardTitle: { ...typography.body, fontWeight: '600', color: colors.text },
});
