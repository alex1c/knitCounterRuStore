/**
 * Backup / restore screen — create archive and replace-restore from .knitbackup.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import type { BackupPreview } from '@/backup/types';
import { CriticalOperationGate } from '@/monetization/CriticalOperationGate';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { BackupService } from '@/services/BackupService';
import { formatDateTimeRu } from '@/utils/numeric';
import { colors, spacing, typography } from '@/theme/tokens';

/** Maps restore errors to coarse categories — never sends the raw message. */
function categorizeRestoreFailure(
  message: string
): 'invalid_backup' | 'unsupported_version' | 'file_error' | 'database_error' | 'unknown' {
  const m = message.toLowerCase();
  if (
    m.includes(uiT('m0099')) ||
    m.includes('version') ||
    m.includes(uiT('m0410')) ||
    m.includes(uiT('m0405'))
  ) {
    return 'unsupported_version';
  }
  if (
    m.includes(uiT('m0109')) ||
    m.includes('foreign') ||
    m.includes('sqlite') ||
    m.includes('database')
  ) {
    return 'database_error';
  }
  if (
    m.includes(uiT('m0766')) ||
    m.includes(uiT('m0075')) ||
    m.includes('file') ||
    m.includes('zip') ||
    m.includes(uiT('m0568')) ||
    m.includes(uiT('m0582')) ||
    m.includes('path')
  ) {
    return 'file_error';
  }
  if (
    m.includes(uiT('m0519')) ||
    m.includes(uiT('m0392')) ||
    m.includes(uiT('m0479')) ||
    m.includes(uiT('m0388')) ||
    m.includes('invalid') ||
    m.includes('manifest') ||
    m.includes('data.json')
  ) {
    return 'invalid_backup';
  }
  return 'unknown';
}

function PreviewCard({ preview }: { preview: BackupPreview }) {
  return (
    <Card style={styles.previewCard}>
      <Text style={styles.previewTitle}>{uiT('m0662')}</Text>
      <Text style={styles.previewLine}>
        {uiT('backup.date', { p0: formatDateTimeRu(preview.createdAt) })}
      </Text>
      <Text style={styles.previewLine}>{uiT('backup.projects', { p0: preview.projectCount })}</Text>
      <Text style={styles.previewLine}>{uiT('backup.yarn', { p0: preview.yarnCount })}</Text>
      <Text style={styles.previewLine}>
        {uiT('backup.diary', { p0: preview.diaryCount })}
      </Text>
      <Text style={styles.previewLine}>{uiT('backup.documents', { p0: preview.documentCount })}</Text>
      <Text style={styles.previewLine}>
        {uiT('backup.files', { p0: preview.filesPresent })}
        {preview.filesMissing > 0
          ? uiT('m0006', { p0: preview.filesMissing })
          : ''}
      </Text>
      {preview.warnings.length > 0 ? (
        <Text style={styles.warning}>
          {uiT('backup.warnings', { p0: preview.warnings.length })}
        </Text>
      ) : null}
    </Card>
  );
}

export default function BackupScreen() {
  useOptionalI18n();
  const { db, notifyDataReset } = useDatabase();
  const [busy, setBusy] = useState<'create' | 'pick' | 'restore' | null>(null);
  const [pending, setPending] = useState<{
    preview: BackupPreview;
    archiveBytes: Uint8Array;
  } | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const service = db ? new BackupService(db) : null;

  useEffect(() => {
    CriticalOperationGate.setBackupBusy(busy != null);
    return () => {
      CriticalOperationGate.setBackupBusy(false);
    };
  }, [busy]);

  const handleCreate = async () => {
    if (!service || busy) return;
    setBusy('create');
    setStatus(uiT('m0663'));
    setPending(null);
    try {
      const result = await service.createBackup();
      Analytics.backupCreated();
      setStatus(null);
      await service.saveBackup(result.archiveBytes, result.fileName);
      service.cleanupTempBackups();
      Alert.alert(
        uiT('m0149'),
        result.manifest.files_missing > 0
          ? uiT('m0283', { p0: result.fileName, p1: result.manifest.files_missing })
          : uiT('m0611', { p0: result.fileName })
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : uiT('m0375');
      setStatus(null);
      Alert.alert(uiT('m0484'), message);
    } finally {
      setBusy(null);
    }
  };

  const handlePick = async () => {
    if (!service || busy) return;
    setBusy('pick');
    setStatus(null);
    try {
      const picked = await service.pickAndPreview();
      setPending(picked);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : uiT('m0369');
      if (message !== uiT('m0135')) {
        Alert.alert(uiT('m0484'), message);
      }
      setPending(null);
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = () => {
    if (!service || !pending || busy) return;
    Alert.alert(
      uiT('m0116'),
      uiT('m0713'),
      [
        { text: uiT('m0477'), style: 'cancel' },
        {
          text: uiT('m0114'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setBusy('restore');
              setStatus(uiT('m0113'));
              Analytics.restoreStarted();
              try {
                const result = service.restoreFromArchive(pending.archiveBytes);
                Analytics.restoreSucceeded();
                notifyDataReset();
                setPending(null);
                setStatus(null);
                const warnText =
                  result.warnings.length > 0
                    ? uiT('m0001', { p0: result.warnings.slice(0, 3).join('; ') })
                    : '';
                Alert.alert(
                  uiT('m0117'),
                  uiT('m0155', { p0: warnText }),
                  [
                    {
                      text: 'OK',
                      onPress: () => router.replace('/(tabs)'),
                    },
                  ]
                );
              } catch (err) {
                const message =
                  err instanceof Error
                    ? err.message
                    : uiT('m0359');
                Analytics.restoreFailed(categorizeRestoreFailure(message));
                setStatus(null);
                Alert.alert(uiT('m0485'), message);
              } finally {
                setBusy(null);
              }
            })();
          },
        },
      ]
    );
  };

  return (
    <Screen scroll={false}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{uiT('m0608')}</Text>
        <Text style={styles.hint}>
		{uiT('m0284')}</Text>

        <Button
          title={uiT('m0671')}
          onPress={() => void handleCreate()}
          disabled={busy != null}
        />
        <Button
          title={uiT('m0115')}
          variant="secondary"
          onPress={() => void handlePick()}
          disabled={busy != null}
        />

        {busy ? (
          <View style={styles.busy} accessibilityLabel={status ?? uiT('m0139')}>
            <ActivityIndicator size="large" color={colors.primary} />
            {status ? <Text style={styles.busyText}>{status}</Text> : null}
          </View>
        ) : null}

        {pending ? (
          <View style={styles.pending}>
            <PreviewCard preview={pending.preview} />
            <Text style={styles.replaceWarning}>
		{uiT('m0118')}</Text>
            <Button
              title={uiT('m0114')}
              onPress={handleRestore}
              disabled={busy != null}
            />
            <Button
              title={uiT('m0477')}
              variant="ghost"
              onPress={() => setPending(null)}
              disabled={busy != null}
            />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  hint: {
    ...typography.body,
    color: colors.textSecondary,
  },
  busy: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  busyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  pending: {
    gap: spacing.md,
  },
  previewCard: {
    gap: spacing.xs,
  },
  previewTitle: {
    ...typography.subtitle,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  previewLine: {
    ...typography.body,
    color: colors.text,
  },
  warning: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  replaceWarning: {
    ...typography.body,
    color: colors.danger,
    fontWeight: '600',
  },
});
