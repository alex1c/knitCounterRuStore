/**
 * G2.4 ten-locale resolution, formatting, plurals, defaults, and fallback.
 */

import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import { BACKUP_FORMAT_VERSION } from '@/backup/constants';
import { assertCatalogCompleteness, catalogs } from '@/i18n/dictionaries';
import {
  APP_LOCALES,
  fallbackLocaleForStore,
  mapSystemLanguageTag,
  resolveAppLocale,
  toIntlLocale,
} from '@/i18n/locale';
import { pluralCategory } from '@/i18n/plural';
import { formatDateTime, formatNumber } from '@/i18n/format';
import { setActiveLocaleForTests, uiT } from '@/i18n/runtime';
import { setActiveStoreIdForTests } from '@/config/active-store';
import {
  formatMoneyMinor,
  formatSkeinQuantity,
  formatStoreMoneyLabel,
} from '@/utils/yarnQuantity';
import { calculateYarnRequirement } from '@/domain/calculators';
import {
  getDefaultCounterNameForCreate,
  getDefaultPartNameForCreate,
  localizeStoredDefaultName,
  localizeStoredProjectName,
} from '@/domain/labels';
import { getQuickStartProjectName } from '@/activation/quickStart';
import { ProjectService } from '@/services/ProjectService';
import { ProjectRepository } from '@/repositories/ProjectRepository';
import { translate } from '@/i18n/translate';
import initSqlJs from 'sql.js';
import { createDatabaseFromClient } from '@/db/database';
import { createSqlJsAdapter } from '@/db/sqlJsAdapter';

async function openTestDatabase() {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return createDatabaseFromClient(createSqlJsAdapter(raw));
}

const SAMPLE_KEYS = [
  'm0147',
  'm0288',
  'm0509',
  'units.needles',
  'units.hooks',
  'yarnWeight.4',
  'defaults.part',
  'm0473',
  'm0675',
] as const;

describe('G2.4 international localization', () => {
  afterEach(() => {
    setActiveLocaleForTests('ru');
    setActiveStoreIdForTests(null);
  });

  it('keeps schema 6 and backup format v1', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
    expect(BACKUP_FORMAT_VERSION).toBe(1);
    expect(APP_LOCALES).toHaveLength(10);
  });

  it('maps regional language tags and store fallbacks', () => {
    expect(mapSystemLanguageTag('de-AT', 'en')).toBe('de');
    expect(mapSystemLanguageTag('de-CH', 'ru')).toBe('de');
    expect(mapSystemLanguageTag('fr-CA', 'en')).toBe('fr');
    expect(mapSystemLanguageTag('es-MX', 'en')).toBe('es');
    expect(mapSystemLanguageTag('pt-PT', 'en')).toBe('pt-BR');
    expect(mapSystemLanguageTag('pt-BR', 'ru')).toBe('pt-BR');
    expect(mapSystemLanguageTag('it-IT', 'en')).toBe('it');
    expect(mapSystemLanguageTag('pl-PL', 'en')).toBe('pl');
    expect(mapSystemLanguageTag('tr-TR', 'en')).toBe('tr');
    expect(mapSystemLanguageTag('ja-JP', 'en')).toBe('ja');
    expect(mapSystemLanguageTag('nl-NL', 'en')).toBe('en');
    expect(mapSystemLanguageTag('nl-NL', 'ru')).toBe('ru');
    expect(fallbackLocaleForStore('googleplay')).toBe('en');
    expect(fallbackLocaleForStore('rustore')).toBe('ru');
    expect(resolveAppLocale('ja', 'de-DE', 'en')).toBe('ja');
    expect(resolveAppLocale('system', 'pl-PL', 'en')).toBe('pl');
  });

  it('keeps all ten catalogs complete with matching placeholders', () => {
    const result = assertCatalogCompleteness();
    expect(result.ok).toBe(true);
    expect(result.placeholderMismatches).toEqual([]);
    for (const locale of APP_LOCALES) {
      expect(Object.keys(catalogs[locale])).toHaveLength(961);
      expect(Object.keys(catalogs[locale]).sort()).toEqual(Object.keys(catalogs.ru).sort());
      for (const key of SAMPLE_KEYS) {
        expect(catalogs[locale][key].length).toBeGreaterThan(0);
      }
    }
  });

  it('falls back from a missing key through English then Russian', () => {
    expect(translate('de', 'm0640')).toBe(catalogs.de.m0640);
    expect(translate('ja', 'm0207')).toBe(catalogs.ja.m0207);
    expect(toIntlLocale('pt-BR')).toBe('pt-BR');
    expect(toIntlLocale('ja')).toBe('ja-JP');
  });

  it('formats numbers, dates, and skein plurals per locale', () => {
    expect(formatNumber(4.3, 1, 'de')).toBe('4,3');
    expect(formatNumber(4.3, 1, 'en')).toBe('4.3');
    expect(formatNumber(4.3, 1, 'ja')).toBe('4.3');
    expect(formatDateTime('2026-09-02T12:05:00.000Z', 'de')).toMatch(/September|2026/);
    expect(formatDateTime('2026-09-02T12:05:00.000Z', 'ja')).toMatch(/2026/);

    expect(pluralCategory('pl', 1)).toBe('one');
    expect(pluralCategory('pl', 2)).toBe('few');
    expect(pluralCategory('pl', 5)).toBe('many');
    expect(pluralCategory('fr', 0)).toBe('one');
    expect(pluralCategory('ja', 2)).toBe('other');
    expect(pluralCategory('tr', 1)).toBe('one');

    setActiveLocaleForTests('pl');
    expect(formatSkeinQuantity(1000)).toBe('1 motek');
    expect(formatSkeinQuantity(2000)).toBe('2 motki');
    expect(formatSkeinQuantity(5000)).toBe('5 motków');
    setActiveLocaleForTests('fr');
    expect(formatSkeinQuantity(1000)).toMatch(/1 pelote/);
    expect(formatSkeinQuantity(2000)).toMatch(/2 pelotes/);
    setActiveLocaleForTests('ja');
    expect(formatSkeinQuantity(2000)).toBe('2 玉');
  });

  it('writes localized defaults for new projects and keeps stored names', async () => {
    const db = await openTestDatabase();
    const projects = new ProjectService(db);
    const projectRepo = new ProjectRepository(db);

    setActiveLocaleForTests('de');
    expect(getDefaultPartNameForCreate()).toBe('Hauptteil');
    expect(getDefaultCounterNameForCreate()).toBe('Reihe');
    expect(getQuickStartProjectName()).toBe('Mein Strickprojekt');
    const created = projects.createProjectWithDefaults({ name: 'Alter Schal' });
    expect(created.defaultPart.name).toBe('Hauptteil');
    expect(created.primaryCounter.name).toBe('Reihe');

    setActiveLocaleForTests('ja');
    expect(localizeStoredDefaultName('Hauptteil')).toBe('メイン部分');
    expect(localizeStoredProjectName('Mein Strickprojekt')).toBe('自分の編み物');
    expect(projectRepo.getProjectById(created.project.id)?.name).toBe('Alter Schal');
    expect(uiT('m0147')).toBe('編み物');
    expect(uiT('m0509')).toBe('編み物のゲージ');
  });

  it('uses professional calculator and standards terms in every locale', () => {
    const expected: Record<string, { knit: string; crochet: string; gauge: string }> = {
      de: { knit: 'Stricken', crochet: 'Häkeln', gauge: 'Maschenprobe' },
      fr: { knit: 'Tricot', crochet: 'Crochet', gauge: 'Échantillon de tricot' },
      es: { knit: 'Tejido', crochet: 'Ganchillo', gauge: 'Tensión de tejido' },
      'pt-BR': { knit: 'Tricô', crochet: 'Crochê', gauge: 'Tensão do tricô' },
      it: { knit: 'Maglia', crochet: 'Uncinetto', gauge: 'Campione di maglia' },
      pl: { knit: 'Dzianie', crochet: 'Szydełkowanie', gauge: 'Próbka ściegu' },
      tr: { knit: 'Örgü', crochet: 'Tığ işi', gauge: 'Örgü sıkılığı' },
      ja: { knit: '編み物', crochet: 'かぎ針編み', gauge: '編み物のゲージ' },
    };
    for (const [locale, terms] of Object.entries(expected)) {
      expect(catalogs[locale as keyof typeof catalogs].m0147).toBe(terms.knit);
      expect(catalogs[locale as keyof typeof catalogs].m0288).toBe(terms.crochet);
      expect(catalogs[locale as keyof typeof catalogs].m0509).toBe(terms.gauge);
    }
  });

  it('keeps the ruble mark on RuStore and hides currency symbols on Google Play', () => {
    setActiveStoreIdForTests('rustore');
    setActiveLocaleForTests('ru');
    expect(formatMoneyMinor(35050)).toBe('350,5 ₽');
    expect(formatStoreMoneyLabel('m0788')).toBe('Цена за моток, ₽');
    expect(formatStoreMoneyLabel('m0688')).toBe('Стоимость');
    const rustoreCost = calculateYarnRequirement({
      mode: 'grams',
      requiredGrams: 450,
      weightPerSkeinG: 100,
      reservePercent: 10,
      pricePerSkeinMinor: 35050,
    });
    expect(rustoreCost.value.totalCostMinor).toBe(175250);
    expect(rustoreCost.explanation.some((line) => line.includes('₽'))).toBe(true);

    setActiveStoreIdForTests('googleplay');
    setActiveLocaleForTests('en');
    expect(formatMoneyMinor(35050)).toBe('350.5');
    expect(formatMoneyMinor(35050)).not.toContain('₽');
    expect(formatStoreMoneyLabel('m0788')).toBe('Price per skein');
    expect(formatStoreMoneyLabel('m0789')).toBe('Price per skein (optional)');
    expect(formatStoreMoneyLabel('m0688')).toBe('Cost');
    expect(formatStoreMoneyLabel('m0690', { p0: '350.50' })).toBe('Cost: 350.50');
    const playCost = calculateYarnRequirement({
      mode: 'grams',
      requiredGrams: 450,
      weightPerSkeinG: 100,
      reservePercent: 10,
      pricePerSkeinMinor: 35050,
    });
    expect(playCost.value.totalCostMinor).toBe(175250);
    expect(playCost.explanation.join(' ')).not.toContain('₽');

    setActiveLocaleForTests('ja');
    expect(formatStoreMoneyLabel('m0788')).toBe('1玉あたりの価格');
    expect(formatStoreMoneyLabel('m0789')).toBe('1玉あたりの価格（任意）');
    setActiveLocaleForTests('de');
    expect(formatStoreMoneyLabel('m0788')).toBe('Preis pro Knäuel');
    expect(formatStoreMoneyLabel('m0690', { p0: '350,50' })).toBe('Kosten: 350,50');
  });
});
