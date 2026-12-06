/**
 * Process-level protection for import, backup, restore, and other
 * critical writes. Interstitials must not cover these operations.
 */

let protectedDepth = 0;
let backupBusy = false;
let importBusy = false;

export const CriticalOperationGate = {
  enter(): void {
    protectedDepth += 1;
  },

  exit(): void {
    protectedDepth = Math.max(0, protectedDepth - 1);
  },

  setBackupBusy(value: boolean): void {
    backupBusy = value;
  },

  setImportBusy(value: boolean): void {
    importBusy = value;
  },

  isBlocked(): boolean {
    return protectedDepth > 0 || backupBusy || importBusy;
  },

  resetForTests(): void {
    protectedDepth = 0;
    backupBusy = false;
    importBusy = false;
  },
};
