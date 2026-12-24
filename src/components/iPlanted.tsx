import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  type MapPressEvent,
  type MarkerPressEvent,
  type Region,
} from 'react-native-maps';

import type { PlantRecord } from '../domain/plant';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface OrchardMapHandle {
  centerOn(coords: Coordinates, zoom?: 'orchard' | 'overview'): void;
}

export interface OrchardMapProps {
  plants: PlantRecord[];
  mode: 'idle' | 'placing' | 'adjusting';
  candidate: Coordinates | null;
  adjustingPlantId: string | null;
  isMyLocationEnabled: boolean;
  initialCenter: Coordinates;
  initialZoom: 'orchard' | 'overview';
  onMapPress: (coords: Coordinates) => void;
  onMarkerPress: (plantId: string) => void;
}

const DELTAS = {
  orchard: { latitudeDelta: 0.001, longitudeDelta: 0.001 },
  overview: { latitudeDelta: 12, longitudeDelta: 12 },
} as const;

function displayLabel(plant: PlantRecord): string {
  const values = [plant.variety, plant.species_common, plant.category];
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) {
      return trimmed;
    }
  }
  return 'Unnamed plant';
}

const OrchardMap = forwardRef<OrchardMapHandle, OrchardMapProps>(
  function OrchardMap(props, ref) {
    const {
      plants,
      mode,
      candidate,
      adjustingPlantId,
      isMyLocationEnabled,
      initialCenter,
      initialZoom,
      onMapPress,
      onMarkerPress,
    } = props;

    const mapRef = useRef<MapView | null>(null);

    // Build the first camera once. A changing key or region would remount the map.
    const [initialRegion] = useState<Region>(() => ({
      ...initialCenter,
      ...DELTAS[initialZoom],
    }));

    useImperativeHandle(
      ref,
      () => ({
        centerOn(coords: Coordinates, zoom: 'orchard' | 'overview' = 'orchard') {
          mapRef.current?.animateToRegion(
            { ...coords, ...DELTAS[zoom] },
            350,
          );
        },
      }),
      [],
    );

    const handleMapPress = (event: MapPressEvent) => {
      // Marker taps also arrive here on iOS. Ignore them.
      if (event.nativeEvent.action === 'marker-press') {
        return;
      }
      if (mode === 'placing' || mode === 'adjusting') {
        onMapPress(event.nativeEvent.coordinate);
      }
    };

    const handleMarkerPress = (plantId: string) => {
      if (mode === 'idle') {
        onMarkerPress(plantId);
      }
    };

    const showHint = mode === 'placing' || mode === 'adjusting';

    return (
      <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={initialRegion}
          mapType="hybrid"
          moveOnMarkerPress={false}
          showsMyLocationButton={false}
          showsUserLocation={isMyLocationEnabled}
          showsPointsOfInterests={false}
          onPress={handleMapPress}
        >
          {plants.map((plant) => {
            const isAdjusting =
              mode === 'adjusting' && adjustingPlantId === plant.id;
            return (
              <Marker
                key={plant.id}
                identifier={plant.id}
                coordinate={{
                  latitude: plant.latitude,
                  longitude: plant.longitude,
                }}
                title={displayLabel(plant)}
                pinColor={isAdjusting ? 'blue' : 'green'}
                stopPropagation
                onPress={(event: MarkerPressEvent) => {
                  event.stopPropagation?.();
                  handleMarkerPress(plant.id);
                }}
              />
            );
          })}

          {candidate ? (
            <Marker
              key="candidate"
              identifier="candidate"
              coordinate={candidate}
              title="New plant position"
              pinColor="red"
              stopPropagation
            />
          ) : null}
        </MapView>

        {showHint ? (
          <View style={styles.hint} pointerEvents="none">
            <Text style={styles.hintText}>
              Zoom in to place near an existing plant
            </Text>
          </View>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hint: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 120,
    alignItems: 'center',
  },
  hintText: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: '#fff',
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
    textAlign: 'center',
  },
});

export default OrchardMap;
