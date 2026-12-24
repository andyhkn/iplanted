import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import OrchardMap, {
  type Coordinates,
  type OrchardMapHandle,
} from './src/components/iPlanted';
import type { PlantRecord } from './src/domain/plant';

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

function MapPreview() {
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
        <Text style={styles.title}>iPlanted — Phase 0 map test</Text>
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

export default function App() {
  return (
    <SafeAreaProvider>
      <MapPreview />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
