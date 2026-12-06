/**
 * In-app privacy screen. Mirrors the published ForestMusic policy and
 * remains available offline. The public URL is opened with Linking.
 */

import * as Linking from 'expo-linking';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import {
  APPMETRICA_AGREEMENT_URL,
  PRIVACY_CONTACT_EMAIL,
  PUBLISHED_PRIVACY_POLICY_URL,
  YANDEX_MOBILE_ADS_AGREEMENT_URL,
  YANDEX_PRIVACY_POLICY_URL,
} from '@/privacy/policy';
import { colors, spacing, typography } from '@/theme/tokens';

export default function PrivacyScreen() {
  const openPublishedPolicy = () => {
    void Linking.openURL(PUBLISHED_PRIVACY_POLICY_URL);
  };

  return (
    <Screen scroll>
      <Text style={styles.title}>Конфиденциальность</Text>
      <Text style={styles.body}>
        Публичная политика: {PUBLISHED_PRIVACY_POLICY_URL}
      </Text>
      <Button
        title="Открыть опубликованную политику"
        variant="secondary"
        onPress={openPublishedPolicy}
      />
      <Text style={styles.body}>
        Проекты, счётчики, пряжа, дневник, схемы и резервные копии хранятся
        на устройстве. Аккаунт не требуется. Облачной синхронизации нет.
        Названия проектов, заметки и значения счётчиков в пользовательские
        события AppMetrica не отправляются.
      </Text>
      <Text style={styles.body}>
        Резервная копия создаётся и восстанавливается только по вашему действию.
        Файл уходит только в выбранное вами системное приложение.
      </Text>
      <Text style={styles.body}>
        Приложение использует AppMetrica для обезличенных событий использования
        и Yandex Mobile Ads для баннеров и редких полноэкранных объявлений.
        Отдельных переключателей аналитики и рекламы в приложении нет.
      </Text>
      <Text style={styles.body}>
        По документации SDK Яндекса могут обрабатываться технические категории:
        рекламный идентификатор и другие идентификаторы устройства, IP-адрес,
        версия ОС и приложения, сведения о показах рекламы, диагностика и
        события использования. Точная геолокация приложением не запрашивается.
      </Text>
      <Text style={styles.body}>
        Персонализация рекламы передаётся как выключенная. Реклама при этом
        может показываться без персонализации. Геолокация приложением не
        запрашивается, согласие на геолокацию в рекламном SDK выключено.
      </Text>
      <Text style={styles.body}>
        Политика Яндекса: {YANDEX_PRIVACY_POLICY_URL}
      </Text>
      <Text style={styles.body}>
        Условия Yandex Mobile Ads SDK: {YANDEX_MOBILE_ADS_AGREEMENT_URL}
      </Text>
      <Text style={styles.body}>
        Условия AppMetrica: {APPMETRICA_AGREEMENT_URL}
      </Text>
      <Text style={styles.body}>
        Вопросы по данным: {PRIVACY_CONTACT_EMAIL}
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
