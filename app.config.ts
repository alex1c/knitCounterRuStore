import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Expo app config — overlays store identity onto static app.json.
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
 * Keep store resolution inlined (mirrors `src/config/store.ts`).
 */

type StoreId = 'rustore' | 'googleplay';

const QA_APPLICATION_ID = 'com.calculatorplatform.knitcounter.qa';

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
      `APP_STORE must be "rustore" or "googleplay" for production (got: ${JSON.stringify(raw ?? '')})`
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
  const variantRaw = process.env.APP_VARIANT?.trim().toLowerCase();
  const isProduction = variantRaw === 'production';
  // Internal device-QA APK: separate package, demo ads, embedded JS.
  // Never used for store submission.
  const isQa = variantRaw === 'qa';
  const storeId = resolveStoreIdForConfig(process.env.APP_STORE, {
    requireExplicit: isProduction || isQa,
    developmentDefault: 'rustore',
  });

  const previousExtra =
    config.extra && typeof config.extra === 'object' ? config.extra : {};

  const appVariant = isProduction
    ? 'production'
    : isQa
      ? 'qa'
      : 'development';

  const adsEnabled = storeId === 'rustore';
  const analyticsEnabled = storeId === 'rustore';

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
