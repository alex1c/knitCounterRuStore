# Phase G2.5.6a — Privacy Center and Data Safety

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `c45137437f56ffde97ec4d038912b3711745b994`  
**Date:** 2026-12-08  
**Prerequisite:** G2.5.5 and G2.4.9 APPROVE (no re-audit)

## Summary

Prepared publish-ready Privacy Center EN/RU for consent policy v2, a final Play Data Safety answer table for the **target monetized** build, a Play ad-unit connection map, and a synchronous gate-flip plan. **No SDK activation, no APK/AAB, no consent architecture changes.**

Owner strategy respected: ads enabled by default where not prohibited; no new voluntary restrictions.

## Deliverables

| Deliverable | Path |
|---|---|
| Privacy Center EN (ready HTML) | `docs/privacy-center/knitcounter/index.html` |
| Privacy Center RU (ready HTML) | `docs/privacy-center/knitcounter/ru.html` |
| Publish instructions | `docs/PHASE_G256A_PUBLISH_INSTRUCTIONS.md` |
| Data Safety Console table | `docs/PHASE_G256A_DATA_SAFETY_ANSWERS.md` |
| Play placements / wiring map | `docs/PHASE_G256A_PLAY_AD_UNITS_MAP.md` |
| Sync gate-flip plan | `docs/PHASE_G256A_GATE_FLIP_PLAN.md` |
| Local policy mirror | `docs/privacy.md` (updated to v2) |

Inputs reused: `PHASE_G252_PRIVACY_CENTER_UPDATE.md`, `PHASE_G252_DATA_SAFETY_DRAFT.md`, ForestMusic Privacy Center workflow, Shift Calendar Data Safety / privacy samples (adapted, not copied), live Knit Privacy Center page, Yandex Ads + AppMetrica official Data safety pages.

## Cross-check notes (no new legal research)

- Yandex Ads: Device/other IDs Yes (with permission); precise/approx location No unless `locationConsent` (Knit keeps false); purpose Advertising.  
- AppMetrica: App interactions via custom events when enabled; crash/diagnostics/IDs per vendor default; purposes Analytics (+ vendor marketing row as applicable).  
- Google Play: declare collection/sharing for SDKs that run; Contains ads = Yes only for monetized AAB; deletion via email + local clear.

## Explicit non-goals (honored)

- No Play `optionalAdsEnabled` / `optionalAnalyticsEnabled` flip  
- No new ad unit IDs invented without cabinet  
- No APK/AAB  
- No consent code refactor  
- No repeat global legal research; §7 counsel items remain open

## Next owner steps

1. Copy HTML into `ForestMusicLanding` and run manual Timeweb deploy.  
2. Confirm Play banner unit IDs (reuse `19973799` or create Play-specific).  
3. Paste Data Safety for the monetized AAB.  
4. Execute `PHASE_G256A_GATE_FLIP_PLAN.md` in one activation commit, then QA, then AAB.
