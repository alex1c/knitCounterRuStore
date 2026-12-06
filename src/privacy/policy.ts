/**
 * In-app privacy entry for Вязальня.
 *
 * A public ForestMusic policy URL is not published yet. The app therefore
 * exposes an offline privacy screen from «Ещё». GitHub Pages HTML/Markdown
 * sources live in docs/privacy/ until a public URL is enabled.
 */

/** Expo Router path for the in-app privacy screen. */
export const IN_APP_PRIVACY_HREF = '/privacy';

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
 * Candidate GitHub Pages URL. Files are prepared in docs/privacy/, but
 * Pages is not enabled and the store listing still has no public policy URL.
 */
export const GITHUB_PAGES_PRIVACY_CANDIDATE_URL =
  'https://alex1c.github.io/knitCounterRuStore/privacy/';

/**
 * Documented mismatches between the current app and store/privacy surfaces.
 * Keep this list aligned with the R3.1.3 report.
 */
export const PRIVACY_POLICY_MISMATCHES = [
  'No published Vyazalnya policy exists on https://forest-music.ru/privacy/.',
  'The RuStore listing does not show a privacy-policy URL.',
  'The store card lists only files/documents access and does not mention AppMetrica or Yandex Mobile Ads.',
  'GitHub Pages HTML/Markdown sources are prepared locally and are not published.',
] as const;

/** True only after a real public policy URL is published and wired. */
export function hasPublishedPrivacyPolicyUrl(): boolean {
  return false;
}
