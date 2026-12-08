import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Expo app config — overlays store identity onto static app.json.
 *
 * Development / Metro:
 *   APP_VARIANT=development
 *   APP_STORE=rustore|googleplay   (optional; defaults to rustore)
 *
 * Production:
 *   APP_VARIANT=production
 *   APP_STORE=rustore|googleplay
 *
 * Isolated QA:
 *   APP_VARIANT=qa
 *   APP_STORE=rustore|googleplay
 *
 * NOTE: Do not import TypeScript modules from `src/` here. Expo compiles
 * app.config.ts to a temporary CJS file that can only `require` plain JS.
 * Keep variant/store resolution inlined (mirrors `src/config/*`).
 */

type StoreId = 'rustore' | 'googleplay';
type AppVariant = 'development' | 'qa' | 'production';

const QA_APPLICATION_ID = 'com.calculatorplatform.knitcounter.qa';

function resolveAppVariantForConfig(
  raw: string | undefined,
  options: { requireExplicit: boolean }
): AppVariant {
  const trimmed = raw?.trim().toLowerCase();
  if (
    trimmed === 'development' ||
    trimmed === 'qa' ||
    trimmed === 'production'
  ) {
    return trimmed;
  }
  if (trimmed) {
    throw new Error(
      `Invalid APP_VARIANT value: ${JSON.stringify(raw)}. Expected "development", "qa", or "production".`
    );
  }
  if (options.requireExplicit) {
    throw new Error(
      `APP_VARIANT must be "development", "qa", or "production" (got: ${JSON.stringify(raw ?? '')})`
    );
  }
  return 'development';
}

function resolveStoreIdForConfig(
  raw: string | undefined,
  options: { requireExplicit: boolean; developmentDefault: StoreId }
): StoreId {
  const trimmed = raw?.trim().toLowerCase();
  if (trimmed === 'rustore' || trimmed === 'googleplay') {
    return trimmed;
  }
  if (options.requireExplicit) {
    throw new Error(
      `APP_STORE must be "rustore" or "googleplay" (got: ${JSON.stringify(raw ?? '')})`
    );
  }
  if (trimmed === undefined || trimmed === '') {
    return options.developmentDefault;
  }
  throw new Error(
    `Invalid APP_STORE value: ${JSON.stringify(raw)}. Expected "rustore" or "googleplay".`
  );
}

export default ({ config }: ConfigContext): ExpoConfig => {
  // Release config evaluation (NODE_ENV=production) must not silently become
  // a development/RuStore build when APP_VARIANT / APP_STORE are omitted.
  const isReleaseConfig = process.env.NODE_ENV === 'production';
  const appVariant = resolveAppVariantForConfig(process.env.APP_VARIANT, {
    requireExplicit: isReleaseConfig,
  });
  const isProduction = appVariant === 'production';
  const isQa = appVariant === 'qa';
  const storeId = resolveStoreIdForConfig(process.env.APP_STORE, {
    requireExplicit: isProduction || isQa,
    developmentDefault: 'rustore',
  });

  const previousExtra =
    config.extra && typeof config.extra === 'object' ? config.extra : {};

  // Mirror STORE_CONFIGS after G2.5.6c (both stores open). Cannot import src/.
  const adsEnabled = true;
  // QA of both stores must not initialize native AppMetrica.
  const analyticsEnabled = !isQa;

  // Keep android.package (= Java/Kotlin namespace + BuildConfig) unchanged for
  // QA. applicationId is overridden to *.qa by withQaApplicationId so the
  // installed package never replaces production RuStore.
  const next: ExpoConfig = {
    ...(config as ExpoConfig),
    name: isQa
      ? `${(config as ExpoConfig).name ?? 'Вязальня'} QA`
      : (config as ExpoConfig).name,
    scheme: isQa ? 'knitcounterqa' : config.scheme,
    extra: {
      ...previousExtra,
      appVariant,
      storeId,
      optionalAdsEnabled: adsEnabled,
      optionalAnalyticsEnabled: analyticsEnabled,
      adsUseDemo: isQa,
      qaApplicationId: isQa ? QA_APPLICATION_ID : undefined,
    },
  };
  return next;
};
