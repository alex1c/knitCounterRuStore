/**
 * APP_VARIANT resolution for Knit Counter store builds.
 *
 * Known values: development | qa | production.
 * Unknown values, including typos, always fail.
 * Missing APP_VARIANT may fall back to development only outside the release path.
 */

export type AppVariant = 'development' | 'qa' | 'production';

export const APP_VARIANTS: readonly AppVariant[] = [
  'development',
  'qa',
  'production',
];

export type ResolveAppVariantOptions = {
  /**
   * When true, a missing APP_VARIANT fails instead of using development.
   * Release / NODE_ENV=production / non-dev bundles must set this.
   */
  requireExplicit?: boolean;
};

/** True when the value is a known APP_VARIANT. */
export function isAppVariant(value: string): value is AppVariant {
  return (
    value === 'development' || value === 'qa' || value === 'production'
  );
}

/**
 * Resolves APP_VARIANT.
 * Typos such as "prodution" never become development.
 */
export function resolveAppVariant(
  raw: string | undefined,
  options: ResolveAppVariantOptions = {}
): AppVariant {
  const requireExplicit = options.requireExplicit === true;
  const trimmed = raw?.trim().toLowerCase();

  if (trimmed && isAppVariant(trimmed)) {
    return trimmed;
  }

  if (trimmed) {
    throw new Error(
      `Invalid APP_VARIANT value: ${JSON.stringify(raw)}. Expected "development", "qa", or "production".`
    );
  }

  if (requireExplicit) {
    throw new Error(
      `APP_VARIANT must be "development", "qa", or "production" (got: ${JSON.stringify(raw ?? '')})`
    );
  }

  return 'development';
}

/** Production and QA builds must name both the variant and the store. */
export function requiresExplicitStoreForVariant(
  variant: AppVariant
): boolean {
  return variant === 'production' || variant === 'qa';
}
