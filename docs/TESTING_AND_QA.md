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

The suite is 110 `test(...)` cases in ten files:

| File | What it covers |
| --- | --- |
| `tests/db.test.cjs` | migrations v1–v4, idempotent `migrate`, CHECK constraints, repository CRUD, activities, cascade delete, `replaceAllPlants` rollback, reopen persistence, exact GPS and manual position round trips |
| `tests/domain.test.cjs` | validation, display labels, pollination, taxonomy counts, activities, map pin kinds, `resolveSelectedPlant` |
| `tests/csv.test.cjs` | export header, BOM, CRLF, quoting, formula protection, macrons, filename |
| `tests/csvImport.test.cjs` | import validation, repair rules, round trips, import rollback |
| `tests/exploreFilter.test.cjs` | Explore filter logic and the seasonal truth table |
| `tests/dates.test.cjs` | local date parsing and formatting across the NZ boundary |
| `tests/starterRegion.test.cjs` | starter map regions and first camera choice |
| `tests/plantList.test.cjs` | List view titles and activity tags (`Apple`, `Apple (flowering)`, `Apple (flowering, more...)`), subtitles, match messages for rows 1–9 of the List filter table, and the A-Z / Added / Planted sorts |
| `tests/migrations.test.cjs` | the non-destructive guard, a populated v4 to v5 upgrade, a failed v5 rollback |
| `tests/benchmark.test.cjs` | the 1,000-plant timings in section 3.2 |

The count is read from the source. Whether they pass is only known by running
`npm test`; do not record a pass without that output.

## 2. Test pyramid and what belongs where

1. **Pure unit and database tests (`node --test`)** — the default. Anything in
   `src/domain/`, `src/utils/`, `src/db/`, `src/features/csvFormat.ts` and
   `src/features/csvImportFormat.ts` belongs here. These run fast, need no
   simulator and cover the logic that protects user data. New logic in those
   folders must come with a test in the same PR.
2. **Component and state-machine tests (`jest-expo` +
   `@testing-library/react-native`)** — not adopted. The compatibility check
   passed, but the owner declined the tool; see section 3.3 for the reason and
   what a future adoption would need.
3. **End-to-end journeys (Maestro)** — pre-release only. Real builds, real map.
4. **Visual baselines** — pre-release only. Human review.

Do not add a second tool for any level. No Vitest, no XCUITest, no extra
visual-diff or snapshot service. Two overlapping frameworks give two answers and
no owner.

## 3. Required additions in Phase 4

### 3.1 Non-destructive migration tests (highest priority) — done

Every migration from now on must preserve data. `tests/migrations.test.cjs`
holds five cases:

- The shipped schema is version 4, and the last migration matches it.
- The guard rejects a version 5 or later migration that contains
  `DROP TABLE plants` or `DROP TABLE plant_activities`, in any letter case and
  even inside a multi-statement string.
- The guard still allows the deliberate resets at version 4 and earlier, and it
  is not fooled by a table copy such as `CREATE TABLE plants_new AS SELECT ...`.
- A populated v4 database upgrades to v5 with every plant, optional field and
  activity month intact, and running the same list again changes nothing.
- A v5 migration that fails part way rolls back: no half-added column, every
  row still there, `PRAGMA user_version` still 4, and a correct migration still
  works afterwards.

The guard lives in `src/db/migrations.ts` (`assertNonDestructiveMigrations`) and
`migrate` runs it before it opens a transaction, so a destructive migration can
never reach a real database. The test v5 is a local additive `ALTER TABLE`; it is
not in `MIGRATIONS`, because no v5 exists yet. Schema version 4 stays the last
deliberate reset.

### 3.2 Benchmarks at 1,000 plants

`tests/benchmark.test.cjs` records real numbers for: inserting 1,000 plants with
months for all six activities (`replaceAllPlants`); `getAllPlants()`;
`filterPlants()` and `getExploreSpeciesOptions()`; `buildPlantsCsv()` and
`parseCsvImport()`; and one `createPlant` on top of 1,000 rows. It prints the
timings and asserts a loose upper bound so a large regression fails.

Measured on 30 December 2026, inside the cloud Linux workspace: Node v24.22.1,
linux x64, 2 CPUs, Expo SDK 58, `node:sqlite`, in-memory database.

| Step | Time | Bound in the test |
| --- | --- | --- |
| `replaceAllPlants`, 1,000 rows plus 6,000 activity months | 203 ms | 30,000 ms |
| `getAllPlants` | 17 ms | 10,000 ms |
| `filterPlants`, category plus activity | 1 ms | 5,000 ms |
| `getExploreSpeciesOptions` | 7 ms | 5,000 ms |
| `sortPlantsForList`, 1,000 plants, A-Z | 2 ms | 5,000 ms |
| `getListTitle` + `getListSubtitle`, 1,000 plants | 4 ms | 5,000 ms |
| `buildPlantsCsv` | 4 ms | 10,000 ms |
| `parseCsvImport` | 17 ms | 15,000 ms |

These are a shared-machine figure, not a device figure. The bounds are loose on
purpose: they catch an order-of-magnitude regression, not small drift. Do not
tighten a bound without human approval.

### 3.3 Component and state-machine tests (conditional) — not adopted

The compatibility trial ran on 28 December 2026 and the answer is "yes, with
three additions". `npx @expo/agent-cli install jest-expo jest
@testing-library/react-native` gave `jest-expo` 58.0.18, `jest` 30.5.2 and
`@testing-library/react-native` 14.2.0. With those in place, a trivial test of
`src/components/ui/SectionHeader.tsx` rendered and passed once the trial added:

1. `babel-preset-expo` and a `babel.config.js` with that preset (jest-expo does
   not bring the preset itself).
2. `moduleNameMapper` for `expo-sqlite/kv-store` to a small in-memory stand-in,
   because `src/theme/ThemeProvider.tsx` reaches the native SQLite store.
3. `await render(...)`. Testing Library 14 renders asynchronously; without the
   `await`, every query fails with `render function has not been called`.

The trial was then reverted, and the tool was **not** adopted, for two reasons:

1. That dependency set brings four **high** advisories (`glob`, `minimatch`,
   through `jest` 30.5). `npm audit --audit-level=high`, which is a CI gate in
   `docs/ENGINEERING_STANDARDS.md`, then fails. Jest 30.4.2 is the fix and it is
   a downgrade against the version the Expo installer picked.
2. `npx @expo/agent-cli install` put all four packages in `dependencies`, not
   `devDependencies`, so they would be bundled with the app.

The owner decided on 28 December 2026 to stay with `node --test` plus Maestro
for UI coverage, and not to adopt `jest-expo`. The audit gate stays as it is
(`npm audit --audit-level=high`, every dependency), and the app keeps one test
runner. `package.json` holds no jest packages, so the install is fully undone.

What that means in practice: the UI is covered by the Maestro journeys once a
device build exists, and by the manual checks in section 6. A future change may
reopen this decision, but it needs the same trial, the audit answer and a human
recorded here first.

If the tool is adopted, cover:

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

Status: the six flows below are written (`maestro/01-welcome-and-map.yaml`,
`02-add-edit-adjust-delete.yaml`, `03-pin-card-to-detail.yaml`,
`04-explore-filter.yaml`, `05-more-appearance-and-info.yaml`,
`06-map-list-toggle-and-sort.yaml`) but **not run**.
They need a development build, and Xcode and an Apple Developer account are not
set up yet. Their `appId` is the placeholder bundle identifier. `maestro/README.md`
records how to run them and the rule that a failing flow is fixed in the app, not
loosened.

Journeys to automate:

1. Welcome to Map, first launch with an empty database.
2. Add a plant, edit it, adjust its position, delete it, then relaunch the app
   and prove the change persisted.
3. Pin card to detail: first tap shows the card, second tap opens the detail
   view, category shows as a section header.
4. Explore filtering: category, common name, this or next month, activities.
5. More: Appearance toggle, Quick guide, FAQs, About, Backup and restore (with a
   fixture CSV), and the plant count wording.
6. Map / List toggle and sort: Map to List, Add from List returning to List,
   Detail back label `List`, the A-Z / Added / Planted sort cycle, Explore
   opened from List (`Show plants`, `Back to list`, common name search box)
   and the match message.

Flows 02, 03 and 06 also assert `New plant position` while a candidate pin is
shown (placing and adjusting) and the saved pin's `accessibilityLabel` on the
map before they tap it. Those assertions cover the Fabric pin rendering fix in
`src/components/iPlanted.tsx` (a plain View wrapper and `tracksViewChanges`
stopped after load).

Maestro is a **pre-release gate**, not a per-PR gate. It needs a native build, so
it runs before a TestFlight build, not on every commit.

## 5. Visual baselines

Folder: `baselines/`, holding approved Light and Dark screenshots of the key
screens: Map with pins, List view, pin card, plant detail, form, Explore, More,
Quick guide, FAQs and About.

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
- `npm audit --audit-level=high`, advisory for now. The step runs on every pull
  request but is marked `continue-on-error: true` in
  `.github/workflows/ci.yml`, so it reports instead of blocking. Reason: one
  high advisory (`node-forge`, used by `@expo/cli` to sign bundles) sits in
  Expo's command-line tooling, not in the app. The lock file is not overridden.
  Remove the flag when Expo updates `@expo/cli`; see section 8.
- No component tests: the tool was not adopted (section 3.3). There is no
  `lint` script in `package.json`; do not invent one.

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

- No real v5 migration exists yet, so the upgrade test uses a local additive
  migration. The pattern is proven; the first real v5 must still be reviewed.
- The 1,000-plant figures are desktop figures. No device rendering benchmark
  exists (section 3.4) because there is no development build.
- Map pins carry a Fabric workaround: the pin image sits in a non-collapsable
  View inside the Marker, `tracksViewChanges` starts true, turns true again when
  the sprite changes, and turns false one animation frame after `onLoad` (or
  after a 400 ms fallback). The moving candidate pin keeps tracking. Check pins
  on a real phone before each release.
- No component or state-machine coverage: `App.tsx`, `PlantFormModal`,
  `ExploreModal`, `SettingsModal` and `PlantListView` have no automated tests.
  The `jest-expo` plus RNTL check passed, but the owner chose not to adopt the
  tool (section 3.3), so those screens are covered by Maestro and manual
  checks only. The pure List logic in `src/domain/plantList.ts` is covered by
  `tests/plantList.test.cjs`.
- No Maestro run yet and no visual baselines; `baselines/` does not exist. The
  six flows in `maestro/` are written but unverified.
- CI exists in `.github/workflows/ci.yml`, but the branch protection rules in
  `docs/ENGINEERING_STANDARDS.md` must be switched on in GitHub settings by a
  repository owner; a file cannot do it.
- The CI audit step is advisory, not blocking. `npm audit --audit-level=high`
  fails on one high advisory: `node-forge` `<=1.4.6`, reached through
  `@expo/cli` and its `@expo/code-signing-certificates` package. That tool
  signs development and update bundles from a terminal; the app bundle does
  not contain it and no app code calls it. Three moderate `minimatch`
  advisories come the same way, through `@expo/fingerprint`. Decision: keep
  `package-lock.json` unmodified and wait for an Expo CLI release, rather than
  forcing `node-forge` 1.5.0 inside Expo's tooling. The step keeps running and
  reports; it does not block a merge. Turn the flag off in
  `.github/workflows/ci.yml` once `@expo/cli` updates, and check the advisory
  again before each store submission.
- No lint step and no coverage report, on purpose: coverage percentage is not a
  gate, data-safety tests are.
- `npm test` only picks up `tests/*.test.cjs`. A test in a subfolder will not
  run.
