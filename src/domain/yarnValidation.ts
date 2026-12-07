/**
 * Yarn inventory validation helpers.
 */

import { uiT } from '@/i18n/runtime';
import { DomainValidationError } from './validation';
import { skeinsToMilliskeins } from '@/utils/yarnQuantity';

/** Validates yarn name is non-empty. */
export function validateYarnName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new DomainValidationError(uiT('m0751'), 'name');
  }
  return trimmed;
}

/** Validates quantity in milliskeins is non-negative integer. */
export function validateQuantityMilliskeins(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new DomainValidationError(
      uiT('m0275'),
      field
    );
  }
}

/** Parses fractional skein input to milliskeins. */
export function parseSkeinQuantityInput(input: string): number {
  const trimmed = input.trim();
  if (trimmed === '') {
    throw new DomainValidationError(uiT('m0748'), 'quantity');
  }
  const normalized = trimmed.replace(',', '.');
  if (!/^\d+(\.\d{1,3})?$/.test(normalized)) {
    throw new DomainValidationError(uiT('m0397'), 'quantity');
  }
  const skeins = Number(normalized);
  if (!Number.isFinite(skeins) || skeins < 0) {
    throw new DomainValidationError(
      uiT('m0275'),
      'quantity'
    );
  }
  return skeinsToMilliskeins(skeins);
}

/** Validates optional positive integer metadata (grams/meters). */
export function validateOptionalPositiveInt(
  value: number | null | undefined,
  field: string
): void {
  if (value == null) return;
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new DomainValidationError(
      `${field} must be a positive integer`,
      field
    );
  }
}

/** Validates optional price in minor units. */
export function validateOptionalPriceMinor(value: number | null | undefined): void {
  if (value == null) return;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new DomainValidationError(
      uiT('m0790'),
      'purchasePriceMinor'
    );
  }
}
