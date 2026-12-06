# Phase R2 — Product Activation & Retention

Branch: `release/rustore-1.1.0`  
Baseline SHA: `e47cdaae1d6fb0c9fbbf7458bc54108268653e17`

## Goal

Shorten the path to the first counted row and make it easy to resume the last active project.

## User path to the first row

### Before

1. Open the app on «Сегодня».
2. See an empty state and «Создать проект».
3. Fill the project card: name, type, craft, status, notes.
4. Land on the project card.
5. Tap «Продолжить вязание».
6. Tap «+1».

The guide lived only under «Ещё» and was easy to miss. Returning users had to find the project again.

### After

1. Open the app on «Сегодня».
2. Optional first-run card: «Начать вязание», «Как пользоваться», «Пропустить».
3. One tap on «Начать вязание» creates «Моё вязание» with the default part and counter, then opens the knitting screen.
4. Tap «+1».

If a project already exists, «Сегодня» shows a large «Продолжить вязание» for the last knitted active project.

After the full create form, the app asks whether to open the card or start knitting immediately.

## Changes

- Quick start reuses `createProjectWithDefaults`. No schema change.
- Last knitted project id is stored in `activation.last_knit_project_id`.
- First-run hint can be skipped; the guide stays available.
- Activation settings are bound before the first screen render so skip/resume state is read correctly.
- Knit banner stays hidden until the first real counter mutation, so the first row is not distracted by ads.
- Undo and decrement now use the same light haptic as increment.
- Keep-awake, large +1 zone, and undo were already present and left in place.
- Local knitting reminders were deferred: notifications are not in the current app and would need a new permission/plugin path.
- R1 analytics events were reused; no duplicate event names.

## Ads

R1 interstitial policy is unchanged. Knit screen remains blocked for interstitial. First-row counting has no knit banner.

## Deferred

- Voluntary local knitting reminders.
- Physical device QA of the first-run path.

## Risks

- Quick-start projects use the default name «Моё вязание» until the user renames them.
- Existing users who already dismissed nothing will see the first-run card once if they have no active project.
- Reminder retention work is still open.
