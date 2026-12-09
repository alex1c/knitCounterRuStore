# G2.7.1 — Final build test blockers

Baseline: 13e009f1573f9f99931d3e3b5909bd1b7a6b71d3.

- Privacy: stale test expected superseded local draft wording. Check consent v2, honest SDK consent controls, disabled interstitial and vendor/canonical URLs instead. Product policy unchanged.
- Catalog count: stale G2.4 snapshot (936); approved consent additions bring count to 961. Assert 961 and exact per-locale key parity plus existing completeness/placeholder checks.
- Native identity: environment contamination from QA android/ and overlapping prebuild/Jest. No assertion relaxed. Completed Google Play production prebuild before all Jest runs; native test passes unchanged.
- AppMetrica: stale tests omitted explicit analytics grant and expected Play permanently disabled. Assert both production stores remain silent before grant, activate/report after grant and stop sending after withdrawal. Both QA stores remain no-op even on attempted grant.

No application, consent, SDK, signing, ad-unit or gate code changed. Interstitial remains off.

Validation: targeted four suites 24/24 PASS; full Jest 41 suites 371/371 PASS; typecheck and lint PASS. No Jest/prebuild overlap. Release APK/AAB and OPPO QA are subsequent G2.7 steps, not claimed complete here.
