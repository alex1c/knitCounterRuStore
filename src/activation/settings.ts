/**
 * Local activation settings for quick start and resume.
 * Stored in app_settings; no schema change.
 */

import type { SettingsRepository } from '@/repositories/SettingsRepository';

export const ACTIVATION_SETTING_KEYS = {
  lastKnitProjectId: 'activation.last_knit_project_id',
  firstRunHintDismissed: 'activation.first_run_hint_dismissed',
} as const;

let settings: SettingsRepository | null = null;

/** Bind settings after the local database is ready. */
export function bindActivationSettings(repo: SettingsRepository): void {
  settings = repo;
}

function read(key: string): string | null {
  try {
    return settings?.getSetting(key)?.value ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    settings?.setSetting(key, value);
  } catch {
    // Activation persistence must never block knitting
  }
}

/** Remembers the last project opened in knitting mode. */
export function setLastKnitProjectId(projectId: string): void {
  write(ACTIVATION_SETTING_KEYS.lastKnitProjectId, projectId);
}

/** Returns the last knitting project id, if still stored. */
export function getLastKnitProjectId(): string | null {
  const value = read(ACTIVATION_SETTING_KEYS.lastKnitProjectId);
  return value && value.length > 0 ? value : null;
}

/** True when the first-run hint was skipped or completed. */
export function isFirstRunHintDismissed(): boolean {
  return read(ACTIVATION_SETTING_KEYS.firstRunHintDismissed) === '1';
}

/** Hides the first-run hint after skip or start. */
export function dismissFirstRunHint(): void {
  write(ACTIVATION_SETTING_KEYS.firstRunHintDismissed, '1');
}

/** Test helper. */
export function resetActivationSettingsForTests(): void {
  settings = null;
}
