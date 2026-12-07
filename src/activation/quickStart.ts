/**
 * Quick-start helpers that reuse the existing project/counter model.
 */

import { getActiveLocale, uiT } from '@/i18n/runtime';
import type { KnittingProject } from '@/domain/types';
import type { ProjectService } from '@/services/ProjectService';

/** Canonical Russian quick-start name. Existing projects keep this stored value. */
export const QUICK_START_PROJECT_NAME = 'Моё вязание';
/** English quick-start name written only for newly created projects. */
export const QUICK_START_PROJECT_NAME_EN = 'My knitting';

/** Localized quick-start name for a newly created project. */
export function getQuickStartProjectName (): string {
  return getActiveLocale() === 'ru'
    ? QUICK_START_PROJECT_NAME
    : uiT('defaults.quickStart');
}

/**
 * Creates an active project with the default part and primary counter.
 * Does not require the full project card.
 */
export function createQuickStartProject(service: ProjectService) {
  return service.createProjectWithDefaults({
    name: getQuickStartProjectName(),
    craftType: 'knitting',
    status: 'active',
    projectType: null,
  });
}

/**
 * Picks the project to resume: last knitted if still active, otherwise
 * the most recently updated active project.
 */
export function pickContinueProject(
  activeProjects: KnittingProject[],
  lastKnitProjectId: string | null
): KnittingProject | null {
  if (activeProjects.length === 0) return null;
  if (lastKnitProjectId) {
    const remembered = activeProjects.find((p) => p.id === lastKnitProjectId);
    if (remembered) return remembered;
  }
  return activeProjects[0] ?? null;
}
