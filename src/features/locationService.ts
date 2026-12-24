import * as Location from 'expo-location';
import { Linking } from 'react-native';

import type { Coordinates } from '../domain/plant';

export type LocationAccuracy = 'highest' | 'balanced';

export type LocationOutcome =
  | {
      kind: 'ok';
      coordinates: Coordinates;
      accuracy: number | null;
      isReduced: boolean;
    }
  | { kind: 'denied'; canAskAgain: boolean }
  | { kind: 'timeout' }
  | { kind: 'error'; message: string };

const TIMEOUT_MS = 20000;

function cleanAccuracy(value: number | null): number | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0
    ? value
    : null;
}

/**
 * Ask for foreground permission only when this function runs, then take one
 * position fix. A slow fix is cut off after 20 seconds. The caller must ignore
 * the result if the request was cancelled or replaced.
 */
export async function getOneTimeLocation(
  accuracy: LocationAccuracy,
): Promise<LocationOutcome> {
  let permission: Location.LocationPermissionResponse;
  try {
    permission = await Location.requestForegroundPermissionsAsync();
  } catch {
    return {
      kind: 'error',
      message: 'Could not ask for location permission. Tap the map instead.',
    };
  }

  if (!permission.granted) {
    return { kind: 'denied', canAskAgain: permission.canAskAgain };
  }

  const isReduced = permission.ios?.accuracy === 'reduced';
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('location-timeout')), TIMEOUT_MS);
    });

    const position = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy:
          accuracy === 'highest'
            ? Location.Accuracy.Highest
            : Location.Accuracy.Balanced,
      }),
      timeout,
    ]);

    return {
      kind: 'ok',
      coordinates: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
      accuracy: cleanAccuracy(position.coords.accuracy),
      isReduced,
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'location-timeout') {
      return { kind: 'timeout' };
    }
    return {
      kind: 'error',
      message: 'Could not get your location. Tap the map to place the plant.',
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function openLocationSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // The user can open iOS Settings by hand.
  }
}
