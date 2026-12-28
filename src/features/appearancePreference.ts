import Storage from 'expo-sqlite/kv-store';

/**
 * Light / dark appearance preference.
 *
 * Stored in the key-value store that ships inside `expo-sqlite`, so the app
 * needs no extra native module and no schema change to the orchard database.
 */
export type AppearancePreference = 'light' | 'dark';

const STORAGE_KEY = 'iplanted.appearancePreference';

/**
 * Reads the saved preference. An old "System" choice, or a missing, corrupt
 * or failing read, means Light.
 */
export async function loadAppearancePreference(): Promise<AppearancePreference> {
  try {
    const saved = await Storage.getItem(STORAGE_KEY);
    if (saved === 'dark') {
      return 'dark';
    }
    if (saved === 'system') {
      // Light and dark only now, so an old "System" choice settles on Light.
      void saveAppearancePreference('light');
    }
    return 'light';
  } catch {
    return 'light';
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
