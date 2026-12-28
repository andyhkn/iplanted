import Storage from 'expo-sqlite/kv-store';

/**
 * Whether the person has already seen the first-run Quick guide.
 *
 * Stored in the key-value store that ships inside `expo-sqlite`, so the app
 * needs no extra native module and no schema change to the orchard database.
 * A missing, corrupt or failing read returns false, so the guide is shown once.
 */

const STORAGE_KEY = 'iplanted.quickGuideSeen';

/** True only when the guide was dismissed before. */
export async function loadQuickGuideSeen(): Promise<boolean> {
  try {
    return (await Storage.getItem(STORAGE_KEY)) === 'true';
  } catch {
    return false;
  }
}

/** Remember that the guide is done. A storage error must never break the UI. */
export async function saveQuickGuideSeen(): Promise<void> {
  try {
    await Storage.setItem(STORAGE_KEY, 'true');
  } catch {
    // The guide still closes for this session.
  }
}
