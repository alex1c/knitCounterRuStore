/**
 * Project documents section on project detail — import, list, rename, delete.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PromptModal } from '@/components/ui/PromptModal';
import type { ProjectDocument } from '@/domain/types';
import { CriticalOperationGate } from '@/monetization/CriticalOperationGate';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { colors, spacing, typography } from '@/theme/tokens';

type Props = {
  projectId: string;
  documents: ProjectDocument[];
  onChanged: () => void;
};

export function ProjectDocumentsSection({ projectId, documents, onChanged }: Props) {
  useOptionalI18n();
  const { projectDocumentService } = useDatabase();
  const [renameTarget, setRenameTarget] = useState<ProjectDocument | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    CriticalOperationGate.setImportBusy(importing);
    return () => {
      CriticalOperationGate.setImportBusy(false);
    };
  }, [importing]);

  const openDocument = useCallback(
    (doc: ProjectDocument) => {
      Analytics.documentOpened(doc.type);
      router.push(`/project/documents/${doc.id}?projectId=${projectId}`);
    },
    [projectId]
  );

  const pickDocument = useCallback(
    async (mode: 'pdf' | 'image') => {
      if (!projectDocumentService || importing) return;
      setImporting(true);
      try {
        const result = await DocumentPicker.getDocumentAsync({
          copyToCacheDirectory: true,
          type: mode === 'pdf' ? 'application/pdf' : 'image/*',
          multiple: false,
        });
        if (result.canceled || !result.assets[0]) return;
        projectDocumentService.importDocument({
          projectId,
          asset: result.assets[0],
        });
        Analytics.documentImported(mode);
        onChanged();
      } catch (err) {
        const message = err instanceof Error ? err.message : uiT('m0361');
        Alert.alert(uiT('m0484'), message);
      } finally {
        setImporting(false);
      }
    },
    [projectDocumentService, projectId, onChanged, importing]
  );

  const showAddMenu = () => {
    Alert.alert(uiT('m0175'), uiT('m0132'), [
      { text: 'PDF', onPress: () => void pickDocument('pdf') },
      { text: uiT('m0239'), onPress: () => void pickDocument('image') },
      { text: uiT('m0477'), style: 'cancel' },
    ]);
  };

  const confirmDelete = (doc: ProjectDocument) => {
    Alert.alert(uiT('m0730'), doc.title, [
      { text: uiT('m0477'), style: 'cancel' },
      {
        text: uiT('m0728'),
        style: 'destructive',
        onPress: () => {
          try {
            projectDocumentService?.deleteDocument(doc.id, projectId);
            onChanged();
          } catch (err) {
            const message = err instanceof Error ? err.message : uiT('m0379');
            Alert.alert(uiT('m0484'), message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{uiT('m0190')}</Text>
      {documents.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>{uiT('m0189')}</Text>
          <Text style={styles.emptyText}>
		{uiT('m0185')}</Text>
          <Button title={uiT('m0175')} variant="secondary" onPress={showAddMenu} />
        </Card>
      ) : (
        <>
          {documents.map((doc) => (
            <Card key={doc.id} style={styles.docCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={uiT('m0475', { p0: doc.title })}
                onPress={() => openDocument(doc)}
                style={styles.docRow}
              >
                <Ionicons
                  name={doc.type === 'pdf' ? 'document-text-outline' : 'image-outline'}
                  size={22}
                  color={colors.primary}
                />
                <View style={styles.docText}>
                  <Text style={styles.docTitle} numberOfLines={2}>
                    {doc.title}
                  </Text>
                  <Text style={styles.docMeta}>
                    {projectDocumentService?.documentTypeLabel(doc.type) ?? doc.type}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
              <View style={styles.docActions}>
                <Button
                  title={uiT('m0494')}
                  variant="ghost"
                  onPress={() => setRenameTarget(doc)}
                />
                <Button
                  title={uiT('m0728')}
                  variant="ghost"
                  onPress={() => confirmDelete(doc)}
                />
              </View>
            </Card>
          ))}
          <Button
            title={uiT('m0175')}
            variant="secondary"
            onPress={showAddMenu}
            disabled={importing}
          />
        </>
      )}

      <PromptModal
        visible={renameTarget != null}
        title={uiT('m0494')}
        defaultValue={renameTarget?.title ?? ''}
        onCancel={() => setRenameTarget(null)}
        onSubmit={(value) => {
          if (!renameTarget || !projectDocumentService) return;
          try {
            projectDocumentService.rename(renameTarget.id, projectId, value);
            setRenameTarget(null);
            onChanged();
          } catch (err) {
            const message = err instanceof Error ? err.message : uiT('m0370');
            Alert.alert(uiT('m0484'), message);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.subtitle, color: colors.text },
  emptyCard: { gap: spacing.sm },
  emptyTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  emptyText: { ...typography.body, color: colors.textSecondary },
  docCard: { gap: spacing.xs },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  docText: { flex: 1, gap: 2 },
  docTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  docMeta: { ...typography.caption, color: colors.textMuted },
  docActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
