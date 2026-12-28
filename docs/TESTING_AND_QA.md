# Testing and QA

This document is the living standard for testing iPlanted. It records what the
suite does today, what belongs at each level, what Phase 4 must add, and the
gates a change must pass. It sits with `docs/ENGINEERING_STANDARDS.md` and
`docs/APP_STORE_RELEASE.md`; `AGENTS.md` points to all three.

The rule behind every other rule: **protect orchard records first.**

## 1. How the suite works today

The suite has no test framework. It uses Node's built-in runner against a real
SQLite database.

```bash
npm test
```

That runs two steps:

1. `npm run test:build` — `tsc -p tsconfig.test.json`, then copies
   `src/data/orchardTaxonomy.json` into `.test-build/src/data/`.
2. `TZ=Pacific/Auckland node --test tests/*.test.cjs`.

`tsconfig.test.json` compiles only the pure modules: `src/domain/**`,
`src/utils/**`, `src/db/**`, `src/features/csvFormat.ts`,
`src/features/csvImportFormat.ts` and `src/data/**/*.json`. Output goes to
`.test-build`, which is disposable and never committed. The modules must stay
free of React Native, Expo and theme imports, or this build fails.

Tests import from `.test-build`, so always run `npm test`, never `node --test`
on its own, or the compiled output can be stale.

SQLite is real, not mocked. `tests/helpers/nodeDatabase.cjs` wraps `node:sqlite`
in an async adapter that mirrors the `expo-sqlite` calls the app uses, with WAL
and `PRAGMA foreign_keys = ON` enabled. The CHECK constraints, foreign keys,
unique keys and rollback behaviour under test are the same ones the app uses.

`TZ=Pacific/Auckland` is deliberate. It proves that local calendar dates
survive the UTC+12 / UTC+13 boundary.

The suite is 90 `test(...)` cases in seven files:

| File | What it covers |
| --- | --- |
| `tests/db.test.cjs` | migrations v1–v4, idempotent `migrate`, CHECK constraints, repository CRUD, activities, cascade delete, `replaceAllPlants` rollback, reopen persistence |
| `tests/domain.test.cjs` | validation, display labels, pollination, taxonomy counts, activities, `resolveSelectedPlant` |
| `tests/csv.test.cjs` | export header, BOM, CRLF, quoting, formula protection, macrons, filename |
| `tests/csvImport.test.cjs` | import validation, repair rules, round trips, import rollback |
| `tests/exploreFilter.test.cjs` | Explore filter logic and the seasonal truth table |
| `tests/dates.test.cjs` | local date parsing and formatting across the NZ boundary |
| `tests/starterRegion.test.cjs` | starter map regions and first camera choice |

The count is read from the source. Whether they pass is only known by running
`npm test`; do not record a pass without that output.

## 2. Test pyramid and what belongs where

1. **Pure unit and database tests (`node --test`)** — the default. Anything in
   `src/domain/`, `src/utils/`, `src/db/`, `src/features/csvFormat.ts` and
   `src/features/csvImportFormat.ts` belongs here. These run fast, need no
   simulator and cover the logic that protects user data. New logic in those
   folders must come with a test in the same PR.
2. **Component and state-machine tests (`jest-expo` +
   `@testing-library/react-native`)** — conditional. Adopt them only if the
   Phase 1 compatibility check confirms they work with Expo SDK 58, React 19.3
   and React Native 0.88. If it fails, record the reason here.
3. **End-to-end journeys (Maestro)** — pre-release only. Real builds, real map.
4. **Visual baselines** — pre-release only. Human review.

Do not add a second tool for any level. No Vitest, no XCUITest, no extra
visual-diff or snapshot service. Two overlapping frameworks give two answers and
no owner.

## 3. Required additions in Phase 4

### 3.1 Non-destructive migration tests (highest priority)

Every migration from now on must preserve data. Add to `tests/db.test.cjs`:

- A populated v4 database that upgrades to v5 with every plant and activity row
  still present, including optional fields and months.
- A v5 migration that fails part way, proving the rollback leaves the v4
  database usable and `PRAGMA user_version` at 4.
- A guard that fails if a version 5 or later migration contains
  `DROP TABLE plants` or `DROP TABLE plant_activities`.

Until that guard exists, schema version 4 (which drops both tables) is the
last deliberate reset.

### 3.2 Benchmarks at 1,000 plants

Add a benchmark file that records real numbers for: inserting 1,000 plants with
months for all six activities; `getAllPlants()`; `filterPlants()` and
`getExploreSpeciesOptions()`; `buildPlantsCsv()` and `parseCsvImport()`.

Print the timings and keep the agreed figures in this document. Keep a loose
upper bound as an assertion so a large regression fails, but do not pretend a
wall-clock number is precise on a shared CI runner. Record the machine and the
SDK version with the numbers.

### 3.3 Component and state-machine tests (conditional)

If `jest-expo` and RNTL are confirmed compatible, cover:

- `App.tsx` `UiState` transitions: idle, placing, adjusting, viewing, explore,
  settings, form, detail.
- Pin behaviour: first tap selects and shows `PlantNameCard`; second tap and
  double tap open the detail; a map tap clears the selection.
- `PlantFormModal`: validation messages, the identification rule, planted date
  rules, the discard guard.
- `ExploreModal`: filters combine, the season truth table through the UI.
- `SettingsModal`: count wording (`0 plants saved on this device.`, `1 plant`,
  `N plants`) and the appearance toggle.

### 3.4 Device and simulator rendering benchmark

Measure on an `expo-dev-client` build with `AppleMaps.View` at 10, 100, 500 and
1,000 plants: cold launch time to the map, pan and zoom smoothness, pin render
time after load and after a filter change, and resident memory. Record the
results in a table here with device model, iOS version and build number.

## 4. Maestro end-to-end journeys

Folder: `maestro/`. Maestro runs against an `expo-dev-client` build, not Expo
Go, because Expo Go cannot load `expo-maps`, the custom bundle identifier or the
privacy manifest.

Journeys to automate:

1. Welcome to Map, first launch with an empty database.
2. Add a plant, edit it, adjust its position, delete it, then relaunch the app
   and prove the change persisted.
3. Pin card to detail: first tap shows the card, second tap opens the detail
   view, category shows as a section header.
4. Explore filtering: category, common name, this or next month, activities.
5. More: Appearance toggle, Quick guide, FAQs, About, Backup and restore (with a
   fixture CSV), and the plant count wording.

Maestro is a **pre-release gate**, not a per-PR gate. It needs a native build, so
it runs before a TestFlight build, not on every commit.

## 5. Visual baselines

Folder: `baselines/`, holding approved Light and Dark screenshots of the key
screens: Map with pins, pin card, plant detail, form, Explore, More, Quick
guide, FAQs and About.

Apple Maps tiles change with zoom, network and time of day, so a pixel diff on
the map is noise. Compare the map by eye; compare panels, cards and text more
strictly.

Any change to `baselines/` needs explicit human approval in the PR. An agent may
propose a new baseline with a reason, never overwrite one to make a check pass.

## 6. Gates

### Every PR (Linux runner)

- `npx tsc --noEmit`
- `npm test`
- `npx expo export --platform ios`
- `npx expo-doctor`
- `npm audit --audit-level=high`
- component tests, if adopted under section 3.3. There is no `lint` script in
  `package.json`; do not invent one.

### Pre-release (device or simulator)

- Maestro journeys, all green.
- Screenshot review against `baselines/`, Light and Dark.
- EAS `preview` build installed on a physical iPhone.
- Airplane Mode run: view, edit, delete, create with GPS where available, CSV
  export.
- The rendering benchmark in section 3.4 recorded in this document.

## 7. Rules for agents

- Never weaken, skip, rename or delete a test, assertion, fixture or baseline to
  make a check pass. Fix the cause.
- Never lower a benchmark bound or a schema guard without human approval.
- If a real specification change needs a test changed, give the reason in the
  PR and wait for human approval.
- New behaviour in the pure modules comes with a test in the same change.
- Do not leave a failing test commented out or delete one quietly.
- No new test framework without the Phase 1 compatibility check and a human
  decision recorded here.

## 8. Known gaps and mismatches

- No test proves that a v4-to-v5 migration keeps data: v5 does not exist yet,
  and versions 2–4 deliberately drop tables.
- No performance coverage at scale; the largest test uses a handful of rows.
- No component or state-machine coverage: `App.tsx`, `PlantFormModal`,
  `ExploreModal` and `SettingsModal` have no automated tests.
- No CI, no Maestro suite and no visual baselines; `maestro/` and `baselines/`
  do not exist yet.
- No lint step and no coverage report, on purpose: coverage percentage is not a
  gate, data-safety tests are.
- `npm test` only picks up `tests/*.test.cjs`. A test in a subfolder will not
  run.
