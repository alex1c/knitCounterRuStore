/**
 * Russian UI labels for persisted domain codes.
 */

import { uiT } from '@/i18n/runtime';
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

/** Persisted default part name. Display copy is translated separately. */
export const DEFAULT_PART_NAME = 'Основная часть';
/** Persisted default primary counter name. */
export const DEFAULT_COUNTER_NAME = 'Ряд';

export function getCraftTypeLabel(craftType: CraftType): string {
  return getCraftTypeLabels()[craftType];
}

export function getProjectStatusLabel(status: ProjectStatus): string {
  return getProjectStatusLabels()[status];
}

/** Display label for a stored default part/counter name when it is still the system default. */
export function localizeStoredDefaultName (name: string): string {
  if (name === DEFAULT_PART_NAME) {
    return uiT('m0456');
  }
  if (name === DEFAULT_COUNTER_NAME) {
    return uiT('m0617');
  }
  return name;
}
