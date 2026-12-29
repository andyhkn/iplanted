This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `npx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Architecture

- This app does **not** use Expo Router. The entry is `index.ts`, which registers `src/App.tsx`.
- `src/App.tsx` is one screen: a map with a small state machine (`UiState`) that opens React Native `<Modal>` full-screen views. Do not add routes or a navigation library. All app source lives under `src/`.
- UI components live in `src/components/`. Shared primitives (modal shell, header, button, section header, select field, list row) live in `src/components/ui/`.
- Design tokens and theming live in `src/theme/`: `tokens.ts` (spacing, radii, type, colours, overlay colours), `ThemeProvider.tsx` (`useTheme`, `useThemedStyles`), `useTextScale.ts` (Dynamic Type breakpoints).
- Never stack React Native `<Modal>`s. Swap content inside the one open modal instead.
- `app.json` sets `"userInterfaceStyle": "automatic"`. Colours come from `lightColors` / `darkColors` in `src/theme/tokens.ts`. Never hardcode a colour in a component, and never paint white text on `colors.primary` — use `colors.onPrimary`.

## Repo layout

- `src/` is the whole app. `docs/`, `tests/`, `maestro/`, `baselines/`, `assets/` and `scripts/` sit beside it at the top level, outside `src/`.
- `scripts/pack-context.sh` packs the app into a zip for a whole-codebase review: `src/`, `index.ts` and the config files go in, and `--with-qa` adds `tests/`, `docs/`, `maestro/`, `.github/` and `scripts/`. It saves `iplanted-planning-context.zip` (or `iplanted-planning-with-qa.zip`) in your Downloads folder, outside the repo, and leaves out image files.
- `maestro/` holds the end-to-end journeys. They need an `expo-dev-client` build, so they are written but not yet run; see `maestro/README.md`.
- `.github/workflows/ci.yml` runs the four checks plus `npm audit --audit-level=high` on every pull request.

## Standards documents

These three living documents are the repo-owned standards. Read the one that covers your change before you start, and keep it correct when behaviour changes:

- [`docs/ENGINEERING_STANDARDS.md`](docs/ENGINEERING_STANDARDS.md) — architecture boundaries, TypeScript, theming and accessibility, error handling, non-destructive SQLite migrations, performance targets, tooling.
- [`docs/TESTING_AND_QA.md`](docs/TESTING_AND_QA.md) — test pyramid, what to test where, Maestro journeys, visual baselines, benchmarks, PR gates versus device gates, and the rule that an agent must never weaken a test.
- [`docs/APP_STORE_RELEASE.md`](docs/APP_STORE_RELEASE.md) — App Review compliance, privacy disclosures, the EAS build, TestFlight and submit runbook, release checklist.

Changes to `docs/`, `tests/`, `src/db/migrations.ts`, `app.json` and `baselines/` need human review. Never weaken a standard, test or baseline to make a check pass.

## Expo Services

- Use Expo Build (`eas build`, formerly EAS Build) to build and sign the app in the cloud without local Xcode or Android Studio.
- Use Expo Submit (`eas submit`, formerly EAS Submit) to submit builds to the app stores.
- Use Expo Update (`eas update`, formerly EAS Update) to ship over-the-air updates.

Run EAS CLI as `bunx eas-cli <command>` in Bun projects or `npx eas-cli@latest <command>` otherwise. Use that form wherever the docs show `eas <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- Keep `src/domain/`, `src/utils/`, `src/db/`, `src/features/csvFormat.ts` and `src/features/csvImportFormat.ts` free of React Native, theme and UI imports. `tsconfig.test.json` compiles them for Node's test runner with no DOM and no native modules.
- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `npx @expo/agent-cli status` to learn whether the app is compatible with Expo Go or needs a development build.
- Install packages with `npx @expo/agent-cli install <package>`, never with npm, yarn, pnpm, or bun add. It resolves SDK-compatible versions. This also applies to commands quoted in `README.md`.
- Schema changes from version 5 onward must preserve user data. `src/db/migrations.ts` currently resets the test tables on purpose in v2 to v4, which is only acceptable while the data is Expo Go test data. `assertNonDestructiveMigrations` throws if a later migration drops `plants` or `plant_activities`; keep it, and keep the tests in `tests/migrations.test.cjs` green.
- Before you declare a task done, run the checks this repo actually has: `npx tsc --noEmit`, `npm test`, `npx expo export --platform ios`, and `npx expo-doctor`. There is no `lint` script, so do not invent one.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies.

## Workflow & ongoing review

- Never push directly to `main`. Work on a branch, then open or prepare a pull
  request for the owner to review. Never merge or force-push `main`.
- Present a short plan and wait for approval before you edit
  `src/db/migrations.ts`, `app.json`, `docs/`, `tests/`, or change the
  architecture across more than one screen.
- When UI copy, screens or behaviour change, check whether `docs/`,
  `README.md` or the `maestro/` flows need the same update, and make it in the
  same change.
- End every task with a structured summary: the checks you ran and their
  pass/fail result, the protected files you touched, and any UI or device check
  that still needs manual testing in Expo Go.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

Before using or modifying a package listed below, read its relevant skill for package-specific guidance.

| Package | Skill | Read |
| --- | --- | --- |
| expo-sqlite | expo-sqlite | [node_modules/expo-sqlite/skills/expo-sqlite/SKILL.md](node_modules/expo-sqlite/skills/expo-sqlite/SKILL.md) |

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
