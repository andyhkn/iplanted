import type { PlantRecord } from './plant';

/**
 * The first camera for the map. Pure data only: no Expo, React Native or theme
 * imports, so Node's test runner can compile and call it.
 */
export interface StarterRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/** Shown when the locale country is unknown or has no entry of its own. */
export const WORLD_REGION: StarterRegion = {
  latitude: 20,
  longitude: 0,
  latitudeDelta: 100,
  longitudeDelta: 120,
};

const STARTER_REGIONS: Record<string, StarterRegion> = {
  NZ: { latitude: -41, longitude: 173, latitudeDelta: 14, longitudeDelta: 14 },
  AU: { latitude: -27, longitude: 134, latitudeDelta: 36, longitudeDelta: 44 },
  GB: { latitude: 55, longitude: -3, latitudeDelta: 12, longitudeDelta: 11 },
  IE: { latitude: 53.4, longitude: -8, latitudeDelta: 5, longitudeDelta: 6 },
  US: { latitude: 38, longitude: -96, latitudeDelta: 30, longitudeDelta: 62 },
  CA: { latitude: 58, longitude: -96, latitudeDelta: 36, longitudeDelta: 90 },
  ZA: { latitude: -28.5, longitude: 25, latitudeDelta: 15, longitudeDelta: 18 },
};

/** A region that frames the whole country of the given locale region code. */
export function getStarterRegion(regionCode?: string | null): StarterRegion {
  const key = typeof regionCode === 'string' ? regionCode.trim().toUpperCase() : '';
  return STARTER_REGIONS[key] ?? WORLD_REGION;
}

/**
 * The first camera for a cold start. With saved plants it looks at the most
 * recently updated one; with none it frames the locale country.
 */
export function getInitialMapRegion(
  plants: readonly PlantRecord[],
  regionCode?: string | null,
): StarterRegion {
  const latest = [...plants].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  )[0];

  if (latest) {
    return {
      latitude: latest.latitude,
      longitude: latest.longitude,
      latitudeDelta: 0.001,
      longitudeDelta: 0.001,
    };
  }

  return getStarterRegion(regionCode);
}
