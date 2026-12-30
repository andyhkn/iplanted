# Engineering Standards

Living document for the iPlanted app. It records the rules this repository
already follows and the rules that become mandatory from here on. If a rule is
wrong or too strict, change it in a reviewed pull request, not in passing.

Stack of record: Expo SDK 58 (`~58.1.5`), React `19.3.0`, React Native `0.88.2`,
TypeScript `~6.0.3` in strict mode, Continuous Native Generation from
`app.json` (no committed `ios/` or `android/`), `expo-sqlite` for all storage,
`react-native-maps` today with a planned swap to `expo-maps`
(`AppleMaps.View`). There is no backend, no account, no analytics and no
network call that carries user data.

## 1. Architecture boundaries

- The app is one screen. `index.ts` calls `registerRootComponent` on the app
  component. Do **not** add Expo Router, React Navigation or any other routing
  library.
- The idle screen has two views, held in `viewMode: 'map' | 'list'` in
  `src/App.tsx`. The List view is `src/components/PlantListView.tsx`. It is an
  opaque layer over the still-mounted map, never a `<Modal>`, so the map keeps
  its camera and `onMapReady` does not fire again. The List sort button cycles
  A-Z, Added (newest saved first) and Planted. Activity tags (`(flowering)`,
  `(flowering, more...)`) appear only in `PlantListView`, never on the map,
  the name card or the Detail screen.
- The app component holds the `UiState` discriminated union
  (`idle`, `placing`, `creating`, `viewing`, `editing`, `adjusting`,
  `exploring`, `settings`, `quickGuide`, `designPreview`) and swaps the
  contents of a single modal. Do **not** stack React Native `<Modal>`s: nested
  screens such as the About page are rendered inside the open modal instead.
- Use `src/components/ui/ModalScreen.tsx` for the shell of any new full-screen
  view. It owns the safe-area padding, the slide animation and the Reduce
  Motion fallback.
- Layer rules:
  - `src/domain/` holds pure logic and types (`plant.ts`, `validation.ts`,
    `exploreFilter.ts`, `activities.ts`, `taxonomy.ts`, `speciesFilter.ts`,
    `pollination.ts`, `starterRegion.ts`, `plantList.ts`, `mapPins.ts`).
    `plantList.ts` holds the List view title, activity tag, subtitle, match
    message and sort helpers; `mapPins.ts` picks the pin kind for a plant.
    Keep both pure so `npm test` can cover them.
  - `src/utils/` holds pure helpers (`dates.ts`).
  - `src/db/` holds the `AppDatabase` interface, `migrations.ts` and
    `plantsRepository.ts`.
  - `src/features/` holds native wrappers (`csvExport.ts`, `csvImport.ts`,
    `locationService.ts`, `appearancePreference.ts`,
    `quickGuidePreference.ts`) and the two pure CSV formatters
    (`csvFormat.ts`, `csvImportFormat.ts`).
  - `src/components/` holds screen-level components; `src/components/ui/`
    holds shared primitives (`Button`, `Card`, `ListRow`, `ModalHeader`,
    `ModalScreen`, `SectionHeader`, `SelectField`).
  - `src/theme/` holds tokens and theming; `src/hooks/` holds small hooks such
    as `useReduceMotion.ts`.
- **Pure-module rule.** `src/domain/`, `src/utils/`, `src/db/` and
  `src/features/csvFormat.ts` + `src/features/csvImportFormat.ts` must not
  import `react-native`, any `expo-*` package, `src/theme` or any component.
  `tsconfig.test.json` compiles exactly these files for Node's test runner, so
  one native import breaks `npm test`.
- Native code belongs behind a wrapper in `src/features/` that returns a plain
  data result, for example `getOneTimeLocation` in `locationService.ts` returns
  `LocationOutcome` and never throws to the UI.
- The map is behind `OrchardMapProps` / `OrchardMapHandle` in
  `src/components/iPlanted.tsx`. Keep that contract when the map package
  changes.
- Top-level layout: `docs/`, `tests/`, `assets/`, `scripts/` stay outside
  `src/`. All app source belongs under `src/`, including the root screen.

## 2. TypeScript

- `tsconfig.json` sets `strict: true`. Keep it strict; do not add per-file
  escapes to silence a real type problem.
- Do **not** use `any`. There is none in `src/` today. Prefer `unknown` plus a
  narrowing check, or a proper interface.
- Model every fallible operation as a discriminated union of outcomes, not as
  a thrown error and not as a bag of optional booleans. Examples in the repo:
  `ImportPickOutcome` in `src/features/csvImport.ts`, `LocationOutcome` in
  `src/features/locationService.ts`, `BootState` and `UiState` in the app
  component.
- Import types with `import type` or the inline `type` modifier, as the
  existing files do.
- Export a named props interface for every component (`OrchardMapProps`,
  `AboutViewProps`, `ModalScreenProps`).
- Keep shared types in the layer that owns the data (`PlantRecord`,
  `PlantInput` and `PlantActivities` in `src/domain/`), not in a component.
- Name booleans as facts (`isReduced`, `canAskAgain`, `hasLoaded`), not as
  negations.

## 3. Theming and accessibility

- Every colour, spacing value, radius and text style comes from
  `src/theme/tokens.ts`. A hardcoded colour in a component is a defect.
  On-map placement overlays use `overlayColors`, which stay dark in both modes
  so controls read over satellite imagery.
- Read the theme with `useTheme()` (`colors`, `overlay`, `preference`,
  `setPreference`, `statusBarStyle`) and build styles with
  `useThemedStyles(createStyles)` so a `StyleSheet` is made once per theme
  change.
- Both appearances must work: `lightColors` and `darkColors`. Never paint white
  text on `colors.primary`; use `colors.onPrimary`.
- Support Dynamic Type. `src/theme/useTextScale.ts` exposes `isLargeText`
  (1.35), `isAccessibilityText` (1.6) and `isXXLText` (2.0). A layout that
  wraps or stacks at larger sizes must check these flags; the same flags are
  false at default size, so the base layout is unchanged.
- Interactive targets are at least `MIN_TOUCH_TARGET` (44pt) in both
  dimensions. Pressed states use `PRESSED_OPACITY` / `PRESSED_SCALE`.
- Every control needs a role and a label: `accessibilityRole`, plus
  `accessibilityLabel` when the visible text is not enough. Decorative symbols
  need `accessibilityElementsHidden` and `importantForAccessibility="no"`.
  Map pins carry a label from `getDetailTitle`.
- Respect Reduce Motion with `useReduceMotion()`: skip or shorten animations,
  and pass `animationType="none"` through `ModalScreen`.
- Text must survive the largest Dynamic Type size without clipping: no fixed
  heights on text containers.

## 4. Error handling and user-facing copy

- The UI receives outcomes, not exceptions. A native call that can fail returns
  a variant such as `{ kind: 'error'; message: string }` with copy already
  written for a person.
- Never show a raw error object, stack trace or SQLite message to the user. The
  boot `ErrorScreen` shows a short sentence and tells the person what to do
  next.
- Alerts are for a decision or a failure the person must see (`Alert.alert` for
  a failed export, an import confirmation, a location permission problem).
  Routine success uses the existing notice line, not an alert.
- Copy rules: short sentences, sentence case, plain words, no jargon or
  exclamation marks. Buttons name the action ("Export CSV", "Delete plant"),
  and destructive buttons name the object being destroyed.
- Any copy change must match what the app really does. The About page states
  that there is no telemetry, so no analytics may be added without changing
  that page in the same pull request.

## 5. SQLite migrations

- Current fact: `SCHEMA_VERSION = 4` in `src/db/migrations.ts`, and migrations
  v2, v3 and v4 each `DROP TABLE` the plant tables. That is acceptable only
  while the data is Expo Go test data. It is not acceptable once real orchard
  records exist.
- From v5 onwards every migration must preserve user data:
  - Prefer additive change: `ALTER TABLE ... ADD COLUMN` with a default, or a
    new table plus a copy.
  - For a constraint change, build the new table under a temporary name, copy
    every row with `INSERT INTO ... SELECT`, drop the old table, rename the new
    one, then recreate indexes. Do the whole sequence in one transaction.
  - Set `PRAGMA user_version` in the **same** transaction as the schema
    statements, so a failure leaves the old version and the old data.
  - Never drop a table or a column that holds user data, and never rewrite a
    plant id.
  - Keep `migrate()` idempotent: running it on an up-to-date database must do
    nothing.
- `migrate()` calls `assertNonDestructiveMigrations` before it opens a
  transaction. That guard throws if any migration after version 4 drops
  `plants` or `plant_activities`, so a destructive migration cannot reach a
  device. Do not remove it or weaken its pattern.
- A schema change must ship with tests in `tests/migrations.test.cjs`:
  - a populated v4 database upgraded to the new version with zero data loss
    (row count, ids and field values compared before and after);
  - a deliberately failing migration that rolls back, leaving the database at
    the old `user_version` with all rows intact.
- Changes to `src/db/migrations.ts` require human review. Agents must not
  weaken or skip migration tests to get a build green.

## 6. Performance targets

- These are targets to measure, not guesses. Record the measurement in the
  pull request that changes behaviour.
- App start to the map with the saved plants visible: 2 s or less on a warm
  start, with the loading screen shown if the database open takes longer.
- Pin rendering and pan/zoom must stay smooth at 100 plants, and stay usable at
  500 and 1,000 plants on a physical iPhone. There is no clustering today; the
  first dataset that stutters is the trigger to add it.
- Explore filtering and the plant list must not block the JS thread for more
  than about 100 ms at 1,000 plants. Move heavy work off the render path or
  memoise it rather than shipping a frozen frame.
- CSV export and import at 1,000 plants must complete without a visible stall of
  more than about 1 s, and must stay transactional.
- Do not add a cache, index or dependency for a performance claim that has no
  measurement behind it.

## 7. Dependencies and tooling

- Install packages with `npx @expo/agent-cli install <package>`. Never use
  `npm install`, `yarn add`, `pnpm add` or `bun add` for a new dependency, and
  do not upgrade versions by hand.
- Prefer an Expo module over a third-party library, and check
  `npx @expo/agent-cli status` after a native dependency to learn whether Expo
  Go can still run the app.
- No duplicate or invented tooling. There is no `lint` script; do not invent
  one. Do not add a second test runner, a second state manager or a styling
  library alongside the existing theme tokens.
- Keep the dependency list minimal. A library needs a reason in the pull
  request, and native behaviour belongs in `app.json` config plugins, never in
  a hand-edited `ios/` or `android/` folder.
- Before any work is called done, these must pass:
  - `npx tsc --noEmit`
  - `npm test`
  - `npx expo export --platform ios`
  - `npx expo-doctor`
- Read the Expo docs for the SDK in use before writing SDK code
  (`npx @expo/agent-cli docs:search <query>`). Do not rely on memory of older
  SDK behaviour.

## 8. Continuous integration and branch protection

`.github/workflows/ci.yml` runs on every pull request and on every push to
`main`. It installs from the lockfile with `npm ci` on Node 24 (the version
`node:sqlite` needs) and runs `npx tsc --noEmit`, `npm test`,
`npx expo export --platform ios`, `npx expo-doctor` and
`npm audit --audit-level=high`. A red run blocks a merge.

One exception: the audit step is currently **advisory**
(`continue-on-error: true`). The one high advisory is `node-forge`
`<=1.4.6`, reached through `@expo/cli` and its
`@expo/code-signing-certificates` package. That package signs development and
update bundles from a terminal; it is not in the app bundle and no app code
calls it. The fix comes from Expo, so `package-lock.json` is not overridden.
The other four steps stay strictly blocking. Remove the flag once `@expo/cli`
moves past the advisory. See `docs/TESTING_AND_QA.md` sections 6 and 8.

Maestro journeys, screenshot baselines and device benchmarks are deliberately
not in this workflow. They need a signed iOS build and run before a TestFlight
build instead. See `docs/TESTING_AND_QA.md` section 6.

Branch protection on `main` must be switched on in the GitHub settings by a
repository owner. A file cannot do it. The agreed rules:

- Require a pull request before merging; no direct pushes to `main`.
- Require the CI `checks` job to pass before merging.
- Required approvals: **0**. The project has one developer, who pushes from
  their own GitHub account. With 1 or more required approvals, GitHub refuses
  to let that owner approve or merge their own pull request, so the review gate
  would block all work. A pull request and a green `checks` job are still
  required, and the owner still reads every change to `docs/`, `tests/`,
  `src/db/migrations.ts`, `app.json`, `maestro/` and `baselines/` before
  merging. Raise this to 1 as soon as a second committer joins.
- Dismiss stale approvals when new commits are pushed.
- Require branches to be up to date before merging.
- Do not allow bypass, not even for administrators, once real orchard data
exists.

## Related documents

- `docs/TESTING_AND_QA.md` — test layers, gates and benchmark policy.
- `docs/APP_STORE_RELEASE.md` — privacy, compliance and release runbook.
