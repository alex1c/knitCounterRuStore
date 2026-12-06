/**
 * Quick-start helpers that reuse the existing project/counter model.
 */

import type { KnittingProject } from '@/domain/types';
import type { ProjectService } from '@/services/ProjectService';

/** Default name for a one-tap knitting start. The user can rename later. */
export const QUICK_START_PROJECT_NAME = 'Моё вязание';

/**
 * Creates an active project with the default part and primary counter.
 * Does not require the full project card.
 */
export function createQuickStartProject(service: ProjectService) {
  return service.createProjectWithDefaults({
    name: QUICK_START_PROJECT_NAME,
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
