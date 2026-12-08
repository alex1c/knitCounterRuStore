# Privacy Center publish instructions — Knit Counter

**Canonical workflow:** ForestMusic Privacy Policy Center (`forestMusicDevTools` playbook).  
**Landing repo:** `alex1c/ForestMusicLanding`  
**Live URLs after deploy:**  
- EN: `https://forest-music.ru/privacy/knitcounter/`  
- RU: `https://forest-music.ru/privacy/knitcounter/ru.html`

## Source files in this app repo (ready to copy)

| File in Knit repo | Destination in Landing |
|---|---|
| `docs/privacy-center/knitcounter/index.html` | `public/privacy/knitcounter/index.html` |
| `docs/privacy-center/knitcounter/ru.html` | `public/privacy/knitcounter/ru.html` |

Shared stylesheet stays in Landing: `public/privacy/privacy.css` (do not fork into the app repo).

## Steps

1. **Copy** the two HTML files into `ForestMusicLanding` under `public/privacy/knitcounter/`.  
2. **Directory index:** ensure `public/privacy/index.html` still lists Knit Counter / Вязальня with both EN and RU links.  
3. **Local Landing checks:** `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`; confirm files exist under `dist/privacy/knitcounter/`.  
4. **Commit + push** to `ForestMusicLanding` `main`.  
5. **Manual deploy only:** GitHub → Actions → `deploy-timeweb.yml` → Run workflow → branch `main` → type confirmation `deploy`.  
6. **Smoke:** open EN and RU URLs on desktop + mobile; verify CSS, back-link to Privacy Center, and effective date **8 December 2026**.  
7. **App repo:** no URL constant change required (already points at these paths). Optionally refresh `docs/privacy.md` mirror (done in G2.5.6a).  
8. **Only then** proceed to Play unit confirmation + gate flip (`PHASE_G256A_GATE_FLIP_PLAN.md`).

## Guardrails

- Never `rsync --delete` against the Apache DocumentRoot.  
- Do not deploy Landing while unrelated production site changes are unreviewed.  
- Do not activate Play SDK gates before this publish succeeds.  
- Publishing the website is **not** an Android AAB/APK release.
