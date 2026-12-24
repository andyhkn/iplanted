# iPlanted

## Data safety warning

- **Records entered in Expo Go are for testing only.** They live inside Expo Go, not inside your future standalone app.
- **CSV exports cannot be re-imported in version 1.** A CSV is a backup you can open in Numbers or Excel, not a restore file.
- **In the final standalone app, deleting the app permanently erases all plant records.** Changing `ios.bundleIdentifier` creates a separate app with no existing data.
- Keep iCloud Device Backup enabled on the final app, and export the CSV regularly.
- **TODO before the first EAS build:** replace `"nz.placeholder.iPlanted"` in `app.json` with the permanent bundle ID, then complete the Appendix A steps below.

## What the app does

iPlanted is a single-screen iPhone app for a home orchard. It stores plants in a local SQLite database and shows them on an Apple Maps hybrid satellite map.

- **Drop Pin Here** places a new plant by tapping the map.
- **Locate Me** centres the map on your current location.
- **Filter** hides plants by common species and shows a visible/total count.
- **Export CSV** writes a UTF-8 CSV and opens the iOS share sheet.

Each plant has three independent identification fields: category, common species and variety. At least one is required. The optional planted date is a local calendar date. Rootstock, pollination and notes are optional.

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

## Known limitations

- Expo Go needs a connection to the development computer during the preview.
- Offline satellite imagery is **not** guaranteed. Manual tap-to-place needs map imagery, so it may not work with no connection.
- Typical phone GPS accuracy outdoors is about 3 to 10 m, and it is worse under tree canopy. The app shows the reported accuracy and lets you tap to refine.
- There is no map clustering. Very close pins can overlap.
- CSV files cannot be imported in version 1.
- Filters use common species only. There are no category or variety filters.

## Appendix A: later switch to a paid Apple account

Do **not** run these steps during the Expo Go preview. Run them only when the paid Apple Developer account is active and the permanent bundle ID is known.

1. Replace `"nz.placeholder.iPlanted"` in `app.json` with the permanent `ios.bundleIdentifier`. Never change it again once real records exist.
2. Swap the map package. Keep the same `OrchardMapProps` / `OrchardMapHandle` contract and rewrite only `src/components/iPlanted.tsx`:
   - `npm uninstall react-native-maps`
   - `npx expo install expo-maps`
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
6. Run the checks that Expo Go cannot cover:
   - Hybrid satellite imagery and close-pin tapping in the orchard.
   - The custom `NSLocationWhenInUseUsageDescription` prompt text.
   - Precise versus Reduced Location handling.
   - Full Airplane Mode test: view, edit, delete, create with GPS if available, and CSV export.
   - The SQLite constraint and migration check inside the standalone build.
