/**
 * Offline privacy screen. Opened from «Ещё» because no public policy URL is published.
 */

import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { PRIVACY_CONTACT_EMAIL } from '@/privacy/policy';
import { colors, spacing, typography } from '@/theme/tokens';

export default function PrivacyScreen() {
  return (
    <Screen scroll>
      <Text style={styles.title}>Конфиденциальность</Text>
      <Text style={styles.body}>
        Проекты, счётчики, пряжа, дневник, схемы и резервные копии хранятся
        на устройстве. Аккаунт не требуется. Облачной синхронизации нет.
      </Text>
      <Text style={styles.body}>
        Резервная копия создаётся и восстанавливается только по вашему действию.
      </Text>
      <Text style={styles.body}>
        Приложение использует AppMetrica для обезличенных событий использования
        и Yandex Mobile Ads для баннеров и редких полноэкранных объявлений.
        Названия проектов, заметки и значения счётчиков в аналитику не
        отправляются.
      </Text>
      <Text style={styles.body}>
        Персонализация рекламы передаётся как выключенная. Реклама при этом
        может показываться без персонализации. Геолокация приложением не
        запрашивается.
      </Text>
      <Text style={styles.body}>
        Вопросы по данным: {PRIVACY_CONTACT_EMAIL}
      </Text>
      <Text style={styles.note}>
        Публичная страница политики для Вязальни ещё не размещена. Этот экран
        описывает текущее поведение приложения.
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
  note: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
});
