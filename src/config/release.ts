/**
 * Production release metadata shared by validation and later listing work.
 * Store-specific URLs come from `getActiveStoreConfig()` / STORE_CONFIGS.
 *
 * Pattern adapted from shiftCalendarRuStore `src/config/release.ts`.
 */

import { getActiveStoreConfig } from './active-store';
import { ANDROID_PACKAGE_ID, QA_APPLICATION_ID } from './store';

/** Static identity shared across stores. Version stays at the RuStore 1.1.0 baseline in G2.1. */
export const releaseIdentity = {
  appDisplayName: 'Вязальня',
  androidPackage: ANDROID_PACKAGE_ID,
  qaApplicationId: QA_APPLICATION_ID,
  versionName: '1.1.0',
  versionCode: 2,
  developerName: 'ForestMusic',
} as const;

/**
 * Live release metadata. Support/privacy/store URLs follow the active store.
 * Kept as a getter object so tests can override the active store.
 */
export const releaseConfig = {
  get appDisplayName() {
    return getActiveStoreConfig().appDisplayName;
  },
  get androidPackage() {
    return releaseIdentity.androidPackage;
  },
  get versionName() {
    return releaseIdentity.versionName;
  },
  get versionCode() {
    return releaseIdentity.versionCode;
  },
  get developerName() {
    return releaseIdentity.developerName;
  },
  get developerUrl() {
    return getActiveStoreConfig().developerUrl;
  },
  get otherAppsUrl() {
    return getActiveStoreConfig().otherAppsUrl;
  },
  get supportEmail() {
    return getActiveStoreConfig().supportEmail;
  },
  get privacyPolicyUrl() {
    return getActiveStoreConfig().privacyPolicyUrl;
  },
  get privacyPolicyUrlStatus() {
    return getActiveStoreConfig().privacyPolicyUrlStatus;
  },
  get appUrl() {
    return getActiveStoreConfig().appUrl;
  },
  get appUrlVerifiedLive() {
    return getActiveStoreConfig().appUrlVerifiedLive;
  },
  get storeCtaUrl() {
    return getActiveStoreConfig().storeCtaUrl;
  },
  get storeId() {
    return getActiveStoreConfig().storeId;
  },
  get storeName() {
    return getActiveStoreConfig().storeName;
  },
  get optionalAdsEnabled() {
    return getActiveStoreConfig().optionalAdsEnabled;
  },
  get optionalAnalyticsEnabled() {
    return getActiveStoreConfig().optionalAnalyticsEnabled;
  },
} as const;
