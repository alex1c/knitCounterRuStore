/**
 * In-app privacy entry for Вязальня.
 *
 * The published ForestMusic policy is the canonical public URL.
 * The offline screen remains available when the network is unavailable.
 */

/** Expo Router path for the in-app privacy screen. */
export const IN_APP_PRIVACY_HREF = '/privacy';

/** Published Russian policy on the ForestMusic Privacy Center. */
export const PUBLISHED_PRIVACY_POLICY_URL =
  'https://forest-music.ru/privacy/knitcounter/ru.html';

/** Published English policy on the ForestMusic Privacy Center. */
export const PUBLISHED_PRIVACY_POLICY_EN_URL =
  'https://forest-music.ru/privacy/knitcounter/';

/** Support contact already used on the RuStore listing. */
export const PRIVACY_CONTACT_EMAIL = 'rustore-alex1c@yandex.ru';

/** Official Yandex privacy policy. */
export const YANDEX_PRIVACY_POLICY_URL =
  'https://yandex.ru/legal/confidential/';

/** Official Yandex Mobile Ads SDK agreement. */
export const YANDEX_MOBILE_ADS_AGREEMENT_URL =
  'https://yandex.ru/legal/mobileads_sdk_agreement/';

/** Official AppMetrica / Yandex.Metrica processing terms. */
export const APPMETRICA_AGREEMENT_URL =
  'https://yandex.ru/legal/metrica_agreement/';

/**
 * Documented mismatches that remain after the ForestMusic page is published.
 * Keep this list aligned with the R3.1.3 report.
 */
export const PRIVACY_POLICY_MISMATCHES = [
  'The RuStore listing does not show a privacy-policy URL.',
  'The store card lists only files/documents access and does not mention AppMetrica or Yandex Mobile Ads.',
] as const;

/** True after the ForestMusic policy URL is published and wired. */
export function hasPublishedPrivacyPolicyUrl(): boolean {
  return true;
}
