/**
 * Phase R2 — quick start, resume last project, first-run hint, restore sanitizing.
 */

import initSqlJs from 'sql.js';

import {
  createQuickStartProject,
  pickContinueProject,
  QUICK_START_PROJECT_NAME,
} from '@/activation/quickStart';
import {
  bindActivationSettings,
  dismissFirstRunHint,
  getLastKnitProjectId,
  isFirstRunHintDismissed,
  resetActivationSettingsForTests,
  setLastKnitProjectId,
} from '@/activation/settings';
import { sanitizeSettingsAfterRestore } from '@/backup/applyBackup';
import { createDatabaseFromClient } from '@/db/database';
import { createSqlJsAdapter } from '@/db/sqlJsAdapter';
import type { SqlDatabase } from '@/db/types';
import { DEFAULT_COUNTER_NAME, DEFAULT_PART_NAME } from '@/domain/labels';
import { SettingsRepository } from '@/repositories/SettingsRepository';
import { ProjectService } from '@/services/ProjectService';
import {
  bindUsageAnalytics,
  hasCounterBeenUsed,
  noteCounterUsed,
  resetUsageAnalyticsForTests,
} from '@/services/UsageAnalytics';
import type { KnittingProject } from '@/domain/types';

async function openTestDb(): Promise<SqlDatabase> {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return createDatabaseFromClient(createSqlJsAdapter(raw));
}

function projectStub(
  id: string,
  updatedAt: string
): KnittingProject {
  return {
    id,
    name: id,
    projectType: null,
    craftType: 'knitting',
    status: 'active',
    startedAt: updatedAt,
    completedAt: null,
    notes: null,
    photoUri: null,
    createdAt: updatedAt,
    updatedAt,
  };
}

describe('R2 quick start and resume', () => {
  afterEach(() => {
    resetActivationSettingsForTests();
    resetUsageAnalyticsForTests();
  });

  it('creates a default project without a filled card', async () => {
    const db = await openTestDb();
    const created = createQuickStartProject(new ProjectService(db));
    expect(created.project.name).toBe(QUICK_START_PROJECT_NAME);
    expect(created.project.status).toBe('active');
    expect(created.defaultPart.name).toBe(DEFAULT_PART_NAME);
    expect(created.primaryCounter.name).toBe(DEFAULT_COUNTER_NAME);
    expect(created.primaryCounter.currentValue).toBe(0);
  });

  it('resumes the last knitted project when it is still active', () => {
    const older = projectStub('a', '2026-01-01T00:00:00.000Z');
    const newer = projectStub('b', '2026-02-01T00:00:00.000Z');
    expect(pickContinueProject([newer, older], 'a')?.id).toBe('a');
    expect(pickContinueProject([newer, older], 'missing')?.id).toBe('b');
    expect(pickContinueProject([], 'a')).toBeNull();
  });

  it('persists last knit project and first-run skip in settings', async () => {
    const db = await openTestDb();
    const settings = new SettingsRepository(db);
    bindActivationSettings(settings);
    expect(isFirstRunHintDismissed()).toBe(false);
    dismissFirstRunHint();
    expect(isFirstRunHintDismissed()).toBe(true);
    setLastKnitProjectId('proj-1');
    expect(getLastKnitProjectId()).toBe('proj-1');
  });

  it('drops a dangling last-knit project id after restore', async () => {
    const db = await openTestDb();
    const settings = new SettingsRepository(db);
    settings.setSetting('activation.last_knit_project_id', 'gone');
    sanitizeSettingsAfterRestore(db);
    expect(settings.getSetting('activation.last_knit_project_id')).toBeNull();
  });

  it('marks the first counter use without duplicating the install flag', async () => {
    const db = await openTestDb();
    bindUsageAnalytics(new SettingsRepository(db));
    expect(hasCounterBeenUsed()).toBe(false);
    noteCounterUsed();
    expect(hasCounterBeenUsed()).toBe(true);
    noteCounterUsed();
    expect(hasCounterBeenUsed()).toBe(true);
  });
});
