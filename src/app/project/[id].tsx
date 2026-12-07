/**
 * Project details — parts, counters, navigation to knitting mode.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { ProjectDocumentsSection } from '@/components/project/ProjectDocumentsSection';
import { Card } from '@/components/ui/Card';
import { PromptModal } from '@/components/ui/PromptModal';
import { Screen } from '@/components/ui/Screen';
import {
  getCraftTypeLabel,
  getProjectStatusLabel,
  localizeStoredProjectName,
} from '@/domain/labels';
import {
  formatNextRuleHint,
  getNextRuleOccurrence,
} from '@/domain/rowRuleEngine';
import type { Counter, ProjectPart, RowRule } from '@/domain/types';
import { parseSkeinQuantityInput } from '@/domain/yarnValidation';
import { useProjectDetail, type ProjectYarnDetail } from '@/hooks/useProjectDetail';
import { useDatabase } from '@/providers/DatabaseProvider';
import { formatDuration } from '@/repositories/KnittingSessionRepository';
import { Analytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import {
  formatCounterProgress,
  formatLinkedRepeatProgress,
  formatRepeatProgress,
  isLinkedCounter,
} from '@/utils/counterDisplay';
import { formatYarnColorLine, formatYarnTitle } from '@/utils/yarnDisplay';
import { formatSkeinQuantity, milliskeinsToSkeins } from '@/utils/yarnQuantity';

type PromptState = {
  title: string;
  defaultValue: string;
  keyboardType?: 'default' | 'numeric';
  onSubmit: (value: string) => void;
};

export default function ProjectDetailScreen() {
  useOptionalI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { detail, loading, reload } = useProjectDetail(id);
  const { projectPartRepository, counterRepository, rowRuleRepository, projectYarnRepository, yarnRepository, yarnUsageService, projectService } =
    useDatabase();
  const [newPartName, setNewPartName] = useState('');
  const [newCounterName, setNewCounterName] = useState('');
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [attachVisible, setAttachVisible] = useState(false);

  const showPrompt = (state: PromptState) => setPrompt(state);
  const closePrompt = () => setPrompt(null);

  React.useEffect(() => {
    return () => {
      void InterstitialAdService.onProjectMilestoneLeave();
      void InterstitialAdService.onProjectLeave();
    };
  }, []);

  if (loading || !detail) {
    return (
      <Screen banner="projects">
        <Text style={styles.loading}>{uiT('m0211')}</Text>
      </Screen>
    );
  }

  const { project, parts, counters, rules, projectYarns, documents, totalKnittingSeconds, activeRuleCount } = detail;
  const primaryCounter = counters.find((c) => c.isPrimary) ?? counters[0];

  const primaryRules = rules.filter(
    (r) => r.counterId === primaryCounter?.id && r.isActive
  );
  const nextRule =
    primaryCounter && primaryRules.length > 0
      ? getNextRuleOccurrence(primaryRules, primaryCounter.currentValue)
      : null;

  const handleDeleteProject = () => {
    Alert.alert(
      uiT('m0735'),
      uiT('m0561'),
      [
        { text: uiT('m0477'), style: 'cancel' },
        {
          text: uiT('m0728'),
          style: 'destructive',
          onPress: () => {
            projectService?.deleteProject(project.id);
            router.replace('/(tabs)/projects');
          },
        },
      ]
    );
  };

  const handleAddPart = () => {
    const name = newPartName.trim();
    if (!name || !projectPartRepository) return;
    projectPartRepository.createPart({
      projectId: project.id,
      name,
      position: parts.length,
    });
    setNewPartName('');
    reload();
  };

  const handleRenamePart = (part: ProjectPart) => {
    showPrompt({
      title: uiT('m0495'),
      defaultValue: part.name,
      onSubmit: (text) => {
        closePrompt();
        if (!text.trim() || !projectPartRepository) return;
        projectPartRepository.updatePart(part.id, { name: text.trim() });
        reload();
      },
    });
  };

  const handleDeletePart = (part: ProjectPart) => {
    Alert.alert(
      uiT('m0741'),
      uiT('m0704'),
      [
        { text: uiT('m0477'), style: 'cancel' },
        {
          text: uiT('m0728'),
          style: 'destructive',
          onPress: () => {
            projectPartRepository?.deletePart(part.id);
            reload();
          },
        },
      ]
    );
  };

  const handleAddCounter = () => {
    const name = newCounterName.trim();
    if (!name || !counterRepository) return;
    counterRepository.createCounter({
      projectId: project.id,
      name,
      position: counters.length,
    });
    setNewCounterName('');
    reload();
  };

  const handleEditCounter = (counter: Counter) => {
    showPrompt({
      title: uiT('m0345'),
      defaultValue: counter.name,
      onSubmit: (name) => {
        closePrompt();
        if (!name.trim() || !counterRepository) return;
        counterRepository.updateCounter(counter.id, { name: name.trim() });
        reload();
      },
    });
  };

  const handleCounterTarget = (counter: Counter) => {
    showPrompt({
      title: uiT('m0784'),
      defaultValue: counter.targetValue?.toString() ?? '',
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!counterRepository) return;
        const trimmed = text.trim();
        counterRepository.updateCounter(counter.id, {
          targetValue: trimmed === '' ? null : Number(trimmed),
        });
        reload();
      },
    });
  };

  const handleCounterRepeat = (counter: Counter) => {
    showPrompt({
      title: uiT('m0167'),
      defaultValue: counter.repeatLength?.toString() ?? '',
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!counterRepository) return;
        const trimmed = text.trim();
        counterRepository.updateCounter(counter.id, {
          repeatLength: trimmed === '' ? null : Number(trimmed),
        });
        reload();
      },
    });
  };

  const handleLinkCounter = (counter: Counter) => {
    if (!primaryCounter || counter.id === primaryCounter.id || isLinkedCounter(counter)) {
      return;
    }
    showPrompt({
      title: uiT('m0636'),
      defaultValue: counter.repeatLength?.toString() ?? '12',
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!counterRepository) return;
        const n = Number(text.trim());
        if (!Number.isInteger(n) || n <= 0) return;
        counterRepository.updateCounter(counter.id, {
          parentCounterId: primaryCounter.id,
          linkType: 'follow_main',
          repeatLength: n,
        });
        reload();
      },
    });
  };

  const handleUnlinkCounter = (counter: Counter) => {
    if (!counterRepository) return;
    counterRepository.updateCounter(counter.id, {
      parentCounterId: null,
      linkType: null,
    });
    reload();
  };

  const handleToggleRule = (rule: RowRule) => {
    rowRuleRepository?.updateRule(rule.id, { isActive: !rule.isActive });
    reload();
  };

  const handleDeleteRule = (rule: RowRule) => {
    Alert.alert(uiT('m0729'), rule.instruction, [
      { text: uiT('m0477'), style: 'cancel' },
      {
        text: uiT('m0728'),
        style: 'destructive',
        onPress: () => {
          rowRuleRepository?.deleteRule(rule.id);
          reload();
        },
      },
    ]);
  };

  const availableYarns =
    yarnRepository?.listYarns().filter(
      (y) => !projectYarns.some((link) => link.yarnId === y.id)
    ) ?? [];

  const handleAttachYarn = (yarnId: string) => {
    if (!projectYarnRepository) return;
    try {
      projectYarnRepository.attachYarn(project.id, yarnId);
      Analytics.yarnAttachedToProject();
      setAttachVisible(false);
      reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : uiT('m0360');
      Alert.alert(uiT('m0484'), message);
    }
  };

  const handleDetachYarn = (link: ProjectYarnDetail) => {
    Alert.alert(
      uiT('m0726'),
      formatYarnTitle(link.yarn),
      [
        { text: uiT('m0477'), style: 'cancel' },
        {
          text: uiT('m0725'),
          style: 'destructive',
          onPress: () => {
            projectYarnRepository?.detachYarn(link.id);
            reload();
          },
        },
      ]
    );
  };

  const handleRecordUsage = (link: ProjectYarnDetail) => {
    showPrompt({
      title: uiT('m0179'),
      defaultValue: '0,3',
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!yarnUsageService) return;
        try {
          const amount = parseSkeinQuantityInput(text);
          yarnUsageService.recordUsage(link.id, amount);
          Analytics.yarnUsageRecorded();
          reload();
        } catch (err) {
          const message = err instanceof Error ? err.message : uiT('m0378');
          Alert.alert(uiT('m0484'), message);
        }
      },
    });
  };

  const handleCorrectUsage = (link: ProjectYarnDetail) => {
    showPrompt({
      title: uiT('m0248'),
      defaultValue: String(milliskeinsToSkeins(link.usedQuantityMilliskeins)),
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!yarnUsageService) return;
        try {
          const newUsed = parseSkeinQuantityInput(text);
          yarnUsageService.adjustUsedQuantity(link.id, newUsed);
          reload();
        } catch (err) {
          const message = err instanceof Error ? err.message : uiT('m0362');
          Alert.alert(uiT('m0484'), message);
        }
      },
    });
  };

  const handleSetPlannedQuantity = (link: ProjectYarnDetail) => {
    const defaultValue =
      link.plannedQuantityMilliskeins != null
        ? String(milliskeinsToSkeins(link.plannedQuantityMilliskeins))
        : '';
    showPrompt({
      title: uiT('m0507'),
      defaultValue,
      keyboardType: 'numeric',
      onSubmit: (text) => {
        closePrompt();
        if (!projectYarnRepository) return;
        try {
          const trimmed = text.trim();
          const planned =
            trimmed === '' ? null : parseSkeinQuantityInput(trimmed);
          projectYarnRepository.setPlannedQuantityMilliskeins(link.id, planned);
          reload();
        } catch (err) {
          const message = err instanceof Error ? err.message : uiT('m0376');
          Alert.alert(uiT('m0484'), message);
        }
      },
    });
  };

  const handleDeleteCounter = (counter: Counter) => {
    const eventCount = counterRepository?.countEventsByCounter(counter.id) ?? 0;
    const message =
      eventCount > 0
        ? uiT('m0719', { p0: counter.name, p1: eventCount })
        : uiT('m0738', { p0: counter.name });

    Alert.alert(uiT('m0739'), message, [
      { text: uiT('m0477'), style: 'cancel' },
      {
        text: uiT('m0728'),
        style: 'destructive',
        onPress: () => {
          counterRepository?.deleteCounter(counter.id);
          reload();
        },
      },
    ]);
  };

  const openKnit = (counterId?: string) => {
    const params = counterId ? `?counterId=${counterId}` : '';
    router.push(`/project/knit/${project.id}${params}`);
  };

  return (
    <Screen scroll banner="projects">
      <PromptModal
        visible={prompt !== null}
        title={prompt?.title ?? ''}
        defaultValue={prompt?.defaultValue}
        keyboardType={prompt?.keyboardType}
        onCancel={closePrompt}
        onSubmit={(v) => prompt?.onSubmit(v)}
      />

      <Modal visible={attachVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{uiT('m0129')}</Text>
            <ScrollView style={styles.modalList}>
              {availableYarns.map((yarn) => (
                <Pressable
                  key={yarn.id}
                  style={styles.modalItem}
                  onPress={() => handleAttachYarn(yarn.id)}
                >
                  <Text style={styles.modalItemTitle}>{formatYarnTitle(yarn)}</Text>
                  {formatYarnColorLine(yarn) ? (
                    <Text style={styles.counterMeta}>{formatYarnColorLine(yarn)}</Text>
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
            <Button title={uiT('m0477')} variant="ghost" onPress={() => setAttachVisible(false)} />
          </View>
        </View>
      </Modal>

      <View style={styles.header}>
        <Text style={styles.title}>{localizeStoredProjectName(project.name)}</Text>
        <Text style={styles.meta}>
          {getProjectStatusLabel(project.status)} · {getCraftTypeLabel(project.craftType)}
          {project.projectType ? ` · ${project.projectType}` : ''}
        </Text>
        {project.notes ? (
          <Text style={styles.notes}>{project.notes}</Text>
        ) : null}
      </View>

      <Button
        title={uiT('m0555')}
        onPress={() => openKnit(primaryCounter?.id)}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0161')}</Text>
        <Text style={styles.sectionMeta}>
          {uiT('project.activeCount', { p0: activeRuleCount })}
          {nextRule ? ` · ${formatNextRuleHint(nextRule)}` : ''}
        </Text>
        {rules.map((rule) => {
          const counterName =
            counters.find((c) => c.id === rule.counterId)?.name ?? '';
          return (
            <Card key={rule.id} style={styles.ruleCard}>
              <View style={styles.ruleHeader}>
                <Text style={[styles.ruleText, !rule.isActive && styles.ruleInactive]}>
                  {rule.instruction}
                </Text>
                <View style={styles.rowActions}>
                  <Pressable
                    accessibilityLabel={rule.isActive ? uiT('m0466') : uiT('m0108')}
                    onPress={() => handleToggleRule(rule)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={rule.isActive ? 'eye-outline' : 'eye-off-outline'}
                      size={22}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={uiT('m0602')}
                    onPress={() =>
                      router.push(
                        `/project/rules/form?projectId=${project.id}&ruleId=${rule.id}`
                      )
                    }
                    hitSlop={8}
                  >
                    <Ionicons name="pencil-outline" size={22} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={uiT('m0728')}
                    onPress={() => handleDeleteRule(rule)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={22} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
              <Text style={styles.counterMeta}>
                {counterName}
                {!rule.isActive ? uiT('m0002') : ''}
              </Text>
            </Card>
          );
        })}
        <Button
          title={uiT('m0176')}
          variant="secondary"
          onPress={() =>
            router.push(
              `/project/rules/form?projectId=${project.id}&counterId=${primaryCounter?.id ?? ''}`
            )
          }
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0120')}</Text>
        <Card>
          <Text style={styles.timerTotal}>
            {uiT('project.total', { p0: formatDuration(totalKnittingSeconds) })}
          </Text>
        </Card>
      </View>

      <View style={styles.linkRow}>
        <Button
          title={uiT('m0171')}
          variant="secondary"
          onPress={() => router.push(`/project/diary/${project.id}`)}
        />
        <Button
          title={uiT('m0684')}
          variant="secondary"
          onPress={() => router.push(`/project/statistics/${project.id}`)}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0569')}</Text>
        {projectYarns.map((link) => {
          const colorLine = formatYarnColorLine(link.yarn);
          return (
            <Card key={link.id} style={styles.yarnCard}>
              <Pressable onPress={() => router.push(`/yarn/${link.yarnId}`)}>
                <Text style={styles.yarnTitle}>{formatYarnTitle(link.yarn)}</Text>
                {colorLine ? (
                  <Text style={styles.counterMeta}>{colorLine}</Text>
                ) : null}
                <Text style={styles.yarnUsed}>
                  {uiT('yarn.used', { p0: formatSkeinQuantity(link.usedQuantityMilliskeins) })}
                </Text>
                {link.plannedQuantityMilliskeins != null ? (
                  <Text style={styles.counterMeta}>
                    {uiT('project.planned', { p0: formatSkeinQuantity(link.plannedQuantityMilliskeins) })}
                  </Text>
                ) : null}
                <Text style={styles.counterMeta}>
                  {uiT('yarn.stock', { p0: formatSkeinQuantity(link.yarn.quantityMilliskeins) })}
                </Text>
              </Pressable>
              <View style={styles.yarnActions}>
                <Button
                  title={uiT('m0597')}
                  variant="ghost"
                  onPress={() => handleRecordUsage(link)}
                />
                <Button
                  title={uiT('m0250')}
                  variant="ghost"
                  onPress={() => handleCorrectUsage(link)}
                />
                <Button
                  title={uiT('m0506')}
                  variant="ghost"
                  onPress={() => handleSetPlannedQuantity(link)}
                />
                <Button
                  title={uiT('m0780')}
                  variant="ghost"
                  onPress={() =>
                    router.push(
                      `/calculators/yarn-enough?projectId=${project.id}&linkId=${link.id}`
                    )
                  }
                />
                <Button
                  title={uiT('m0725')}
                  variant="ghost"
                  onPress={() => handleDetachYarn(link)}
                />
              </View>
            </Card>
          );
        })}
        <Button
          title={uiT('m0178')}
          variant="secondary"
          onPress={() => {
            if (availableYarns.length === 0) {
              Alert.alert(
                uiT('m0413'),
                uiT('m0660'),
                [
                  { text: uiT('m0477'), style: 'cancel' },
                  {
                    text: uiT('m0175'),
                    onPress: () => router.push('/yarn/form'),
                  },
                ]
              );
              return;
            }
            setAttachVisible(true);
          }}
        />
      </View>

      <ProjectDocumentsSection
        projectId={project.id}
        documents={documents}
        onChanged={reload}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0791')}</Text>
        {parts.map((part) => (
          <Card key={part.id} style={styles.rowCard}>
            <Text style={styles.rowTitle}>{part.name}</Text>
            <View style={styles.rowActions}>
              <Pressable
                accessibilityLabel={uiT('m0494')}
                onPress={() => handleRenamePart(part)}
                hitSlop={8}
              >
                <Ionicons name="pencil-outline" size={22} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityLabel={uiT('m0740')}
                onPress={() => handleDeletePart(part)}
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={22} color={colors.danger} />
              </Pressable>
            </View>
          </Card>
        ))}
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder={uiT('m0418')}
            placeholderTextColor={colors.textMuted}
            value={newPartName}
            onChangeText={setNewPartName}
          />
          <Button title={uiT('m0175')} variant="secondary" onPress={handleAddPart} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{uiT('m0702')}</Text>
        {counters.map((counter) => {
          const progress = formatCounterProgress(counter);
          const repeat = formatRepeatProgress(counter);
          const linkedLine =
            primaryCounter && isLinkedCounter(counter)
              ? formatLinkedRepeatProgress(primaryCounter, counter)
              : null;
          const partName = parts.find((p) => p.id === counter.projectPartId)?.name;
          return (
            <Card key={counter.id} style={styles.counterCard}>
              <Pressable onPress={() => !isLinkedCounter(counter) && openKnit(counter.id)}>
                <Text style={styles.counterName}>
                  {counter.name}
                  {counter.isPrimary ? uiT('m0003') : ''}
                  {isLinkedCounter(counter) ? uiT('m0004') : ''}
                </Text>
                <Text style={styles.counterValue}>
                  {isLinkedCounter(counter) && primaryCounter
                    ? formatLinkedRepeatProgress(primaryCounter, counter)?.split(' ').slice(1).join(' ') ??
                      '—'
                    : counter.currentValue}
                  {!isLinkedCounter(counter) && progress ? ` / ${counter.targetValue}` : ''}
                </Text>
                {repeat && !isLinkedCounter(counter) ? (
                  <Text style={styles.counterMeta}>{uiT('project.pattern', { p0: repeat })}</Text>
                ) : null}
                {linkedLine ? (
                  <Text style={styles.counterMeta}>{linkedLine}</Text>
                ) : null}
                {partName ? (
                  <Text style={styles.counterMeta}>{uiT('project.part', { p0: partName })}</Text>
                ) : null}
              </Pressable>
              <View style={styles.counterActions}>
                <Button
                  title={uiT('m0785')}
                  variant="ghost"
                  onPress={() => handleCounterTarget(counter)}
                />
                <Button
                  title={uiT('m0521')}
                  variant="ghost"
                  onPress={() => handleCounterRepeat(counter)}
                />
                {!counter.isPrimary && !isLinkedCounter(counter) ? (
                  <Button
                    title={uiT('m0635')}
                    variant="ghost"
                    onPress={() => handleLinkCounter(counter)}
                  />
                ) : null}
                {isLinkedCounter(counter) ? (
                  <Button
                    title={uiT('m0464')}
                    variant="ghost"
                    onPress={() => handleUnlinkCounter(counter)}
                  />
                ) : null}
                <Button
                  title={uiT('m0241')}
                  variant="ghost"
                  onPress={() => handleEditCounter(counter)}
                />
                <Pressable
                  accessibilityLabel={uiT('m0737')}
                  onPress={() => handleDeleteCounter(counter)}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={22} color={colors.danger} />
                </Pressable>
              </View>
            </Card>
          );
        })}
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder={uiT('m0421')}
            placeholderTextColor={colors.textMuted}
            value={newCounterName}
            onChangeText={setNewCounterName}
          />
          <Button title={uiT('m0175')} variant="secondary" onPress={handleAddCounter} />
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={uiT('m0605')}
          variant="secondary"
          onPress={() => router.push(`/project/form?id=${project.id}`)}
        />
        <Button title={uiT('m0734')} variant="danger" onPress={handleDeleteProject} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { ...typography.body, color: colors.textSecondary },
  header: { gap: spacing.xs, marginBottom: spacing.md },
  title: { ...typography.title, color: colors.text },
  meta: { ...typography.body, color: colors.textSecondary },
  notes: { ...typography.caption, color: colors.textMuted },
  section: { gap: spacing.sm, marginTop: spacing.lg },
  linkRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  sectionTitle: { ...typography.subtitle, color: colors.text },
  sectionMeta: { ...typography.caption, color: colors.textMuted },
  ruleCard: { gap: spacing.xs },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  ruleText: { ...typography.body, color: colors.text, flex: 1 },
  ruleInactive: { color: colors.textMuted, textDecorationLine: 'line-through' },
  timerTotal: { ...typography.subtitle, color: colors.text },
  yarnCard: { gap: spacing.sm },
  yarnTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  yarnUsed: { ...typography.body, color: colors.primary, fontWeight: '600' },
  yarnActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.lg,
    maxHeight: '70%',
    gap: spacing.md,
  },
  modalTitle: { ...typography.subtitle, color: colors.text },
  modalList: { maxHeight: 320 },
  modalItem: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalItemTitle: { ...typography.body, color: colors.text },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: { ...typography.body, color: colors.text, flex: 1 },
  rowActions: { flexDirection: 'row', gap: spacing.md },
  counterCard: { gap: spacing.sm },
  counterName: { ...typography.body, fontWeight: '600', color: colors.text },
  counterValue: { ...typography.subtitle, color: colors.primary },
  counterMeta: { ...typography.caption, color: colors.textMuted },
  counterActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  addInput: {
    flex: 1,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 48,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  footer: { gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.xl },
});
