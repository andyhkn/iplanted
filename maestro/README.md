# Maestro end-to-end journeys

These flows drive the built app from outside. They are **written but not yet run**:
they need an `expo-dev-client` build on a simulator or a physical iPhone, and
neither Xcode nor an Apple Developer account exists yet. Treat every flow as a
draft until someone runs it and records the result.

## Before you run

1. Replace `appId` in every flow with the real `ios.bundleIdentifier` from
   `app.json`. The current value is the placeholder `nz.placeholder.iPlanted`.
2. Build and install the app:

   ```bash
   npx eas-cli@latest build --profile development --platform ios
   ```

3. Get a development build onto the device or simulator, keep Metro running, then:

   ```bash
   maestro test maestro/
   ```

`maestro test maestro/01-welcome-and-map.yaml` runs one flow.

## Rules

- A flow that fails because the screen changed is a real defect or a real design
  change. Fix the app, or change the flow in a reviewed pull request. Never
  loosen a flow to make it pass.
- Flows tap by visible text or accessibility label, never by pixel position,
  except for one deliberate map tap that places a pin. Apple Maps tiles differ
  by device and network, so a coordinate tap is the only way to place a plant.
- Maestro is a pre-release gate, not a per-commit gate. See
  `docs/TESTING_AND_QA.md` section 6.
- Each flow starts with `clearState: true`, so the run starts with an empty
  database. CSV import and export journeys need their own fixture and are not
  written yet.
