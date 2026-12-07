/**
 * Ещё — user guide, backup entry points, and app information.
 */

import { useI18n } from '@/i18n/provider';
import { LOCALE_PREFERENCES } from '@/i18n/locale';
import { uiT } from '@/i18n/runtime';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { type Href, router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import {
  IN_APP_PRIVACY_HREF,
  PUBLISHED_PRIVACY_POLICY_URL,
} from '@/privacy/policy';
import { APP_VERSION_NAME } from '@/release/version';
import { colors, spacing, typography } from '@/theme/tokens';

export default function MoreScreen() {
  const version = Constants.expoConfig?.version ?? APP_VERSION_NAME;
  const { preference, setLocalePreference, nativeName, unitSystem, setUnitSystem } = useI18n();

  return (
    <Screen scroll banner="yarn">
      <Text style={styles.title}>{uiT('m0207')}</Text>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('language.title')}</Text>
        <Text style={styles.cardHint}>{uiT('language.hint')}</Text>
        <View style={styles.langRow}>
          {LOCALE_PREFERENCES.map((item) => {
            const selected = preference === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={nativeName(item)}
                onPress={() => {
                  void setLocalePreference(item);
                }}
                style={[styles.langChip, selected && styles.langChipOn]}
              >
                <Text style={[styles.langText, selected && styles.langTextOn]}>
                  {nativeName(item)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.title')}</Text>
        <Text style={styles.cardHint}>{uiT('units.hint')}</Text>
        <View style={styles.langRow}>
          {(['metric', 'imperial'] as const).map((item) => {
            const selected = unitSystem === item;
            const label = item === 'metric' ? uiT('units.metric') : uiT('units.imperial');
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={label}
                onPress={() => {
                  void setUnitSystem(item);
                }}
                style={[styles.langChip, selected && styles.langChipOn]}
              >
                <Text style={[styles.langText, selected && styles.langTextOn]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('units.standardsTitle')}</Text>
        <Text style={styles.cardHint}>{uiT('units.standardsHint')}</Text>
        <Button
          title={uiT('units.openStandards')}
          variant="secondary"
          onPress={() => router.push('/standards' as Href)}
        />
      </Card>

      <Card style={styles.card}>
        <View style={styles.row}>
          <Ionicons
            name="book-outline"
            size={24}
            color={colors.primary}
          />
          <View style={styles.rowText}>
            <Text style={styles.cardTitle}>{uiT('m0262')}</Text>
            <Text style={styles.cardHint}>
		{uiT('m0525')}</Text>
          </View>
        </View>
        <Button
          title={uiT('m0473')}
          variant="secondary"
          onPress={() => router.push('/guide' as Href)}
        />
      </Card>

      <Card style={styles.card}>
        <View style={styles.row}>
          <Ionicons
            name="cloud-download-outline"
            size={24}
            color={colors.primary}
          />
          <View style={styles.rowText}>
            <Text style={styles.cardTitle}>{uiT('m0608')}</Text>
            <Text style={styles.cardHint}>
		{uiT('m0674')}</Text>
          </View>
        </View>
        <Button
          title={uiT('m0473')}
          variant="secondary"
          onPress={() => router.push('/backup')}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('m0282')}</Text>
        <Text style={styles.cardHint}>
          {uiT('more.privacyHint')}{' '}
          {uiT('privacy.publicPolicy', { p0: PUBLISHED_PRIVACY_POLICY_URL })}
        </Text>
        <Button
          title={uiT('m0473')}
          variant="secondary"
          onPress={() => router.push(IN_APP_PRIVACY_HREF as Href)}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{uiT('m0445')}</Text>
        <Text style={styles.cardHint}>
          {uiT('more.aboutLine', { p0: uiT('m0145'), p1: version })}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.md,
  },
  card: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  rowText: {
    flex: 1,
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.subtitle,
    color: colors.text,
  },
  cardHint: {
    ...typography.body,
    color: colors.textSecondary,
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  langChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  langChipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  langText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  langTextOn: {
    color: colors.primary,
    fontWeight: '600',
  },
});
