/**
 * Project summary card for Today and Projects list.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import {
  getCraftTypeLabel,
  getProjectStatusLabel,
  localizeStoredDefaultName,
  localizeStoredProjectName,
  DEFAULT_COUNTER_NAME,
} from '@/domain/labels';
import type { Counter, KnittingProject, ProjectPart } from '@/domain/types';
import { colors, spacing, typography } from '@/theme/tokens';
import { formatCounterProgress } from '@/utils/counterDisplay';

type ProjectCardProps = {
  project: KnittingProject;
  primaryCounter?: Counter | null;
  activePart?: ProjectPart | null;
  subtitle?: string;
  onPress: () => void;
  actionLabel?: string;
  onAction?: () => void;
};

export function ProjectCard({
  project,
  primaryCounter,
  activePart,
  subtitle,
  onPress,
  actionLabel,
  onAction,
}: ProjectCardProps) {
  useOptionalI18n();
  const progress = primaryCounter ? formatCounterProgress(primaryCounter) : null;
  const rowValue = primaryCounter?.currentValue;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={uiT('m0558', { p0: localizeStoredProjectName(project.name) })}
      onPress={onPress}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={2}>
            {localizeStoredProjectName(project.name)}
          </Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              {getProjectStatusLabel(project.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.meta}>
          {getCraftTypeLabel(project.craftType)}
          {project.projectType ? ` · ${project.projectType}` : ''}
        </Text>

        {activePart ? (
          <Text style={styles.part}>{uiT('project.part', { p0: localizeStoredDefaultName(activePart.name) })}</Text>
        ) : null}

        {rowValue != null ? (
          <Text style={styles.counter}>
            {localizeStoredDefaultName(primaryCounter?.name ?? DEFAULT_COUNTER_NAME)}: {rowValue}
            {progress ? ` (${progress})` : ''}
          </Text>
        ) : null}

        {subtitle ? <Text style={styles.hint}>{subtitle}</Text> : null}

        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={(e) => {
              e.stopPropagation?.();
              onAction();
            }}
            style={styles.action}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    ...typography.subtitle,
    color: colors.text,
    flex: 1,
  },
  statusBadge: {
    backgroundColor: colors.primarySoft,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  statusText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  meta: {
    ...typography.body,
    color: colors.textSecondary,
  },
  part: {
    ...typography.caption,
    color: colors.textMuted,
  },
  counter: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  hint: {
    ...typography.caption,
    color: colors.primary,
  },
  action: {
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  actionText: {
    ...typography.button,
    color: '#FFFFFF',
  },
});
