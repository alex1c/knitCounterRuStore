# Phase R3.2.3 — Banner-only release mitigation

Branch: `release/rustore-1.1.0`  
Baseline SHA: `f852bee40e23f4965984ddf81fa25cbf6f678ab0`  
Release: `1.1.0`

## Open defect

| ID | Status | Summary |
|---|---|---|
| QA-FS-01 | Open | On OPPO Android 16, a demo interstitial from Yandex SDK 8.7.0 could not be closed for more than 215 seconds. `AdActivity` controls had `visibility=GONE`. |

R3.2.1 left the cause **INCONCLUSIVE**. The leading hypothesis remains SDK or creative. R3.2.2 could not test SDK 8.7.1 because the official React Native bridge is still 8.7.0. This phase does not re-investigate QA-FS-01.

## Temporary mitigation

Release 1.1.0 is banner-only.

- `INTERSTITIAL_ENABLED = false` in `src/monetization/config.ts`
- Disabled interstitial skips native loader create, preload, request, and show
- `InterstitialAdService.tryShow` returns immediately, so natural leave does not wait on fullscreen
- Banner flags stay enabled: `KNIT_SCREEN_BANNER_ENABLED` and `DOCUMENT_VIEWER_BANNER_ENABLED`
- SDK init, consent values, production IDs, cooldown, session cap, and interstitial lifecycle code stay in place

## Re-enable conditions

Turn `INTERSTITIAL_ENABLED` back to `true` only after all of the following:

1. QA-FS-01 has an accepted fix or an owner-approved residual risk.
2. The Yandex React Native bridge and Android SDK versions used by the build are an officially supported pair.
3. On OPPO Android 16, two interstitial presentations show a visible close control, dismiss, and return to the app.
4. Banner placements, including knitting and PDF, still load after the interstitial change.
5. Targeted monetization tests, typecheck, and lint pass on the re-enable commit.

Until then, keep interstitial disabled and leave the stored IDs and policy unchanged.

## Unchanged

SDK `yandex-mobile-ads` 8.7.0, `setUserConsent(false)`, privacy texts, database schema, release identity `1.1.0` / versionCode `2` / `com.calculatorplatform.knitcounter`, and product flows.

No AAB, merge to `main`, or publication in this phase.
