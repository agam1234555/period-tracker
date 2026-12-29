# Cycle

[![Test and deploy](https://github.com/agam1234555/period-tracker/actions/workflows/pages.yml/badge.svg)](https://github.com/agam1234555/period-tracker/actions/workflows/pages.yml)

A private period tracker that runs in the browser, works offline and keeps every entry on your device.

**[Open the demo](https://agam1234555.github.io/period-tracker/?demo)** (made-up data) · **[Use the real app](https://agam1234555.github.io/period-tracker/)** (starts empty)

![Today, calendar and insights screens, plus Today in dark mode](docs/screenshots/overview.png)

**Stack:** React 19, TypeScript, Vite 8, Dexie 4 (IndexedDB), installable PWA, Android app (Capacitor 8), Vitest, Python for the reference engine, GitHub Actions, live on GitHub Pages. 311 tests.

## Contents

1. [What it does](#1-what-it-does)
2. [How good are the predictions?](#2-how-good-are-the-predictions)
3. [How it works](#3-how-it-works)
4. [Run it locally](#4-run-it-locally)
5. [Project structure](#5-project-structure)
6. [Testing](#6-testing)
7. [Where each feature lives](#7-where-each-feature-lives)
8. [Design decisions](#8-design-decisions)
9. [Bugs found and fixed](#9-bugs-found-and-fixed)
10. [Limits and next steps](#10-limits-and-next-steps)
11. [Interview cheat sheet](#11-interview-cheat-sheet)

## 1. What it does

- **Forecast** of the next period as a date range, with a best guess and the reason behind it. If a period is late, the forecast moves on and asks about a missed entry.
- **Age-aware start.** A 15-year-old starts from a longer, more variable cycle than a 35-year-old. A known usual length can be entered too.
- **Tap once to start, once to end.** The days in between are filled in for you.
- **Calendar** with period, predicted, fertile and ovulation days, for the next four cycles. Flow shows as darker or lighter red.
- **Past periods** with start and end dates, flow and symptoms.
- **Doctor summary** to print or copy, and notes when cycles fall outside published ranges for that age.
- **Symptoms and mood**, with insights such as "cramps are concentrated during your period".
- **Optional body temperature.** Three raised days in a row confirm ovulation and sharpen the forecast. Fevers and gaps are ignored, and a positive LH test is used when temperatures are missing.
- **Passcode** and **password-protected backups** (AES-GCM, PBKDF2).
- **Backup and restore** to a file, one-step undo, dark mode, and full use without internet.

There are no accounts, no server and no analytics. The only network traffic is loading the app itself.

## 2. How good are the predictions?

I tested the method on FedCycleData: 1,665 cycles, 157 people with ovulation data. The question was how many days off the next period prediction is.

| Method | Average error | Within ±2 days |
|---|---:|---:|
| Cycle length only | 2.11 days | 69.0% |
| Confirmed ovulation + 14 days | 1.88 days | 75.9% |
| **Confirmed ovulation + the person's own luteal length** | **1.31 days** | **87.1%** |

*1,371 scored cycles. Source: [`research/phase1_results.xlsx`](research/phase1_results.xlsx), sheet Task2_NextPeriod.*

That table assumes ovulation is detected correctly. Home thermometers are noisy, so I simulated noisy detection too:

| Detection quality | Cycle length only | Always trust ovulation | Blend used in the app |
|---|---:|---:|---:|
| Clean | 2.19 | 1.88 | **1.81** |
| Medium | 2.17 | 2.50 | **2.04** |
| Messy | **2.13** | 3.09 | 2.21 |
| All | 2.18 | 2.20 | **1.92** |

*Average error in days, sheet Blend_Range.* The blend is better overall, but slightly worse for people whose temperature readings are very messy.

### December 2026 engine update

The tables above are from the first version. `research/compare_engines.py` compares it with the current one on the same 1,665 real cycles:

| | Before | Now |
|---|---:|---:|
| Average error, all cycles | 2.18 days | 2.18 days |
| True date inside the range, irregular cycles (target 80%) | 65% | 76% |
| True date inside the range, all cycles | 86% | 90% |
| Range width, all cycles | ±3.5 days | ±4.2 days |
| Error of the date on screen, 5 days late | 7.5 days | 1.8 days |

With **simulated** temperatures, a fever before ovulation misplaced it by 3 days or more in 84% of detections before, and 0% now. With many missing readings the figure fell from 13% to 5%, because the app now says nothing more often (it finds 21% instead of 64%).

The better coverage comes from wider ranges, and the average error did not change. The dataset covers ages 21 to 43, so the under-18 starting point comes from published studies and was not tested on teenagers' data.

| Age | Starts from | Source |
|---|---:|---|
| Under 18 | 32 days | [PMC2644006](https://pmc.ncbi.nlm.nih.gov/articles/PMC2644006) |
| 18 to 44 | 30.3 falling to 27.4 days | [Bull et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244) |
| 45 and over | 28 to 30 days | [Li et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10226714/) |

## 3. How it works

```mermaid
flowchart LR
  A[Logged days<br/>IndexedDB] --> B[analyze.ts<br/>cycles, luteal length]
  B --> C[Cycle-length<br/>prediction]
  B --> D[Ovulation-based<br/>prediction]
  C --> E[blend.ts<br/>weights by past errors]
  D --> E
  E --> F[Date range<br/>shown on screen]
```

1. **Cycles.** Period days are grouped into runs. Lengths outside 15 to 60 days, or far from the person's median, are left out because they usually mean a missed log.
2. **Length model.** A recency-weighted average (half-life of 4 cycles) is pulled towards the average for the person's age (29 days if unknown) while there is little history.
3. **Ovulation model.** Three days at least above the previous six, with the last one 0.2 °C higher, confirm ovulation. Readings of 37.5 °C or more, gaps, and rises that vanish do not count. The person's own luteal length gives the next start.
4. **Late periods.** Once the best guess passes, the forecast is recalculated given that the period has not started yet (`src/engine/late.ts`).
5. **Blend.** Each model is weighted by how wrong it has been for this person. The history is replayed from the logs every time, so an edit or undo can never leave stale numbers.

## 4. Run it locally

Needs Node.js 22 or newer. No keys or accounts.

```bash
git clone https://github.com/agam1234555/period-tracker.git
cd period-tracker
npm install
npm run dev        # http://localhost:5173  (add ?demo for sample data)
```

Other commands: `npm test`, `npm run build`, `npm run preview`, `npm run lint`.

**Android app.** Needs JDK 21 or newer and the Android SDK (platform 36).

```bash
npm run build:native                            # web build, copied into android/
cd android && ./gradlew assembleRelease         # APK in app/build/outputs/apk/release
```

Android only updates an installed app when the app ID (`com.agam.cycletracker`) and the signing key are the same and `versionCode` in `android/app/build.gradle` is higher. The release build is signed with the computer's own debug key, because the first APK was. The app asks for no permissions, not even internet access.

## 5. Project structure

```
src/
  engine/        prediction engine, pure TypeScript, plus golden fixtures
  ui/            screens and controls
  App.tsx        tabs, undo, wiring
  db.ts          storage (Dexie, one transaction per save)
  demo.ts        sample data for ?demo, kept in its own database
  insights.ts    where symptoms and mood fall in the cycle
  backup.ts      export, validation and restore
android/         Android app shell (Capacitor)
python/          reference version of the engine
research/        backtest script and results workbook
scripts/         regenerates the golden fixtures
```

## 6. Testing

311 tests cover the engine, logging rules, backup, insights and interface logic. The engine exists twice, in Python for research and TypeScript for the app. Golden tests run both on the same inputs, so they cannot drift apart. Every push to `main` runs lint, tests and build before the site is deployed.

To change the engine: edit `python/analyze.py` and `src/engine/analyze.ts` together, run `npm run golden`, then `npm test`.

## 7. Where each feature lives

| Feature | Where it is |
|---|---|
| Next-period forecast | `src/engine/analyze.ts`, `src/engine/blend.ts`, `src/engine/forecast.ts` |
| One tap to start or end a period | `src/periodLogging.ts`, `src/ui/PeriodBar.tsx` |
| Calendar and day marks | `src/ui/Calendar.tsx`, `src/ui/dayMarks.ts` |
| Symptom insights | `src/insights.ts`, `src/ui/InsightsCard.tsx` |
| Backup and restore | `src/backup.ts`, `src/crypto.ts`, `src/ui/BackupPanel.tsx` |
| Age and usual cycle length | `src/profile.ts`, `src/ui/AboutYou.tsx` |
| Past periods | `src/periods.ts`, `src/ui/PeriodsCard.tsx` |
| Doctor summary and notes | `src/report.ts`, `src/notes.ts` |
| Passcode | `src/lock.ts`, `src/ui/LockScreen.tsx` |
| Back button steps out one level | `src/ui/useBack.ts` |
| Install button and Android app | `src/install.ts`, `src/native.ts`, `android/` |
| Demo with sample data | `src/demo.ts` |

## 8. Design decisions

| Decision | Why |
|---|---|
| No server at all | Cycle data is sensitive. Data that never leaves the phone cannot leak from a server. |
| A range, not one date | Cycles vary. One date would look more certain than it is. |
| Untracked cycles are ignored in insights | "Did not log" is not the same as "had no symptoms". |
| Demo uses a separate database | Trying the sample data can never touch a real log. |

## 9. Bugs found and fixed

| Bug | Cause | Fix |
|---|---|---|
| A late period kept showing a date that had passed | The forecast ignored that today was later | Forecast is conditioned on today (`late.ts`) |
| A fever counted as ovulation | Any three raised readings were accepted | Illness, gap and reversal rules (`analyze.ts`) |
| Every bar in the cycle chart had the same height | The bars had no fixed-height parent to measure against | Each bar sits in its own track (`HistoryCard.tsx`) |

## 10. Limits and next steps

- Predictions are estimates. They are **not contraception and not medical advice**.
- Clearing browser data deletes the log, which is why the app reminds you to back up.
- The passcode hides the app but does not encrypt the log stored on the phone.

## 11. Interview cheat sheet

**Why is there no backend?** The app needs none, and data that never leaves the phone cannot leak from a server.

**How do the Python and TypeScript engines stay the same?** Golden tests run both on the same inputs and compare the results.

**How does a new user get a forecast?** A recency-weighted average is pulled towards the average for their age until there is enough history.

**Why blend two models?** Trusting ovulation is best with clean temperatures and worst with noisy ones, so each model is weighted by its past errors.
