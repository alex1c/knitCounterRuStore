/**
 * G2.2 locale resolution, catalog parity, and language-switch persistence.
 */

import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import { BACKUP_FORMAT_VERSION } from '@/backup/constants';
import { assertCatalogCompleteness } from '@/i18n/dictionaries';
import {
  fallbackLocaleForStore,
  mapSystemLanguageTag,
  resolveAppLocale,
} from '@/i18n/locale';
import {
  LOCALE_SETTING_KEY,
  readLocalePreference,
  writeLocalePreference,
} from '@/i18n/settings';
import { setActiveLocaleForTests, uiT } from '@/i18n/runtime';
import { formatDayGroupLabel } from '@/utils/localDates';
import { formatDateTimeRu, formatNumberRu } from '@/utils/numeric';
import { formatSkeinQuantity } from '@/utils/yarnQuantity';
import {
  DEFAULT_COUNTER_NAME,
  DEFAULT_PART_NAME,
  localizeStoredDefaultName,
} from '@/domain/labels';
import { getGuideSection } from '@/guide/sections';
import { ProjectService } from '@/services/ProjectService';
import initSqlJs from 'sql.js';

import { createDatabaseFromClient } from '@/db/database';
import { createSqlJsAdapter } from '@/db/sqlJsAdapter';
import { ProjectRepository } from '@/repositories/ProjectRepository';
import { SettingsRepository } from '@/repositories/SettingsRepository';

async function openTestDatabase() {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return createDatabaseFromClient(createSqlJsAdapter(raw));
}

describe('G2.2 i18n foundation', () => {
  afterEach(() => {
    setActiveLocaleForTests('ru');
  });

  it('keeps schema 6 and backup format v1', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
    expect(BACKUP_FORMAT_VERSION).toBe(1);
  });

  it('resolves system language and store fallbacks', () => {
    expect(fallbackLocaleForStore('googleplay')).toBe('en');
    expect(fallbackLocaleForStore('rustore')).toBe('ru');
    expect(mapSystemLanguageTag('ru-RU', 'en')).toBe('ru');
    expect(mapSystemLanguageTag('en-US', 'ru')).toBe('en');
    expect(mapSystemLanguageTag('de-DE', 'en')).toBe('de');
    expect(mapSystemLanguageTag('nl-NL', 'en')).toBe('en');
    expect(mapSystemLanguageTag('nl-NL', 'ru')).toBe('ru');
    expect(resolveAppLocale('en', 'ru-RU', 'ru')).toBe('en');
    expect(resolveAppLocale('system', 'en-GB', 'ru')).toBe('en');
  });

  it('keeps catalog keys and placeholders in parity', () => {
    const result = assertCatalogCompleteness();
    expect(result.ok).toBe(true);
    expect(result.placeholderMismatches).toEqual([]);
  });

  it('switches display language without rewriting stored names', async () => {
    const db = await openTestDatabase();
    const settings = new SettingsRepository(db);
    writeLocalePreference(settings, 'en');
    expect(readLocalePreference(settings)).toBe('en');
    expect(settings.getSetting(LOCALE_SETTING_KEY)?.value).toBe('en');

    setActiveLocaleForTests('ru');
    expect(uiT('m0640')).toBe('Сегодня');
    setActiveLocaleForTests('en');
    expect(uiT('m0640')).toBe('Today');
    expect(formatDayGroupLabel('2026-09-02', new Date('2026-09-02T12:00:00'))).toBe(
      'Today'
    );
  });

  it('keeps stored project data while display labels follow RU/EN', async () => {
    const db = await openTestDatabase();
    const settings = new SettingsRepository(db);
    const projects = new ProjectService(db);
    const projectRepo = new ProjectRepository(db);
    const created = projects.createProjectWithDefaults({
      name: 'Мой шарф',
      notes: 'Личная заметка',
      projectType: 'Шарф',
    });

    writeLocalePreference(settings, 'en');
    setActiveLocaleForTests('en');

    const stored = projectRepo.getProjectById(created.project.id);
    expect(stored?.name).toBe('Мой шарф');
    expect(stored?.notes).toBe('Личная заметка');
    expect(stored?.projectType).toBe('Шарф');
    expect(created.defaultPart.name).toBe(DEFAULT_PART_NAME);
    expect(created.primaryCounter.name).toBe(DEFAULT_COUNTER_NAME);
    expect(readLocalePreference(settings)).toBe('en');

    expect(uiT('m0207')).toBe('More');
    expect(uiT('m0147')).toBe('Knitting');
    expect(uiT('m0288')).toBe('Crochet');
    expect(localizeStoredDefaultName(DEFAULT_PART_NAME)).toBe('Main part');
    expect(localizeStoredDefaultName(DEFAULT_COUNTER_NAME)).toBe('Row');
    expect(getGuideSection('quick-start')?.title).toBe('Quick start');
    expect(formatNumberRu(4.3, 1)).toBe('4.3');
    expect(formatSkeinQuantity(4300)).toMatch(/4\.3 skeins/);
    expect(formatDateTimeRu('2026-09-02T12:05:00.000Z')).toMatch(/September/);

    writeLocalePreference(settings, 'ru');
    setActiveLocaleForTests('ru');
    expect(projectRepo.getProjectById(created.project.id)?.name).toBe('Мой шарф');
    expect(uiT('m0207')).toBe('Ещё');
    expect(localizeStoredDefaultName(DEFAULT_PART_NAME)).toBe('Основная часть');
    expect(formatNumberRu(4.3, 1)).toBe('4,3');
    expect(formatSkeinQuantity(1000)).toBe('1 моток');
  });
});
