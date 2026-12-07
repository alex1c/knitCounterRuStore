/**
 * Проекты — project list with create and open.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';

import { createQuickStartProject } from '@/activation/quickStart';
import {
  failQuickStart,
  finishQuickStartNavigation,
  tryBeginQuickStart,
} from '@/activation/quickStartLock';
import { dismissFirstRunHint } from '@/activation/settings';
import { ProjectCard } from '@/components/project/ProjectCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useProjectList } from '@/hooks/useProjectList';
import { useDatabase } from '@/providers/DatabaseProvider';
import { colors, spacing, typography } from '@/theme/tokens';

export default function ProjectsScreen() {
  useOptionalI18n();
  const { items, loading, reload } = useProjectList();
  const { projectService } = useDatabase();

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
      reload();
      router.push(`/project/knit/${created.project.id}`);
    } catch {
      failQuickStart();
      Alert.alert(uiT('m0484'), uiT('m0365'));
    }
  };

  if (loading) {
    return (
      <Screen banner="projects">
        <Text style={styles.loading}>{uiT('m0211')}</Text>
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen banner="projects">
        <EmptyState
          title={uiT('m0531')}
          description={uiT('m0355')}
        />
        <View style={styles.cta}>
          <Button title={uiT('m0350')} onPress={startQuickKnit} />
          <Button
            title={uiT('m0670')}
            variant="secondary"
            onPress={() => router.push('/project/form')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen banner="projects" contentStyle={styles.screenContent}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.project.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Button
            title={uiT('m0670')}
            onPress={() => router.push('/project/form')}
            style={styles.createBtn}
          />
        }
        renderItem={({ item }) => (
          <ProjectCard
            project={item.project}
            primaryCounter={item.primaryCounter}
            onPress={() => router.push(`/project/${item.project.id}`)}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    flex: 1,
  },
  list: {
    padding: spacing.md,
    gap: spacing.md,
  },
  createBtn: {
    marginBottom: spacing.md,
  },
  loading: {
    ...typography.body,
    color: colors.textSecondary,
  },
  cta: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
