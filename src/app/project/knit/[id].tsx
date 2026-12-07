/**
 * Active knitting screen — counter, rules, linked patterns, timer.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBanner } from '@/components/ads/AppBanner';
import { RowRuleBanner } from '@/components/knitting/RowRuleBanner';
import { KnittingDocumentPickerModal } from '@/components/knitting/KnittingDocumentPickerModal';
import {
  localizeStoredDefaultName,
  localizeStoredProjectName,
} from '@/domain/labels';
import type { Counter, KnittingSession, ProjectDocument } from '@/domain/types';
import { useProjectDetail } from '@/hooks/useProjectDetail';
import { setLastKnitProjectId } from '@/activation/settings';
import { KNIT_SCREEN_BANNER_ENABLED } from '@/monetization/config';
import { KnittingActivityGate } from '@/monetization/KnittingActivityGate';
import { useDatabase } from '@/providers/DatabaseProvider';
import {
  formatDuration,
} from '@/repositories/KnittingSessionRepository';
import { Analytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import {
  hasCounterBeenUsed,
  noteCounterUsed,
  noteProjectResumed,
  shouldEmitProjectResumed,
} from '@/services/UsageAnalytics';
import { colors, spacing, typography } from '@/theme/tokens';
import {
  formatCounterProgress,
  formatLinkedRepeatProgress,
  formatRepeatProgress,
  isLinkedCounter,
} from '@/utils/counterDisplay';
import { enqueueCounterMutation } from '@/utils/counterQueue';
import { hapticCounterAdjust, hapticIncrementSuccess } from '@/utils/haptics';

const KEEP_AWAKE_TAG = 'knitting-mode';

export default function KnittingScreen() {
  useOptionalI18n();
  const { id, counterId: initialCounterId } = useLocalSearchParams<{
    id: string;
    counterId?: string;
  }>();
  const insets = useSafeAreaInsets();
  const { detail, reload } = useProjectDetail(id);
  const { counterRepository, projectService, knittingSessionRepository } =
    useDatabase();

  const [activeCounterId, setActiveCounterId] = useState<string | null>(null);
  const [displayCounter, setDisplayCounter] = useState<Counter | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeSession, setActiveSession] = useState<KnittingSession | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [docPickerVisible, setDocPickerVisible] = useState(false);
  const [counterAlreadyUsed, setCounterAlreadyUsed] = useState(() =>
    hasCounterBeenUsed()
  );
  /** Row value at session start — used only for privacy-safe rowsDelta buckets. */
  const [sessionStartRow, setSessionStartRow] = useState<number | null>(null);
  /** One project_resumed event per knitting visit, not per counter/timer change. */
  const resumeNotedRef = useRef(false);
  /**
   * Snapshot whether the project already had progress on the first
   * successful detail read of this visit. Later 0 → 1 → 2 reloads must
   * not turn a new project into a resumed project.
   */
  const resumeEvaluatedRef = useRef(false);

  const counters = detail?.counters;
  const parts = detail?.parts;
  const project = detail?.project;
  const rules = useMemo(() => detail?.rules ?? [], [detail?.rules]);
  const documents = useMemo(
    () => detail?.documents ?? [],
    [detail?.documents]
  );

  const countableCounters = useMemo(
    () => (counters ?? []).filter((c) => !isLinkedCounter(c)),
    [counters]
  );

  const linkedCounters = useMemo(
    () => (counters ?? []).filter((c) => isLinkedCounter(c)),
    [counters]
  );

  const resolvedCounterId = useMemo(() => {
    if (activeCounterId) return activeCounterId;
    const initial = counters?.find((c) => c.id === initialCounterId);
    if (initialCounterId && initial && !isLinkedCounter(initial)) {
      return initialCounterId;
    }
    const primary = countableCounters.find((c) => c.isPrimary);
    return primary?.id ?? countableCounters[0]?.id ?? null;
  }, [activeCounterId, initialCounterId, counters, countableCounters]);

  const displayFromRepo = useMemo(() => {
    if (!resolvedCounterId || !counters) return null;
    return counters.find((counter) => counter.id === resolvedCounterId) ?? null;
  }, [resolvedCounterId, counters]);

  useEffect(() => {
    if (displayFromRepo) {
      queueMicrotask(() => setDisplayCounter(displayFromRepo));
    }
  }, [displayFromRepo]);

  useEffect(() => {
    if (!id || !knittingSessionRepository) return;
    const session = knittingSessionRepository.getActiveSession(id);
    queueMicrotask(() => {
      setActiveSession(session);
      setElapsed(session ? knittingSessionRepository.getElapsedSeconds(session) : 0);
      // Sync interstitial gate if a timer was already running
      if (session?.isActive) {
        KnittingActivityGate.setActiveTimer(id);
      }
    });
  }, [id, knittingSessionRepository, detail?.totalKnittingSeconds]);

  useEffect(() => {
    if (!activeSession?.isActive || !knittingSessionRepository) return;
    const tick = setInterval(() => {
      setElapsed(knittingSessionRepository.getElapsedSeconds(activeSession));
    }, 1000);
    return () => clearInterval(tick);
  }, [activeSession, knittingSessionRepository]);

  useEffect(() => {
    KnittingActivityGate.setOnKnitScreen(true);
    if (id) setLastKnitProjectId(id);
    return () => {
      KnittingActivityGate.setOnKnitScreen(false);
    };
  }, [id]);

  useEffect(() => {
    resumeNotedRef.current = false;
    resumeEvaluatedRef.current = false;
  }, [id]);

  useEffect(() => {
    if (!detail || resumeEvaluatedRef.current) return;
    // Decide resume only from the first successful project read of this visit.
    resumeEvaluatedRef.current = true;
    const hasProgress =
      detail.counters.some((counter) => counter.currentValue > 0) ||
      detail.totalKnittingSeconds > 0;
    if (
      shouldEmitProjectResumed({
        hasProgress,
        alreadyEmitted: resumeNotedRef.current,
      })
    ) {
      resumeNotedRef.current = true;
      noteProjectResumed();
    }
  }, [detail, id]);

  useFocusEffect(
    React.useCallback(() => {
      KnittingActivityGate.setOnKnitScreen(true);
      return () => {
        KnittingActivityGate.setOnKnitScreen(false);
      };
    }, [])
  );

  useEffect(() => {
    return () => {
      KnittingActivityGate.setOnKnitScreen(false);
      void InterstitialAdService.onKnitLeave();
    };
  }, []);

  useEffect(() => {
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, []);

  const activePart = useMemo(() => {
    if (!displayCounter?.projectPartId || !parts) return null;
    return parts.find((p) => p.id === displayCounter.projectPartId) ?? null;
  }, [displayCounter, parts]);

  const counterRules = useMemo(
    () => rules.filter((r) => r.counterId === resolvedCounterId),
    [rules, resolvedCounterId]
  );

  const runMutation = useCallback(
    async (fn: () => void) => {
      if (!resolvedCounterId || !counterRepository) return;
      setBusy(true);
      try {
        await enqueueCounterMutation(resolvedCounterId, () => {
          fn();
          noteCounterUsed();
          setCounterAlreadyUsed(true);
          const updated = counterRepository.getCounterById(resolvedCounterId);
          if (updated) setDisplayCounter(updated);
          if (project) projectService?.touchProject(project.id);
        });
        reload();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : uiT('m0363');
        Alert.alert(uiT('m0484'), message);
        reload();
      } finally {
        setBusy(false);
      }
    },
    [resolvedCounterId, counterRepository, project, projectService, reload]
  );

  const handleIncrement = useCallback(() => {
    if (!counterRepository || !resolvedCounterId) return;
    void runMutation(() => {
      counterRepository.incrementCounter(resolvedCounterId);
      void hapticIncrementSuccess();
    });
  }, [counterRepository, resolvedCounterId, runMutation]);

  const handleDecrement = useCallback(() => {
    if (!counterRepository || !resolvedCounterId) return;
    void runMutation(() => {
      counterRepository.decrementCounter(resolvedCounterId);
      void hapticCounterAdjust();
    });
  }, [counterRepository, resolvedCounterId, runMutation]);

  const handleUndo = useCallback(() => {
    if (!counterRepository || !resolvedCounterId) return;
    void runMutation(() => {
      counterRepository.undoLastChange(resolvedCounterId);
      void hapticCounterAdjust();
    });
  }, [counterRepository, resolvedCounterId, runMutation]);

  const handleTimerToggle = () => {
    if (!knittingSessionRepository || !id) return;
    if (activeSession?.isActive) {
      const stopped = knittingSessionRepository.stopSession(activeSession.id);
      const durationSeconds = stopped.durationSeconds ?? 0;
      const rowsDelta =
        sessionStartRow != null && displayCounter != null
          ? displayCounter.currentValue - sessionStartRow
          : null;
      KnittingActivityGate.setActiveTimer(null);
      Analytics.knittingSessionFinished({
        durationSeconds,
        rowsDelta,
        usedRules: counterRules.length > 0,
      });
      setActiveSession(null);
      setSessionStartRow(null);
      setElapsed(durationSeconds);
      reload();
    } else {
      const started = knittingSessionRepository.startSession(
        id,
        displayCounter?.projectPartId ?? undefined
      );
      KnittingActivityGate.setActiveTimer(id);
      Analytics.knittingSessionStarted();
      setSessionStartRow(displayCounter?.currentValue ?? null);
      setActiveSession(started);
      setElapsed(0);
    }
  };

  const openScheme = () => {
    if (documents.length === 0 || !id) return;
    if (documents.length === 1) {
      Analytics.documentOpened(documents[0].type);
      router.push(`/project/documents/${documents[0].id}?projectId=${id}`);
      return;
    }
    setDocPickerVisible(true);
  };

  const openDocumentFromPicker = (doc: ProjectDocument) => {
    setDocPickerVisible(false);
    if (!id) return;
    Analytics.documentOpened(doc.type);
    router.push(`/project/documents/${doc.id}?projectId=${id}`);
  };

  if (!project || !displayCounter) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <Text style={styles.loading}>{uiT('m0211')}</Text>
      </View>
    );
  }

  const progress = formatCounterProgress(displayCounter);
  const repeat = formatRepeatProgress(displayCounter);

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityLabel={uiT('m0341')}
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.projectName} numberOfLines={1}>
            {localizeStoredProjectName(project.name)}
          </Text>
          {activePart ? (
            <Text style={styles.partName} numberOfLines={1}>
              {localizeStoredDefaultName(activePart.name)}
            </Text>
          ) : null}
        </View>
        {documents.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uiT('m0692')}
            onPress={openScheme}
            style={styles.schemeBtn}
          >
            <Ionicons name="document-text-outline" size={22} color={colors.textSecondary} />
            <Text style={styles.schemeText}>{uiT('m0692')}</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityLabel={activeSession?.isActive ? uiT('m0461') : uiT('m0352')}
          onPress={handleTimerToggle}
          style={styles.timerBtn}
        >
          <Ionicons
            name={activeSession?.isActive ? 'pause-circle-outline' : 'timer-outline'}
            size={26}
            color={colors.textSecondary}
          />
          <Text style={styles.timerText}>
            {activeSession?.isActive ? formatDuration(elapsed) : uiT('m0705')}
          </Text>
        </Pressable>
      </View>

      {countableCounters.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {countableCounters.map((c) => {
            const selected = c.id === displayCounter.id;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setActiveCounterId(c.id);
                  setDisplayCounter(c);
                }}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextOn]}>
                  {c.name}: {c.currentValue}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <RowRuleBanner
        rules={counterRules}
        currentRow={displayCounter.currentValue}
      />

      <View style={styles.counterArea}>
        <Text style={styles.counterLabel}>{displayCounter.name}</Text>
        <Text
          style={styles.counterValue}
          accessibilityLabel={`${displayCounter.name} ${displayCounter.currentValue}`}
        >
          {displayCounter.currentValue}
        </Text>
        {progress ? <Text style={styles.progress}>{progress}</Text> : null}
        {repeat ? <Text style={styles.repeat}>{uiT('project.pattern', { p0: repeat })}</Text> : null}
        {linkedCounters.map((linked) => {
          const line = formatLinkedRepeatProgress(displayCounter, linked);
          return line ? (
            <Text key={linked.id} style={styles.linked}>
              {line}
            </Text>
          ) : null;
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={uiT('m0180')}
        disabled={busy}
        onPress={handleIncrement}
        style={({ pressed }) => [
          styles.incrementZone,
          pressed && styles.incrementPressed,
          busy && styles.incrementBusy,
        ]}
      >
        <Text style={styles.incrementText}>+1</Text>
        <Text style={styles.incrementHint}>{uiT('m0340')}</Text>
      </Pressable>

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={uiT('m0724')}
          disabled={busy || displayCounter.currentValue <= 0}
          onPress={handleDecrement}
          style={styles.secondaryBtn}
        >
          <Ionicons name="remove" size={28} color={colors.text} />
          <Text style={styles.secondaryLabel}>−1</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={uiT('m0478')}
          disabled={busy}
          onPress={handleUndo}
          style={styles.secondaryBtn}
        >
          <Ionicons name="arrow-undo-outline" size={24} color={colors.textSecondary} />
          <Text style={styles.secondaryLabel}>{uiT('m0477')}</Text>
        </Pressable>
      </View>

      {KNIT_SCREEN_BANNER_ENABLED && counterAlreadyUsed ? (
        <View style={styles.bannerSlot}>
          <AppBanner placement="knitting" reserveSlot />
        </View>
      ) : null}

      <KnittingDocumentPickerModal
        visible={docPickerVisible}
        documents={documents}
        onSelect={openDocumentFromPicker}
        onClose={() => setDocPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  loading: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    minHeight: 48,
  },
  backBtn: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  headerText: { flex: 1 },
  schemeBtn: { alignItems: 'center', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  schemeText: { ...typography.caption, color: colors.textMuted },
  projectName: { ...typography.subtitle, color: colors.text },
  partName: { ...typography.caption, color: colors.textMuted },
  timerBtn: { alignItems: 'center', minWidth: 56, minHeight: 44 },
  timerText: { ...typography.caption, color: colors.textMuted },
  chipRow: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: { ...typography.caption, color: colors.textSecondary },
  chipTextOn: { color: colors.primary, fontWeight: '600' },
  counterArea: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  counterLabel: {
    ...typography.subtitle,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  counterValue: {
    fontSize: 96,
    fontWeight: '700',
    lineHeight: 108,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  progress: { ...typography.subtitle, color: colors.primary, marginTop: spacing.sm },
  repeat: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  linked: { ...typography.body, color: colors.primary, marginTop: spacing.xs },
  incrementZone: {
    flex: 1,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
  },
  incrementPressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  incrementBusy: { opacity: 0.7 },
  incrementText: {
    fontSize: 64,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 72,
  },
  incrementHint: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.85)',
    marginTop: spacing.sm,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 72,
    minHeight: 56,
    gap: spacing.xs,
  },
  secondaryLabel: { ...typography.caption, color: colors.textSecondary },
  bannerSlot: {
    width: '100%',
    paddingTop: spacing.xs,
  },
});
