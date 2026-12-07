/**
 * Russian UI labels for persisted domain codes.
 */

import { catalogs } from '@/i18n/dictionaries';
import { APP_LOCALES } from '@/i18n/locale';
import { getActiveLocale, uiT } from '@/i18n/runtime';
import type { MessageKey } from '@/i18n/dictionaries';
import type { CraftType, ProjectStatus } from './codes';

export function getCraftTypeLabels (): Record<CraftType, string> {
  return {
    knitting: uiT('m0680'),
    crochet: uiT('m0288'),
  };
}

export function getProjectStatusLabels (): Record<ProjectStatus, string> {
  return {
    planned: uiT('m0232'),
    active: uiT('m0144'),
    paused: uiT('m0490'),
    completed: uiT('m0148'),
    archived: uiT('m0079'),
  };
}

/** @deprecated Prefer getCraftTypeLabels(); kept for call sites that read labels at render. */
export const CRAFT_TYPE_LABELS: Record<CraftType, string> = {
  get knitting () {
    return uiT('m0680');
  },
  get crochet () {
    return uiT('m0288');
  },
};

/** @deprecated Prefer getProjectStatusLabels(); getters keep locale switches current. */
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  get planned () {
    return uiT('m0232');
  },
  get active () {
    return uiT('m0144');
  },
  get paused () {
    return uiT('m0490');
  },
  get completed () {
    return uiT('m0148');
  },
  get archived () {
    return uiT('m0079');
  },
};

/** Statuses shown in create/edit form (no archived). */
export const EDITABLE_PROJECT_STATUSES = [
  'planned',
  'active',
  'paused',
  'completed',
] as const satisfies readonly ProjectStatus[];

export function getProjectTypePresets (): string[] {
  return [
    uiT('m0628'),
    uiT('m0265'),
    uiT('m0807'),
    uiT('m0808'),
    uiT('m0424'),
    uiT('m0095'),
    uiT('m0236'),
    uiT('m0508'),
    uiT('m0194'),
  ];
}

export const PROJECT_TYPE_PRESETS = [
  'Свитер',
  'Кардиган',
  'Шапка',
  'Шарф',
  'Носки',
  'Варежки',
  'Игрушка',
  'Плед',
  'Другое',
] as const;

export type ProjectTypePreset = (typeof PROJECT_TYPE_PRESETS)[number];

/** Canonical Russian stored default. Existing rows keep this value. */
export const DEFAULT_PART_NAME = 'Основная часть';
/** Canonical Russian stored default. Existing rows keep this value. */
export const DEFAULT_COUNTER_NAME = 'Ряд';
/** English stored default written only for newly created parts. */
export const DEFAULT_PART_NAME_EN = 'Main part';
/** English stored default written only for newly created counters. */
export const DEFAULT_COUNTER_NAME_EN = 'Row';

/** Localized default part name written only when a new project is created. */
export function getDefaultPartNameForCreate (): string {
  return getActiveLocale() === 'ru' ? DEFAULT_PART_NAME : uiT('defaults.part');
}

/** Localized default counter name written only when a new counter is created. */
export function getDefaultCounterNameForCreate (): string {
  return getActiveLocale() === 'ru' ? DEFAULT_COUNTER_NAME : uiT('defaults.counter');
}

export function getCraftTypeLabel(craftType: CraftType): string {
  return getCraftTypeLabels()[craftType];
}

export function getProjectStatusLabel(status: ProjectStatus): string {
  return getProjectStatusLabels()[status];
}

function isKnownDefaultName (name: string, key: MessageKey): boolean {
  return APP_LOCALES.some((locale) => catalogs[locale][key] === name);
}

/** Display label for a stored default part/counter name when it is still the system default. */
export function localizeStoredDefaultName (name: string): string {
  if (
    name === DEFAULT_PART_NAME ||
    name === DEFAULT_PART_NAME_EN ||
    isKnownDefaultName(name, 'defaults.part')
  ) {
    return uiT('defaults.part');
  }
  if (
    name === DEFAULT_COUNTER_NAME ||
    name === DEFAULT_COUNTER_NAME_EN ||
    isKnownDefaultName(name, 'defaults.counter')
  ) {
    return uiT('defaults.counter');
  }
  return name;
}

/** Display label for a stored quick-start project name when it is still the system default. */
export function localizeStoredProjectName (name: string): string {
  if (
    name === 'Моё вязание' ||
    name === 'My knitting' ||
    isKnownDefaultName(name, 'defaults.quickStart')
  ) {
    return uiT('defaults.quickStart');
  }
  return name;
}
