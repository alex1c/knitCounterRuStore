/**
 * Public config surface — store identity, release metadata, and SDK gates.
 */

export {
  areStoreAdsEnabled,
  areStoreAnalyticsEnabled,
  getActiveAppVariant,
  getActiveStoreConfig,
  getActiveStoreId,
  isQaAppVariant,
  requiresExplicitStoreId,
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from './active-store';
export {
  releaseConfig,
  releaseIdentity,
} from './release';
export {
  APP_VARIANTS,
  isAppVariant,
  requiresExplicitStoreForVariant,
  resolveAppVariant,
  type AppVariant,
  type ResolveAppVariantOptions,
} from './variant';
export {
  ANDROID_PACKAGE_ID,
  PUBLISHED_PRIVACY_POLICY_EN_URL,
  PUBLISHED_PRIVACY_POLICY_RU_URL,
  QA_APPLICATION_ID,
  STORE_CONFIGS,
  getStoreConfig,
  isGooglePlayAppUrl,
  isRustoreAppUrl,
  resolveStoreConfig,
  resolveStoreId,
  type PrivacyPolicyUrlStatus,
  type ResolveStoreIdOptions,
  type StoreConfig,
  type StoreId,
} from './store';
