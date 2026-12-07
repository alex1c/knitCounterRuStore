/**
 * In-app privacy screen. Mirrors the published ForestMusic policy and
 * remains available offline. The public URL is opened with Linking.
 */

import { useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import * as Linking from 'expo-linking';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ConsentSettings } from '@/privacy/ConsentSettings';
import {
  APPMETRICA_AGREEMENT_URL,
  PRIVACY_CONTACT_EMAIL,
  PUBLISHED_PRIVACY_POLICY_EN_URL,
  PUBLISHED_PRIVACY_POLICY_URL,
  YANDEX_MOBILE_ADS_AGREEMENT_URL,
  YANDEX_PRIVACY_POLICY_URL,
} from '@/privacy/policy';
import { colors, spacing, typography } from '@/theme/tokens';

export default function PrivacyScreen() {
  const { locale } = useOptionalI18n();
  // Published legal pages exist only in RU and EN. Other UI languages
  // open the already published English policy; no new legal copy is written.
  const policyUrl =
    locale === 'ru'
      ? PUBLISHED_PRIVACY_POLICY_URL
      : PUBLISHED_PRIVACY_POLICY_EN_URL;
  const openPublishedPolicy = () => {
    void Linking.openURL(policyUrl);
  };

  return (
    <Screen scroll>
      <Text style={styles.title}>{uiT('m0282')}</Text>
      <ConsentSettings />
      <Text style={styles.body}>
        {uiT('privacy.publicPolicy', { p0: policyUrl })}
      </Text>
      <Button
        title={uiT('m0476')}
        variant="secondary"
        onPress={openPublishedPolicy}
      />
      <Text style={styles.body}>
		{uiT('m0564')}</Text>
      <Text style={styles.body}>
		{uiT('m0610')}</Text>
      <Text style={styles.body}>
		{uiT('m0546')}</Text>
      <Text style={styles.body}>
		{uiT('m0512')}</Text>
      <Text style={styles.body}>
		{uiT('m0496')}</Text>
      <Text style={styles.body}>
        {uiT('privacy.yandexPolicy', { p0: YANDEX_PRIVACY_POLICY_URL })}
      </Text>
      <Text style={styles.body}>
        {uiT('privacy.adsTerms', { p0: YANDEX_MOBILE_ADS_AGREEMENT_URL })}
      </Text>
      <Text style={styles.body}>
        {uiT('privacy.appmetricaTerms', { p0: APPMETRICA_AGREEMENT_URL })}
      </Text>
      <Text style={styles.body}>
        {uiT('privacy.contact', { p0: PRIVACY_CONTACT_EMAIL })}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.md,
  },
  body: {
    ...typography.body,
    color: colors.text,
    marginBottom: spacing.md,
  },
});
