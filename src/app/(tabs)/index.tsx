/**
 * Сегодня — quick access to active knitting projects.
 */

import { type Href, router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  createQuickStartProject,
  pickContinueProject,
} from '@/activation/quickStart';
import {
  failQuickStart,
  finishQuickStartNavigation,
  tryBeginQuickStart,
} from '@/activation/quickStartLock';
import {
  dismissFirstRunHint,
  getLastKnitProjectId,
  isFirstRunHintDismissed,
} from '@/activation/settings';
import { ProjectCard } from '@/components/project/ProjectCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useProjectList } from '@/hooks/useProjectList';
import { useProjectDetail } from '@/hooks/useProjectDetail';
import { useDatabase } from '@/providers/DatabaseProvider';
import { ProjectStatisticsService } from '@/services/ProjectStatisticsService';
import { formatNextRuleHint, getNextRuleOccurrence } from '@/domain/rowRuleEngine';
import { colors, spacing, typography } from '@/theme/tokens';
import { formatYarnTitle } from '@/utils/yarnDisplay';
import { getActiveProjects } from '@/utils/projectSort';

function ActiveProjectCard({
  projectId,
  onContinue,
}: {
  projectId: string;
  onContinue: () => void;
}) {
  const { detail } = useProjectDetail(projectId);
  const { db } = useDatabase();
  if (!detail) return null;

  const primaryCounter =
    detail.counters.find((c) => c.isPrimary) ?? detail.counters[0] ?? null;
  const activePart = primaryCounter?.projectPartId
    ? detail.parts.find((p) => p.id === primaryCounter.projectPartId) ?? null
    : null;

  const primaryRules = detail.rules.filter(
    (r) => r.counterId === primaryCounter?.id && r.isActive
  );
  const nextRule =
    primaryCounter && primaryRules.length > 0
      ? getNextRuleOccurrence(primaryRules, primaryCounter.currentValue)
      : null;
  const ruleHint = nextRule ? formatNextRuleHint(nextRule) : null;
  const yarnHint =
    detail.projectYarns.length > 0
      ? `Пряжа: ${formatYarnTitle(detail.projectYarns[0].yarn)}`
      : null;

  let todayHint: string | null = null;
  if (db && primaryCounter) {
    const statsService = new ProjectStatisticsService(db);
    const todaySeconds = statsService.getTodayKnittingSeconds(projectId);
    if (todaySeconds >= 60) {
      todayHint = `Сегодня: ${Math.round(todaySeconds / 60)} мин · ряд ${primaryCounter.currentValue}`;
    }
  }

  const subtitle = todayHint ?? ruleHint ?? yarnHint ?? undefined;

  return (
    <ProjectCard
      project={detail.project}
      primaryCounter={primaryCounter}
      activePart={activePart}
      subtitle={subtitle}
      onPress={() => router.push(`/project/${projectId}`)}
      actionLabel="Продолжить вязание"
      onAction={onContinue}
    />
  );
}

export default function TodayScreen() {
  const { items, loading, reload } = useProjectList();
  const { projectService } = useDatabase();
  const [hintDismissed, setHintDismissed] = useState(() =>
    isFirstRunHintDismissed()
  );

  const activeProjects = useMemo(
    () => getActiveProjects(items.map((i) => i.project)),
    [items]
  );

  const featured = pickContinueProject(activeProjects, getLastKnitProjectId());
  const featuredId = featured?.id;

  // Hold the lock until this screen is left, so a second tap cannot
  // create another project while navigation is still pending.
  useFocusEffect(
    useCallback(() => {
      return () => {
        finishQuickStartNavigation();
      };
    }, [])
  );

  const startQuickKnit = () => {
    if (!projectService || !tryBeginQuickStart()) return;
    try {
      const created = createQuickStartProject(projectService);
      dismissFirstRunHint();
      setHintDismissed(true);
      reload();
      router.push(`/project/knit/${created.project.id}`);
    } catch {
      failQuickStart();
      Alert.alert('Ошибка', 'Не удалось начать вязание.');
    }
  };

  const skipHint = () => {
    dismissFirstRunHint();
    setHintDismissed(true);
  };

  const firstRunHint = !hintDismissed ? (
    <Card style={styles.hintCard}>
      <Text style={styles.hintTitle}>Можно начать сразу</Text>
      <Text style={styles.hintText}>
        Нажмите «Начать вязание» — проект создастся сам. Обучение можно открыть
        сейчас или пропустить.
      </Text>
      <Button title="Начать вязание" onPress={startQuickKnit} />
      <Button
        title="Как пользоваться"
        variant="secondary"
        onPress={() => router.push('/guide' as Href)}
      />
      <Button title="Пропустить" variant="ghost" onPress={skipHint} />
    </Card>
  ) : null;

  if (loading) {
    return (
      <Screen scroll banner="projects">
        <Text style={styles.loading}>Загрузка…</Text>
      </Screen>
    );
  }

  if (activeProjects.length === 0) {
    return (
      // Scroll keeps empty Today actions above the in-flow adaptive banner
      // when the first-run card, empty state, and CTAs exceed the viewport.
      <Screen
        scroll
        banner="projects"
        contentStyle={styles.emptyContent}
      >
        <Text style={styles.screenTitle}>Сегодня</Text>
        {firstRunHint}
        <EmptyState
          title="Пока нет активного проекта"
          description="Начните вязание одним нажатием. Карточку проекта можно заполнить позже."
        />
        <View style={styles.cta}>
          <Button title="Начать вязание" onPress={startQuickKnit} />
          <Button
            title="Создать проект"
            variant="secondary"
            onPress={() => router.push('/project/form')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll banner="projects">
      <Text style={styles.screenTitle}>Сегодня</Text>
      {featuredId ? (
        <>
          <Button
            title="Продолжить вязание"
            onPress={() => router.push(`/project/knit/${featuredId}`)}
            style={styles.continueBtn}
          />
          <ActiveProjectCard
            projectId={featuredId}
            onContinue={() => router.push(`/project/knit/${featuredId}`)}
          />
        </>
      ) : null}

      {activeProjects.filter((p) => p.id !== featuredId).length > 0 ? (
        <View style={styles.more}>
          <Text style={styles.moreLabel}>Другие активные проекты</Text>
          {activeProjects
            .filter((p) => p.id !== featuredId)
            .map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              primaryCounter={
                items.find((i) => i.project.id === p.id)?.primaryCounter ?? null
              }
              onPress={() => router.push(`/project/${p.id}`)}
              actionLabel="Продолжить вязание"
              onAction={() => router.push(`/project/knit/${p.id}`)}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenTitle: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.md,
  },
  loading: {
    ...typography.body,
    color: colors.textSecondary,
  },
  emptyContent: {
    // Let the empty column fill the remaining viewport, then grow/scroll.
    flexGrow: 1,
  },
  cta: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  continueBtn: {
    marginBottom: spacing.md,
    minHeight: 52,
  },
  hintCard: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  hintTitle: {
    ...typography.subtitle,
    color: colors.text,
  },
  hintText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  more: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  moreLabel: {
    ...typography.subtitle,
    color: colors.textSecondary,
  },
});
