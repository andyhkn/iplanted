import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import OrchardMap, {
  type Coordinates,
  type OrchardMapHandle,
} from './src/components/iPlanted';
import type { PlantRecord } from './src/domain/plant';
import { openAppDatabase, type AppDatabase } from './src/db/database';
import { getSchemaVersion } from './src/db/migrations';

const ORCHARD_CENTER: Coordinates = {
  latitude: -39.6395,
  longitude: 176.839,
};

const POC_PLANTS: PlantRecord[] = [
  {
    id: 'poc-apple',
    category: 'Fruit tree',
    species_common: 'Apple',
    variety: 'Braeburn',
    planted_date: null,
    latitude: -39.63948,
    longitude: 176.83902,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination: null,
    notes: null,
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
  },
  {
    id: 'poc-pear',
    category: 'Fruit tree',
    species_common: 'Pear',
    variety: 'Packham',
    planted_date: null,
    latitude: -39.63952,
    longitude: 176.83906,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination: null,
    notes: null,
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
  },
];

type DatabaseState =
  | { kind: 'loading' }
  | { kind: 'ready'; version: number; check: string }
  | { kind: 'error'; message: string };

/**
 * Temporary Phase 1 check: insert a row with an impossible position and
 * confirm the SQLite CHECK rejects it. The row is removed in all cases.
 * Remove this function once the owner has seen it pass on the phone.
 */
async function runDatabaseSelfCheck(db: AppDatabase): Promise<string> {
  const timestamp = new Date().toISOString();
  const id = 'startup-self-check';
  try {
    await db.runAsync(
      `INSERT INTO plants (
        id, latitude, longitude, location_source, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, 999, 999, 'manual', timestamp, timestamp],
    );
    return 'FAIL - bad position was accepted';
  } catch {
    return 'PASS - bad position was rejected';
  } finally {
    await db.runAsync('DELETE FROM plants WHERE id = ?', [id]);
  }
}

function LoadingScreen() {
  return (
    <View style={styles.centre}>
      <ActivityIndicator />
      <Text style={styles.centreText}>Opening your plant records...</Text>
      <StatusBar style="dark" />
    </View>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.centre, { paddingTop: insets.top }]}>
      <Text style={styles.errorTitle}>iPlanted could not open its records</Text>
      <Text style={styles.errorText}>{message}</Text>
      <Text style={styles.errorText}>
        Close the app and open it again. If the problem stays, tell the owner
        of the project what this message says.
      </Text>
      <StatusBar style="dark" />
    </View>
  );
}

function MapPreview({ databaseInfo }: { databaseInfo: string }) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<OrchardMapHandle | null>(null);
  const [lastAction, setLastAction] = useState('No taps yet');
  const [mode, setMode] = useState<'idle' | 'placing'>('idle');

  return (
    <View style={styles.container}>
      <OrchardMap
        ref={mapRef}
        plants={POC_PLANTS}
        mode={mode}
        candidate={null}
        adjustingPlantId={null}
        isMyLocationEnabled={false}
        initialCenter={ORCHARD_CENTER}
        initialZoom="orchard"
        onMapPress={(coords) => {
          console.log('Map tap', coords);
          setLastAction(
            `Map tap: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
          );
        }}
        onMarkerPress={(plantId) => {
          console.log('Marker tap', plantId);
          setLastAction(`Marker tap: ${plantId}`);
        }}
      />

      <View
        style={[styles.debugPanel, { top: insets.top + 12 }]}
        pointerEvents="none"
      >
        <Text style={styles.title}>iPlanted - Phase 1 database test</Text>
        <Text style={styles.databaseText}>{databaseInfo}</Text>
        <Text style={styles.debugText}>{lastAction}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        style={[styles.modeButton, { bottom: insets.bottom + 20 }]}
        onPress={() => {
          const next = mode === 'idle' ? 'placing' : 'idle';
          setMode(next);
          setLastAction(
            next === 'idle'
              ? 'Idle mode: tap a pin'
              : 'Placing mode: tap the map',
          );
        }}
      >
        <Text style={styles.modeButtonText}>
          {mode === 'idle' ? 'Mode: tap pins' : 'Mode: tap map'}
        </Text>
      </Pressable>

      <StatusBar style="light" />
    </View>
  );
}

function RootScreen() {
  const [database, setDatabase] = useState<DatabaseState>({ kind: 'loading' });

  useEffect(() => {
    let active = true;

    async function start() {
      try {
        const db = await openAppDatabase();
        const version = await getSchemaVersion(db);
        const check = await runDatabaseSelfCheck(db);
        if (active) {
          setDatabase({ kind: 'ready', version, check });
        }
      } catch (error) {
        if (active) {
          setDatabase({
            kind: 'error',
            message:
              error instanceof Error ? error.message : 'Unknown database error',
          });
        }
      }
    }

    void start();
    return () => {
      active = false;
    };
  }, []);

  if (database.kind === 'loading') {
    return <LoadingScreen />;
  }

  if (database.kind === 'error') {
    return <ErrorScreen message={database.message} />;
  }

  return (
    <MapPreview
      databaseInfo={`Database ready - schema v${database.version} - ${database.check}`}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RootScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 28,
  },
  centreText: {
    marginTop: 12,
    fontSize: 16,
    color: '#222',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#8a1c1c',
    textAlign: 'center',
  },
  errorText: {
    marginTop: 10,
    fontSize: 15,
    color: '#333',
    textAlign: 'center',
  },
  debugPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  databaseText: {
    color: '#ffe08a',
    fontSize: 13,
    marginTop: 4,
  },
  debugText: {
    color: '#d7ffd7',
    fontSize: 13,
    marginTop: 4,
  },
  modeButton: {
    position: 'absolute',
    alignSelf: 'center',
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#1b5e20',
    justifyContent: 'center',
  },
  modeButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
