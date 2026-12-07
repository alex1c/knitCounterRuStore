/**
 * Create / edit project form screen.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { dismissFirstRunHint } from '@/activation/settings';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { OptionPicker } from '@/components/ui/OptionPicker';
import { Screen } from '@/components/ui/Screen';
import type { CraftType, ProjectStatus } from '@/domain/codes';
import {
  CRAFT_TYPE_LABELS,
  EDITABLE_PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_PRESETS,
  getProjectTypePresets,
} from '@/domain/labels';
import { useDatabase } from '@/providers/DatabaseProvider';
import { colors, spacing, typography } from '@/theme/tokens';

function craftOptions() {
  return (['knitting', 'crochet'] as const).map((value) => ({
    value,
    label: CRAFT_TYPE_LABELS[value],
  }));
}

function statusOptions() {
  return EDITABLE_PROJECT_STATUSES.map((value) => ({
    value,
    label: PROJECT_STATUS_LABELS[value],
  }));
}

export default function ProjectFormScreen() {
  useOptionalI18n();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const { projectRepository, projectService } = useDatabase();

  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState<string>('Свитер');
  const [customType, setCustomType] = useState('');
  const [craftType, setCraftType] = useState<CraftType>('knitting');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit || !id || !projectRepository) return;
    const project = projectRepository.getProjectById(id);
    if (!project) return;

    queueMicrotask(() => {
      setName(project.name);
      const type = project.projectType ?? 'Свитер';
      if (PROJECT_TYPE_PRESETS.includes(type as (typeof PROJECT_TYPE_PRESETS)[number])) {
        setProjectType(type);
        setCustomType('');
      } else {
        setProjectType('Другое');
        setCustomType(type);
      }
      setCraftType(project.craftType);
      setStatus(project.status === 'archived' ? 'paused' : project.status);
      setNotes(project.notes ?? '');
    });
  }, [isEdit, id, projectRepository]);

  const resolvedType = useMemo(() => {
    if (projectType === 'Другое') {
      return customType.trim() || null;
    }
    return projectType;
  }, [projectType, customType]);

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert(uiT('m0484'), uiT('m0097'));
      return;
    }
    if (!projectService || !projectRepository) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        projectService.updateProject(id, {
          name: trimmedName,
          projectType: resolvedType,
          craftType,
          status,
          notes: notes.trim() || null,
        });
        router.back();
        return;
      }

      const created = projectService.createProjectWithDefaults({
        name: trimmedName,
        projectType: resolvedType,
        craftType,
        status,
        notes: notes.trim() || null,
      });
      dismissFirstRunHint();
      Alert.alert(uiT('m0560'), uiT('m0312'), [
        {
          text: uiT('m0266'),
          onPress: () => router.replace(`/project/${created.project.id}`),
        },
        {
          text: uiT('m0350'),
          onPress: () => router.replace(`/project/knit/${created.project.id}`),
        },
      ]);
    } catch {
      Alert.alert(uiT('m0484'), uiT('m0377'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen banner="projects">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>
            {isEdit ? uiT('m0605') : uiT('m0420')}
          </Text>

          <FormField
            label={uiT('m0342')}
            required
            value={name}
            onChangeText={setName}
            placeholder={uiT('m0348')}
            autoFocus={!isEdit}
          />

          <OptionPicker
            label={uiT('m0800')}
            options={PROJECT_TYPE_PRESETS.map((value, index) => ({
              value,
              label: getProjectTypePresets()[index] ?? value,
            }))}
            value={projectType}
            onChange={setProjectType}
          />

          {projectType === 'Другое' ? (
            <FormField
              label={uiT('m0629')}
              value={customType}
              onChangeText={setCustomType}
              placeholder={uiT('m0455')}
            />
          ) : null}

          <OptionPicker
            label={uiT('m0716')}
            options={craftOptions()}
            value={craftType}
            onChange={setCraftType}
          />

          <OptionPicker
            label={uiT('m0686')}
            options={statusOptions()}
            value={status}
            onChange={setStatus}
          />

          <FormField
            label={uiT('m0216')}
            value={notes}
            onChangeText={setNotes}
            placeholder={uiT('m0404')}
            multiline
            style={styles.notes}
          />

          <View style={styles.actions}>
            <Button
              title={isEdit ? uiT('m0675') : uiT('m0670')}
              onPress={handleSave}
              disabled={saving}
            />
            <Button title={uiT('m0477')} variant="ghost" onPress={() => router.back()} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  notes: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
