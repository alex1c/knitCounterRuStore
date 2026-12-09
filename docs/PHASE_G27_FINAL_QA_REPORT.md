# G2.7 / G2.7.1 final QA status

**NOT READY FOR GOOGLE PLAY** — required installed-RuStore UI/data regression could not be completed.

Source tested/built: `fddb4ca73ca2faaa5893017dfc8c0eef45ed2890`, branch `feature/google-play-adaptation`. G2.7.1 test fixes are pushed. This closeout changes documentation only.

## Automated checks

- Targeted four formerly failing suites: 24/24 PASS.
- Full Jest: 41 suites, 371/371 PASS, with production native tree prepared before tests. No concurrent Jest/prebuild.
- Typecheck and lint PASS after test changes.
- i18n validation: prior G2.7 PASS, 961 keys / ten locales; unchanged catalogs not revalidated unnecessarily.
- Google Play source and fresh production prebuild release validators PASS.
- No app functional code, consent behavior, SDK, production ad units, signing keys or release gates changed. Interstitial remains disabled.

## OPPO QA

Device: OPPO CPH2687, serial 6af40c5. Google Play QA release APK built successfully using normal Gradle signing configuration, installed with `adb install -r` only into `com.calculatorplatform.knitcounter.qa`, version 1.1.0 (2), targetSdk 36.

- Launch and consent-v2 notice: PASS. Notice explicitly separate from optional personalization/analytics.
- Personalization denied and analytics disabled through Privacy: PASS UI; demo banner still observed. QA analytics no-op is covered by native-call Jest assertions, not a real AppMetrica upload.
- Demo banner visually confirmed on main/calculator/PDF screens. No interstitial observed; disabled configuration also validated.
- Created `G271 OPPO smoke`; incremented row to 3; force-stopped and reopened QA: project and row 3 retained.
- Imperial gauge: 20.32 stitches/4 in; formula `24 / 4.72 in x4`. Metric gauge: 20 stitches/10 cm; formula `24 / 12 cm x10`.
- DE/JA/RU/EN switched successfully; inspected language-screen captures. No critical issue there. JA long tab label truncation and an existing RU project-type label in EN were observed as noncritical; left unchanged.
- Exported backup to Documents and restored the same QA backup: success dialog. Backup contained 2 projects and 1 yarn; restore was confined to QA. Subsequently attached a synthetic single-page PDF and visually confirmed its actual page text in the app viewer.
- QA APK packaged 64-bit library preliminary 16 KB check: 48 checked, 0 failed. Four unaligned experimental node_modules binaries were unused, not packaged. This is NOT a production AAB or bundletool compatibility result.

## Stop condition: installed production-package baseline

The existing `com.calculatorplatform.knitcounter` package was not replaced, cleared or uninstalled. Version 1.1.0 (2), first install/last update 2026-12-06 19:41:47 remained unchanged. QA has a separate applicationId/provider authorities.

When opened for required RuStore regression, the existing package reported `Unable to load script` (missing Metro/bundled JS). `dumpsys package` confirms `DEBUGGABLE`. It is an installed development build, so this is an environment/baseline limitation, not evidence that the QA build corrupted production data. No valid before/after UI/data comparison is possible from that broken baseline. Absence of the QA test-project name on an error screen is not treated as proof of isolation.

Do not claim that installed RuStore data was fully verified. No database reset, restore or edits were performed against that package. No Metro was started to substitute the candidate code into its runtime, and no replacement install was attempted.

Production AAB build had been started after QA; it was explicitly cancelled once this mandatory regression limitation was identified. Fresh production prebuild had passed validation. No completed Google Play production AAB is delivered, published or declared ready.

AAB path / size / SHA256 / signer / bundletool verification: **N/A — not completed**. Existing release artifacts remain unmodified. Resumption requires a valid, owner-provided installed-release baseline or an explicitly agreed alternative isolation check that preserves existing app data. No broader re-audit is required.

Local evidence: `.qa-tmp/g271/` (screenshots, selected XML, synthetic PDF and recovered installed QA APK). Do not publish device screenshots/XML without inspecting them for personal system UI. Production `android/` is currently generated; no Jest was run against a simultaneously changing native tree.
