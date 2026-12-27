import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, {
  Marker,
  type MapPressEvent,
  type MarkerPressEvent,
  type Region,
} from 'react-native-maps';

import {
  getDetailTitle,
  type Coordinates,
  type PlantRecord,
} from '../domain/plant';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  ADJUSTING_PIN_IMAGE,
  CANDIDATE_PIN_IMAGE,
  PIN_ANCHOR,
  PIN_CENTER_OFFSET,
  getCategoryPinImage,
} from './categoryPins';

export type { Coordinates };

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
    const reduceMotion = useReduceMotion();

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
            reduceMotion ? 0 : 350,
          );
        },
      }),
      [reduceMotion],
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
          // Apple Maps shows a compass at the top right as soon as the map
          // turns. Keep the map north-up so it never appears.
          showsCompass={false}
          rotateEnabled={false}
          accessibilityLabel="Orchard map"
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
                title={getDetailTitle(plant)}
                image={
                  isAdjusting
                    ? ADJUSTING_PIN_IMAGE
                    : getCategoryPinImage(plant.category)
                }
                centerOffset={PIN_CENTER_OFFSET}
                anchor={PIN_ANCHOR}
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
              image={CANDIDATE_PIN_IMAGE}
              centerOffset={PIN_CENTER_OFFSET}
              anchor={PIN_ANCHOR}
              stopPropagation
            />
          ) : null}
        </MapView>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default OrchardMap;
