/**
 * G2.3 unit conversions, formula invariance, rounding, and preference persistence.
 */

import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import { BACKUP_FORMAT_VERSION } from '@/backup/constants';
import { createDatabaseFromClient } from '@/db/database';
import { createSqlJsAdapter } from '@/db/sqlJsAdapter';
import {
  DEFAULT_COUNTER_NAME,
  DEFAULT_COUNTER_NAME_EN,
  DEFAULT_PART_NAME,
  DEFAULT_PART_NAME_EN,
  getDefaultCounterNameForCreate,
  getDefaultPartNameForCreate,
  localizeStoredDefaultName,
} from '@/domain/labels';
import { calculateGauge } from '@/domain/calculators/gauge';
import { calculateStitchesForWidth } from '@/domain/calculators/stitchesForWidth';
import { calculateFinishedSize } from '@/domain/calculators/finishedSize';
import { formatCm, formatGaugePer10, formatGrams, formatMeters } from '@/domain/calculators/rounding';
import { KNITTING_NEEDLE_SIZES } from '@/domain/standards/needles';
import { CROCHET_HOOK_SIZES } from '@/domain/standards/hooks';
import { YARN_WEIGHT_CATEGORIES } from '@/domain/standards/yarnWeights';
import { US_UK_CROCHET_TERMS } from '@/domain/standards/crochetTerms';
import { setActiveLocaleForTests } from '@/i18n/runtime';
import {
  QUICK_START_PROJECT_NAME,
  QUICK_START_PROJECT_NAME_EN,
  getQuickStartProjectName,
} from '@/activation/quickStart';
import { ProjectService } from '@/services/ProjectService';
import { ProjectRepository } from '@/repositories/ProjectRepository';
import { SettingsRepository } from '@/repositories/SettingsRepository';
import {
  CM_PER_4_INCHES,
  CM_PER_INCH,
  GRAMS_PER_OUNCE,
  METERS_PER_YARD,
  cmToIn,
  gToOz,
  gaugeCountToPer10Cm,
  inToCm,
  lengthInputToCm,
  mToYd,
  ozToG,
  per10CmToPer4In,
  per4InToPer10Cm,
  ydToM,
} from '@/units/convert';
import {
  formatCanonicalLengthInput,
  formatCanonicalWeightInput,
} from '@/units/displayInput';
import { formatGaugeCount, formatLengthCm, formatWeightG } from '@/units/format';
import {
  parseLengthCmInput,
  parseWeightGInput,
  parseYarnLengthMInput,
} from '@/units/parse';
import {
  UNIT_SETTING_KEY,
  readUnitSystem,
  writeUnitSystem,
} from '@/units/settings';
import { setActiveUnitSystemForTests } from '@/units/runtime';
import { parseFlexibleNumber } from '@/utils/numeric';
import initSqlJs from 'sql.js';

async function openTestDatabase() {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return createDatabaseFromClient(createSqlJsAdapter(raw));
}

describe('G2.3 international units', () => {
  afterEach(() => {
    setActiveLocaleForTests('ru');
    setActiveUnitSystemForTests('metric');
  });

  it('keeps schema 6 and backup format v1', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
    expect(BACKUP_FORMAT_VERSION).toBe(1);
  });

  it('uses exact conversion constants without intermediate rounding', () => {
    expect(CM_PER_INCH).toBe(2.54);
    expect(GRAMS_PER_OUNCE).toBe(28.349523125);
    expect(METERS_PER_YARD).toBe(0.9144);
    expect(CM_PER_4_INCHES).toBe(10.16);
    expect(inToCm(1)).toBe(2.54);
    expect(cmToIn(2.54)).toBe(1);
    expect(ozToG(1)).toBe(28.349523125);
    expect(gToOz(28.349523125)).toBe(1);
    expect(ydToM(1)).toBe(0.9144);
    expect(mToYd(0.9144)).toBe(1);
  });

  it('keeps gauge 10 cm / 4 in conversion exact', () => {
    expect(per10CmToPer4In(20)).toBe(20.32);
    expect(per4InToPer10Cm(20.32)).toBe(20);
    expect(gaugeCountToPer10Cm(20, 4, 'imperial')).toBe(20 / 10.16 * 10);
    expect(gaugeCountToPer10Cm(20, 10, 'metric')).toBe(20);
  });

  it('preserves metric calculator results after imperial input conversion', () => {
    const widthCm = lengthInputToCm(cmToIn(10), 'imperial');
    const desiredCm = lengthInputToCm(cmToIn(48), 'imperial');
    const metric = calculateStitchesForWidth({
      gaugeStitches: 20,
      gaugeWidthCm: 10,
      desiredWidthCm: 48,
    });
    const viaImperial = calculateStitchesForWidth({
      gaugeStitches: 20,
      gaugeWidthCm: widthCm,
      desiredWidthCm: desiredCm,
    });
    expect(viaImperial.value.totalStitches).toBe(metric.value.totalStitches);
    expect(viaImperial.value.theoreticalBodyStitches).toBe(
      metric.value.theoreticalBodyStitches
    );

    const gaugeMetric = calculateGauge({
      sampleWidthCm: 10,
      sampleHeightCm: 10,
      stitchesCounted: 20,
      rowsCounted: 28,
    });
    const gaugeImperial = calculateGauge({
      sampleWidthCm: inToCm(4),
      sampleHeightCm: inToCm(4),
      stitchesCounted: 20 * (10.16 / 10),
      rowsCounted: 28 * (10.16 / 10),
    });
    expect(gaugeImperial.value.stitchesPer10Cm).toBeCloseTo(
      gaugeMetric.value.stitchesPer10Cm,
      10
    );
    expect(gaugeImperial.value.rowsPer10Cm).toBeCloseTo(
      gaugeMetric.value.rowsPer10Cm,
      10
    );

    const finished = calculateFinishedSize({
      stitchCount: 96,
      gaugeStitches: 20,
      gaugeWidthCm: 10,
    });
    const finishedImperial = calculateFinishedSize({
      stitchCount: 96,
      gaugeStitches: 20,
      gaugeWidthCm: lengthInputToCm(cmToIn(10), 'imperial'),
    });
    expect(finishedImperial.value.widthCm).toBeCloseTo(finished.value.widthCm, 10);
  });

  it('does not accumulate error when switching units through canonical values', () => {
    const canonicalCm = 12;
    const canonicalG = 100;
    for (let i = 0; i < 25; i += 1) {
      const imperialLength = formatCanonicalLengthInput(canonicalCm, 'imperial');
      const metricLength = formatCanonicalLengthInput(canonicalCm, 'metric');
      expect(lengthInputToCm(parseFlexibleNumber(metricLength) ?? -1, 'metric')).toBe(
        canonicalCm
      );
      expect(imperialLength).toBe(formatCanonicalLengthInput(canonicalCm, 'imperial'));
      const imperialWeight = formatCanonicalWeightInput(canonicalG, 'imperial');
      expect(imperialWeight).toBe(formatCanonicalWeightInput(canonicalG, 'imperial'));
    }
    expect(formatCanonicalLengthInput(canonicalCm, 'metric')).toBe('12');
  });

  it('accepts comma and dot decimals and rejects empty or invalid input', () => {
    expect(parseLengthCmInput('10,5', 'width', 'metric')).toBe(10.5);
    expect(parseLengthCmInput('10.5', 'width', 'metric')).toBe(10.5);
    expect(parseLengthCmInput('4', 'width', 'imperial')).toBe(10.16);
    expect(parseWeightGInput('1', 'weight', 'imperial')).toBe(28.349523125);
    expect(parseYarnLengthMInput('1', 'length', 'imperial')).toBe(0.9144);
    expect(() => parseLengthCmInput('', 'width', 'metric')).toThrow();
    expect(() => parseLengthCmInput('abc', 'width', 'metric')).toThrow();
    expect(() => parseLengthCmInput('10,,5', 'width', 'metric')).toThrow();
  });

  it('rounds only at display time and keeps canonical metric formatting', () => {
    setActiveUnitSystemForTests('metric');
    expect(formatCm(10.16)).toBe('10,2 см');
    expect(formatLengthCm(12.7, 1)).toBe('12,7 см');
    expect(formatGrams(100)).toBe('100 г');
    expect(formatMeters(25.5)).toBe('25,5 м');
    expect(formatGaugePer10(20, 'stitches')).toContain('20');

    setActiveUnitSystemForTests('imperial');
    expect(formatLengthCm(2.54, 2)).toBe('1 дюйм');
    expect(formatWeightG(28.349523125, 2)).toBe('1 унц.');
    expect(formatGaugeCount(20, 'stitches')).toContain('20,32');
    expect(formatGaugeCount(20, 'stitches')).toContain('20');
  });

  it('persists ui.units independently from locale', async () => {
    const db = await openTestDatabase();
    const settings = new SettingsRepository(db);
    expect(readUnitSystem(settings)).toBe('metric');
    writeUnitSystem(settings, 'imperial');
    expect(readUnitSystem(settings)).toBe('imperial');
    expect(settings.getSetting(UNIT_SETTING_KEY)?.value).toBe('imperial');
    writeUnitSystem(settings, 'metric');
    expect(readUnitSystem(settings)).toBe('metric');
  });

  it('localizes new defaults and leaves existing stored names unchanged', async () => {
    const db = await openTestDatabase();
    const projects = new ProjectService(db);
    const projectRepo = new ProjectRepository(db);

    setActiveLocaleForTests('ru');
    const ruProject = projects.createProjectWithDefaults({
      name: 'Старый проект',
    });
    expect(ruProject.defaultPart.name).toBe(DEFAULT_PART_NAME);
    expect(ruProject.primaryCounter.name).toBe(DEFAULT_COUNTER_NAME);

    setActiveLocaleForTests('en');
    expect(getDefaultPartNameForCreate()).toBe(DEFAULT_PART_NAME_EN);
    expect(getDefaultCounterNameForCreate()).toBe(DEFAULT_COUNTER_NAME_EN);
    expect(getQuickStartProjectName()).toBe(QUICK_START_PROJECT_NAME_EN);
    const enProject = projects.createProjectWithDefaults({
      name: 'New scarf',
    });
    expect(enProject.defaultPart.name).toBe(DEFAULT_PART_NAME_EN);
    expect(enProject.primaryCounter.name).toBe(DEFAULT_COUNTER_NAME_EN);

    expect(projectRepo.getProjectById(ruProject.project.id)?.name).toBe(
      'Старый проект'
    );
    expect(ruProject.defaultPart.name).toBe(DEFAULT_PART_NAME);
    expect(localizeStoredDefaultName(DEFAULT_PART_NAME)).toBe('Main part');
    expect(localizeStoredDefaultName(DEFAULT_PART_NAME_EN)).toBe('Main part');
    expect(QUICK_START_PROJECT_NAME).toBe('Моё вязание');
  });

  it('keeps unpublished UK correspondences empty', () => {
    const nine = KNITTING_NEEDLE_SIZES.find((row) => row.mm === 9);
    const ten = KNITTING_NEEDLE_SIZES.find((row) => row.mm === 10);
    expect(nine?.uk).toBeNull();
    expect(ten?.uk).toBeNull();
    expect(CROCHET_HOOK_SIZES.every((row) => row.uk == null)).toBe(true);
    expect(YARN_WEIGHT_CATEGORIES.map((row) => row.id)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(US_UK_CROCHET_TERMS[1]).toEqual({
      us: 'single crochet (sc)',
      uk: 'double crochet (dc)',
    });
  });
});
