import Storage from 'expo-sqlite/kv-store';

/**
 * Light / dark / system appearance preference.
 *
 * Stored in the key-value store that ships inside `expo-sqlite`, so the app
 * needs no extra native module and no schema change to the orchard database.
 */
export type AppearancePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'iplanted.appearancePreference';

function isAppearancePreference(
  value: unknown,
): value is AppearancePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Reads the saved preference. Missing, corrupt or failing reads mean System. */
export async function loadAppearancePreference(): Promise<AppearancePreference> {
  try {
    const saved = await Storage.getItem(STORAGE_KEY);
    return isAppearancePreference(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

/** Writes the preference. A storage error must never break the UI. */
export async function saveAppearancePreference(
  preference: AppearancePreference,
): Promise<void> {
  try {
    await Storage.setItem(STORAGE_KEY, preference);
  } catch {
    // The choice still applies for this session.
  }
}
