# iPlanted: App Store release runbook (iOS)

Living document. It describes how iPlanted goes from the repository to TestFlight and
the App Store, and what must be true before each build. Read it with
`docs/ENGINEERING_STANDARDS.md` and `docs/TESTING_AND_QA.md`.

Facts here come from the repository at the time of writing: Expo SDK `~58.1.5`,
React Native `0.88.2`, TypeScript `~6.0.3`, Continuous Native Generation from
`app.json` (no `ios/` or `android/` directory in Git), `expo-sqlite` for local
records, and `react-native-maps` `1.29.11` for the map today.

Do not guess a value that belongs to App Store Connect or Xcode. Mark it as an
action and check it in the console.

## 1. Blockers before the first real build

| Item | State today | Action |
| --- | --- | --- |
| `ios.bundleIdentifier` | `"nz.placeholder.iPlanted"` in `app.json` | Replace with the permanent reverse-DNS ID from the paid Apple Developer account. Never change it again once real records exist. |
| `ios.buildNumber` | Missing | Add a string build number (for example `"1"`) and increase it for every TestFlight upload. |
| `expo-splash-screen` | Not configured, not installed | Configure the splash screen in `app.json` with the app icon background so the first frame is not blank. |
| `eas.json` | Missing | Create it in Phase 3 with `development`, `preview` and `production` profiles. This document does not create it. |
| Map package | `react-native-maps` (works in Expo Go) | Swap to `expo-maps` (`AppleMaps.View`) inside `src/components/iPlanted.tsx` before the store build, keeping the `OrchardMapProps` / `OrchardMapHandle` contract. Follow `README.md` Appendix A step by step; do not repeat it here. |
| Development build | Not installed | `expo-maps` is not in Expo Go, so the app needs `expo-dev-client` and an EAS development build to run on a phone. |
| Privacy manifests | Not audited | Audit on a real build (see section 3). |
| App Store Connect record | Not created | Create the app record, screenshots and privacy answers before submission. |

## 2. Apple App Review compliance

| Requirement | Status / action |
| --- | --- |
| App Privacy answers | Today iPlanted has no accounts, no server, no analytics and no advertising SDK. The expected answer is **Data Not Collected**. Re-check the dependency list before every submission; if a data-collecting SDK is added, the answers must change. |
| Records kept on device only | True. Plants, activities and the light/dark preference stay in local SQLite (`expo-sqlite`) and its key-value store. Nothing is uploaded. |
| Account deletion | Not applicable: there are no accounts, so the account-deletion requirement does not apply. Say this plainly in the review notes. |
| Location permission strings | `NSLocationWhenInUseUsageDescription` comes from the `expo-location` plugin text in `app.json`: "iPlanted uses your location to show where you are on the map and to place plants." It must describe the real use and must match the moment the prompt appears. Also confirm the SDK 58 plugin options still accept the `locationAlwaysPermission` and `locationAlwaysAndWhenInUsePermission` keys; they are set to `false` because the app never asks for background location. |
| Third-party advertising | None. No ad SDK, no tracking permission (`NSUserTrackingUsageDescription`) and no ATT prompt. Keep it that way. |
| Export compliance | `ITSAppUsesNonExemptEncryption: false` is set in `app.json` `infoPlist`. The app uses no custom cryptography, only the platform TLS of the system frameworks. Re-confirm the answer in App Store Connect. |
| Age rating | No user-generated content sharing, no web browsing and no advertising, so expect the lowest age band. Answer the questionnaire in App Store Connect and keep the result in the release notes. |
| Content rights | The bundled species list (`src/data/orchardTaxonomy.json`) and the pin images in `assets/pins/` must be owned by the developer or used under a licence that allows commercial distribution. Record the source and licence of each asset before submission. |
| About copy must match behaviour | `src/components/AboutView.tsx` states that records stay on the device, that there is no selling of personal information and no advertising, and that location access is optional. Check each sentence against the shipped build. Remove any claim the build cannot keep. |
| Demonstration account | Not needed, because there is no login. Say so in the review notes. |
| Review notes | One short paragraph: single-screen map app, local data, no account, how to add a plant (tap the map, add), and how to export the CSV. |

## 3. Privacy

- **Location prompt.** Foreground only, asked when the person uses Locate me or asks
  for a GPS position. `src/features/locationService.ts` requests foreground
  permission at that moment, takes one fix, gives up after 20 seconds and reports a
  reduced-accuracy flag. The background location keys stay `false`.
- **Precise versus reduced location.** The app records the reported `accuracy_m`
  with every GPS plant and shows it, so a coarse fix is visible rather than hidden.
  The outcome carries `isReduced`, so the UI can explain a poor position. Test both
  settings on a device after the first development build.
- **Privacy manifests (`PrivacyInfo.xcprivacy`).** Confirm, from a real build and not
  from memory, which dependencies ship a manifest and which required-reason APIs
  they declare (for example file timestamps or user defaults). The workspace used
  for this document has no `node_modules`, so the audit could not be done here.
  Action: after `eas build --profile production`, inspect the built app bundle, list
  every `PrivacyInfo.xcprivacy`, confirm the reasons the app actually needs, and add
  the app's own manifest through a config plugin if a required API is declared by
  app code only.
- **App Store Connect disclosures.** Answer "Data Not Collected" while the facts
  above hold. Do not declare location as collected: it is used on the device and is
  never sent anywhere. If that changes, the disclosure must change first.
- **Data retention.** The person keeps the data and can erase it by deleting the app.
  The About page already explains this and recommends a CSV backup. Keep that copy.

## 4. EAS runbook, in order

Run EAS CLI as `npx eas-cli@latest <command>`.

1. Finish the Phase 3 `app.json` work: permanent bundle ID, `buildNumber`, splash
   screen, and the `expo-maps` swap.
2. `npx eas-cli@latest login` and `npx eas-cli@latest init`. Link the Expo account to
   the Apple Developer account when EAS asks.
3. Create `eas.json` with three profiles:
   - `development`: development client, internal distribution, for daily device work.
   - `preview`: internal standalone Release build, for orchard tests, Airplane Mode
     tests and CSV round trips without the development server.
   - `production`: for the store, with `autoIncrement` for the build number if the
     team wants it.
4. `npx expo config --type introspect` and read the generated `Info.plist` and
   entitlements before the first cloud build.
5. `eas build --profile development --platform ios` and install it on the test iPhone.
6. `eas build --profile preview --platform ios` for the pre-release device checks.
7. `eas build --profile production --platform ios`.
8. Upload to TestFlight (EAS offers this after the build) and test the internal group.
9. `npx eas-cli@latest submit --platform ios` when the TestFlight build is approved
   by the owner.

## 5. Release checklist

Before every submission:

- [ ] `expo.version` is correct and `ios.buildNumber` is higher than the last upload.
- [ ] `npx tsc --noEmit` passes.
- [ ] `npm test` passes.
- [ ] `npx expo-doctor` passes every check.
- [ ] `npx expo export --platform ios` succeeds.
- [ ] `npx expo config --type introspect` shows the right bundle ID, permission text
      and splash screen.
- [ ] `docs/TESTING_AND_QA.md` pre-release gates pass: E2E journeys and the approved
      screenshot baselines.
- [ ] TestFlight build installed on a physical iPhone: launch, add a plant, edit it,
      move it, delete it, restart the app.
- [ ] Airplane Mode test on the `preview` build: view, edit, delete and CSV export.
      Confirm what the map does with no imagery, and that the app does not block.
- [ ] CSV export, then import, on the device. Check the record count and a sample row
      before and after the app upgrade.
- [ ] App Store screenshots for the required device sizes, taken from a real build.
- [ ] Privacy answers and the About copy still match the build.
- [ ] Git tag the released commit (for example `v1.0.0`) and keep the tag as the
      clean baseline before Phase 7 refactoring.

## 6. Compliance and accessibility audit record (Phase 5)

Checked on 28 December 2026 by reading the source and running the repository
checks. Nothing here needed a device, and nothing here has been seen on a
device.

| Item | State | Evidence |
| --- | --- | --- |
| No telemetry, analytics or network call in the app | Confirmed | A search of `src/` for `fetch(`, `XMLHttpRequest`, `http://`, `https://`, `analytics`, `Sentry` and `track(` returns no match. The only system contact is `mailto:` in About and the App Store location permission prompt. |
| About page copy matches behaviour | Confirmed | It says records stay on the device, are not backed up by the developer, and can be exported as CSV. That is what the code does. |
| `ITSAppUsesNonExemptEncryption` | `false`, set in `app.json` | The app uses no custom encryption. Keep `false`. |
| Privacy manifest (`PrivacyInfo.xcprivacy`) | Not checked | The manifest is produced by the build from the dependencies. It cannot be inspected until a real build exists. Inspect it at the first Phase 3 or Phase 8 build. |
| Location permission text | Present and specific | `locationWhenInUsePermission` explains map position and plant placement. The legacy `locationAlwaysPermission` and `locationAlwaysAndWhenInUsePermission` keys are still in `app.json`; they belong to the deferred Phase 3 cleanup. |
| Precise versus approximate location | Handled in code | Approximate location is accepted; the placement pill shows `Accuracy ~N m` when the system reports it, and the user can move the pin by tapping the map. |
| Dynamic Type | Handled | `useTextScale()` is used in ten components and the root screen, and layouts stack at accessibility sizes. Not seen on a device at XXL and above. |
| Colour contrast | Handled by tokens | Text always uses a `colors.text*` token on a `colors.surface*` or `colors.background` token, controls use `colors.onPrimary` on `colors.primary`, and map overlays use the fixed `overlayColors`. No component hardcodes a colour. Not measured with a contrast tool. |
| Touch targets | Handled | `MIN_TOUCH_TARGET` (44 pt) is used for rows, links, dock actions and header buttons. |
| Reduce Motion | Handled | `useReduceMotion()` is used by `ModalScreen` and the map. Not seen with Reduce Motion switched on. |
| VoiceOver over the map | Partly handled | The map has `accessibilityLabel="Orchard map"`, each pin has `getDetailTitle(plant)`, and the floating card is a labelled button. Reading an order of four overlapping pins off a satellite map has not been tried by a person. |
| `npm audit` | 1 high and 3 moderate, all in the Expo CLI toolchain, none in app code | The high one is `node-forge` (`<=1.4.6`, reached through `@expo/cli` and `@expo/code-signing-certificates`), used to sign development and update bundles from the command line. It is not in the app bundle and no app code calls it. The moderates are `minimatch` through `@expo/fingerprint`. `npm audit --audit-level=high` now fails, so the CI audit step is marked advisory (`continue-on-error: true`) until Expo updates `@expo/cli`. `package-lock.json` is deliberately not overridden to a newer `node-forge`: changing a package inside Expo's tooling is riskier than waiting for Expo's own release. Check the advisory again before each submission, and remove the advisory flag once `@expo/cli` moves. |
| Airplane Mode run | Not done | Needs a device and a build. |
| Age rating, icons, splash, App Store screenshots | Not done | Icon and splash assets exist, but splash is not wired to a plugin (deferred Phase 3). Screenshots need a real build. |

## 7. Data-safety warnings that must survive release

- Deleting the app permanently erases every plant and activity record.
- Changing `ios.bundleIdentifier` creates a separate app with no access to the old
  data. Set it once, before real records exist.
- CSV import is a full restore: it deletes every plant and activity, then inserts the
  file, all in one transaction. It never merges.
- Keep iCloud Device Backup enabled and export the CSV regularly. The About page
  already recommends both.
- Schema version 4 was the last destructive reset. Every migration from v5 onward
  must preserve user data, and a failed migration must roll back to the previous
  version without loss. See `docs/ENGINEERING_STANDARDS.md`.
