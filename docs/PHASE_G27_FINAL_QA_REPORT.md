# G2.7 / G2.7.1 final QA status

**READY FOR GOOGLE PLAY** — G2.7.2 artifact verification complete; no publication performed.

Source tested/built: `fddb4ca73ca2faaa5893017dfc8c0eef45ed2890`, branch `feature/google-play-adaptation`. G2.7.1 test fixes are pushed. G2.7.2 source/artifact baseline: `a6fce026b0d96bc86c191e5e7d6611eccd897205`; final commit changes this report only.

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

## G2.7.2 — isolation and accepted limitation

The previous debug-package launch limitation is superseded by the owner-approved system-level isolation check. No repeat Jest or physical smoke was performed. No package was launched, installed, replaced, cleared or removed in G2.7.2; no Metro was started.

OPPO package manager evidence:

| Package | UID | Private data directory |
| --- | ---: | --- |
| com.calculatorplatform.knitcounter | 10588 | /data/user/0/com.calculatorplatform.knitcounter |
| com.calculatorplatform.knitcounter.qa | 10589 | /data/user/0/com.calculatorplatform.knitcounter.qa |

Each package registers nine authorities; sets are disjoint and every authority is prefixed by its own applicationId. This includes blob, sharing, filesystem, WebView, startup, AppMetrica and Yandex providers. Both packages coexist successfully. Production package lastUpdateTime remains 2026-12-06 19:41:47. No shared UID/data directory or provider collision was observed. FAST AVD was unnecessary.

Limitation: no byte-for-byte production database comparison or runtime walkthrough of the existing development package. Private sandbox separation is supported by distinct UIDs/dataDir and authorities; inability to launch the old DEBUGGABLE package is not a release blocker per G2.7.2 instruction.

## Signed Google Play production AAB

Clean production prebuild completed before Gradle. Prebuild and release-stage config validation PASS. `app:bundleRelease` succeeded in 10m 46s using existing external production signing configuration. SDK, consent, gates and ad IDs are unchanged. Interstitial remains off.

- Build source SHA: `a6fce026b0d96bc86c191e5e7d6611eccd897205` (same app code as tested fddb4ca).
- File: `release-artifacts/google-play/knitcounter-googleplay-1.1.0-v2.aab`.
- Size: **91996208 bytes** (87.73 MiB).
- SHA256: `8f48931a3645eec8e3be6867041f5dcb8a996a8c0c475d9a77ff42e8b0b90369`.
- Certificate SHA256: `C1:34:95:5E:85:FA:6F:E9:21:E9:93:34:E5:73:20:78:46:AF:6A:86:B6:D3:41:04:C7:48:90:AA:6C:F7:80:92`, matches recorded R3.4 release certificate.
- Identity from bundletool manifest: `com.calculatorplatform.knitcounter`, versionCode **2**, versionName **1.1.0**, minSdk **24**, targetSdk **36**.
- Manifest debuggable/testOnly: absent/false. Embedded Expo config: appVariant=production, storeId=googleplay, adsUseDemo=false, optionalAdsEnabled=true, optionalAnalyticsEnabled=true; qaApplicationId absent.
- Production Play ad-unit mapping, honest consent controls and disabled interstitial checked by existing release validator; QA/demo literals in inactive shared code are not treated as an active QA configuration.
- Bundletool 1.17.2 validate PASS; manifest and bundle config dumped.
- Bundle config uses `PAGE_ALIGNMENT_16K`, uncompressed native libraries. Direct inspection of every PT_LOAD segment in all **48** bundled arm64-v8a/x86_64 ELF libraries: alignment >=16384. Existing native validator also PASS; four unused experimental node_modules binaries are not packaged.
- `jarsigner -verify`: jar verified. Existing self-signed upload certificate/no timestamp warnings noted. This JDK also warns about JarInputStream ZIP-entry ordering; JarFile signature verification and bundletool validation succeeded. No signature digest failure was reported.
- Permissions inspected: network/Wi-Fi, download, vibration, wake lock, AD_ID, install referrer, private dynamic receiver permission, legacy READ/WRITE_EXTERNAL_STORAGE (maxSdk 32). No location, camera, microphone, contacts, SYSTEM_ALERT_WINDOW or billing permission introduced.

## Evidence and scope

Local evidence `.qa-tmp/g272/`: isolation package dumps/JSON, build log, bundletool manifest/config, artifact-inspection JSON, native alignment log. Existing `.qa-tmp/g271/` contains prior accepted physical smoke evidence. AAB and SHA256 sidecar remain local release artifacts; only the report is committed. No AAB upload/publication or Console configuration changes were performed. Console submission declarations and Play signing/distribution acceptance remain owner/platform steps; READY here means the requested technical QA/build checks passed, not that Play has accepted or published the release.
