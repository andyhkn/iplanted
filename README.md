# iPlanted

## Data safety warning

- **Records entered in Expo Go are for testing only.** They live inside Expo Go, not inside your future standalone app. Export the CSV before you stop using Expo Go.
- **In the final standalone app, deleting the app permanently erases all plant records.** Changing `ios.bundleIdentifier` creates a separate app with no existing data.
- **Import deletes and replaces everything.** It is a full restore, not a merge.
- Keep iCloud Device Backup enabled on the final app, and export the CSV regularly.
- **TODO before the first EAS build:** replace `"nz.placeholder.iPlanted"` in `app.json` with the permanent bundle ID, then complete the Appendix A steps below.

## What the app does

iPlanted is a single-screen iPhone app for a home orchard. It stores plants in a local SQLite database and shows them on an Apple Maps hybrid satellite map.

- **Add** places a new plant by tapping the map.
- **Map / List** (the centred pill at the top) switches between the satellite map and a list of the plants that pass the current filter. The map stays in place under the list, so pan and zoom are kept.
- **List** sorts the plants with one button that cycles **A-Z**, **Added** (newest saved first) and **Planted** (newest planted date first, unknown dates last). Each row leads with the common name (or category, or variety). With a seasonal filter on, a row adds a short tag: `(flowering)` for one matching activity, or `(flowering, more...)` for two or more.
- **Explore** filters by category, common name (with a search box), this month or next month, and seasonal activities, then shows only the matching pins or list rows. The List header then reads e.g. `3 of 8 plants match apple` or `3 of 8 plants have activities in December`.
- **More** exports and imports the CSV.

In Map view, the round button at the top left (Locate me) centres the map on your current location. In List view the Sort button sits on the right of the same top row. Both rows sit slightly lower (16 pt under the status bar) to line up with the Apple Maps compass, and the bottom dock sits 24 pt above the home bar to clear the ` Maps` logo and `Legal` link.

Each plant has three independent identification fields: category, common name and variety. At least one is required. The optional planted date is a local calendar date. Pollination type, an Other pollination description, pollination group, rootstock and notes are optional.

There are no accounts, no server, no photos and no analytics. All data stays on the phone.

## Run the preview with Expo Go

1. Install **Expo Go** from the App Store on the iPhone.
2. On the computer, in this folder, run:

   ```bash
   npx expo start
   ```

3. Scan the QR code with the iPhone Camera app.
4. If the local Wi-Fi blocks the connection, use a tunnel:

   ```bash
   npx expo start --tunnel
   ```

Expo Go needs a connection to the development server during the preview. True Airplane Mode testing waits for the standalone Release build.

## Checks for developers

```bash
npx tsc --noEmit
npm test
npx expo export --platform ios
npx expo-doctor
```

`npm test` compiles the pure modules, then runs Node's built-in test runner against real SQLite through a small adapter over `node:sqlite`.

The repo standards live in [`docs/ENGINEERING_STANDARDS.md`](docs/ENGINEERING_STANDARDS.md), [`docs/TESTING_AND_QA.md`](docs/TESTING_AND_QA.md) and [`docs/APP_STORE_RELEASE.md`](docs/APP_STORE_RELEASE.md). All app source lives under `src/`; `docs/`, `tests/`, `assets/` and `scripts/` sit beside it. Run `./scripts/pack-context.sh` to pack the app into a zip for review; add `--with-qa` to include the tests, docs, Maestro flows, CI workflow and scripts.

## Known limitations

- Expo Go needs a connection to the development computer during the preview.
- Offline satellite imagery is **not** guaranteed. Manual tap-to-place needs map imagery, so it may not work with no connection.
- Typical phone GPS accuracy outdoors is about 3 to 10 m, and it is worse under tree canopy. The app shows the reported accuracy and lets you tap to refine.
- There is no map clustering. Very close pins can overlap.
- Explore filters use category, common name and seasonal activities. There is no variety search, and the List view has no free-text search box.
- Schema version 4 resets the test tables on purpose, so records saved in earlier Expo Go previews are gone after the upgrade. Later versions must preserve real orchard data.
- There are 4 categories with 87 bundled species: Fruit (40), Nut (9), Berries (24) and Other (14).

## CSV format (version 3)

The export is UTF-8 with a byte-order mark, CRLF line endings and one header row.

```text
id,category,species_common,variety,planted_date,latitude,longitude,accuracy_m,location_source,rootstock,pollination_type,pollination_type_other,pollination_group,notes,created_at,updated_at,flowering_months,spray_months,fruit_thinning_months,feed_months,harvest_months,prune_months
```

- **Pollination type** is one of the 10 fixed labels: `Self-fertile`, `Partially self-fertile`, `Requires cross-pollination`, `Type A`, `Type B`, `Male`, `Female`, `Not applicable`, `Unknown` or `Other`. An empty cell is allowed and means no type is saved.
- **Other pollination description** is free text and is allowed only when the type is `Other`. Any other row with text in this column is refused.
- **Pollination group** is free text, for example `1`, `2`, `A` or `B`. There is no fixed list.

- **Months** use semicolons and sorted numbers, for example `9;10;11`. An empty cell means no month. Hyphens and slashes are never used, because Numbers and Excel turn them into dates.
- **Your text is protected.** A text cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'`, so a spreadsheet cannot run it as a formula. This applies to `category`, `species_common`, `variety`, `rootstock`, `pollination_type_other`, `pollination_group` and `notes`. The numeric, enum and month columns are never changed.
- **Import removes exactly one leading `'`** when the cell matches `'` followed by `=`, `+`, `-`, `@`, a tab or a carriage return. This is why a note that really starts with `=` comes back as `=` and not as `'=`.
- **The file name** stays `orchard-plants-YYYY-MM-DD.csv`.

### Import rules

- The header row must be exactly the 22 columns above, in this order. Anything else, including an older 14- or 20-column file, is refused as "not an iPlanted CSV file".
- The whole file is checked before the database is touched. Bad rows are refused with a short message and up to five row hints, for example `Row 4: Apple belongs under Fruit, not Nut.`
- An older CSV that uses the removed categories `Vines` or `Herbs and spices` is refused cleanly with "Some plants have an unrecognised category." Nothing is imported.
- Checks: unique non-empty `id`; at least one of category, common name or variety; a known category (`Fruit`, `Nut`, `Berries` or `Other`); a species that matches its category; a real `planted_date`; latitude in -90 to 90 and longitude in -180 to 180; `location_source` of `gps` or `manual`; no `accuracy_m` on a manual position; months from 1 to 12 with no repeats; valid `created_at` and `updated_at` times; a `pollination_type` from the 10 labels; no `pollination_type_other` text unless the type is `Other`.
- A valid file asks for confirmation, then **deletes every plant and activity and inserts the file**, all inside one transaction. If anything fails, the old records come back unchanged.
- A file with only the header row is valid. It replaces your plants with an empty list, so the warning says so first.

## Appendix A: later switch to a paid Apple account

Do **not** run these steps during the Expo Go preview. Run them only when the paid Apple Developer account is active and the permanent bundle ID is known.

1. Replace `"nz.placeholder.iPlanted"` in `app.json` with the permanent `ios.bundleIdentifier`. Never change it again once real records exist.
2. Swap the map package. Keep the same `OrchardMapProps` / `OrchardMapHandle` contract and rewrite only `src/components/iPlanted.tsx`:
   - `npm uninstall react-native-maps`
   - `npx @expo/agent-cli install expo-maps`
   - Use `AppleMaps.View` with `AppleMapsMapType.HYBRID`, `pointsOfInterest: { including: [] }`, `selectionEnabled: false`, `myLocationButtonEnabled: false`, and `isMyLocationEnabled` only after permission is granted.
   - Set the initial camera once after the SQLite load. Implement `centerOn` with `mapRef.current?.setCameraPosition(...)`. Duration is not supported on iOS.
3. Add `eas.json` with `development` (development client, internal), `preview` (internal standalone Release for orchard and offline tests) and an optional `production` profile.
4. Run the checks:

   ```bash
   npx expo config --type introspect
   npx expo-doctor
   npx tsc --noEmit
   npm test
   npx expo export --platform ios
   ```

5. Link the Expo and Apple accounts, run `eas init`, then `eas build --profile preview --platform ios`, and install the build on the iPhone.
6. Check the `expo-location` plugin options against the SDK 58 types: confirm `locationAlwaysPermission` is still accepted (it is deprecated in newer versions), and add `locationFullAccuracyPermission: false` and `motionUsagePermission: false` if the types expose them. Keep the custom prompt text.
7. Run the checks that Expo Go cannot cover:
   - Hybrid satellite imagery and close-pin tapping in the orchard.
   - The custom `NSLocationWhenInUseUsageDescription` prompt text.
   - Precise versus Reduced Location handling.
   - Full Airplane Mode test: view, edit, delete, create with GPS if available, and CSV export.
   - The SQLite constraint and migration check inside the standalone build.
