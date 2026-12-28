import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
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
  PIN_SIZE,
  getCategoryPinImage,
} from './categoryPins';

export type { Coordinates };

export type MapZoom = 'orchard' | 'overview' | 'reduced';

export interface OrchardMapHandle {
  /**
   * Move the camera to a point. `resetHeading` also turns the map north-up,
   * which is what Locate me does after the person has rotated the map.
   */
  centerOn(
    coords: Coordinates,
    zoom?: MapZoom,
    options?: { resetHeading?: boolean },
  ): void;
}

export interface OrchardMapProps {
  plants: PlantRecord[];
  mode: 'idle' | 'placing' | 'adjusting';
  candidate: Coordinates | null;
  adjustingPlantId: string | null;
  isMyLocationEnabled: boolean;
  /** The plant whose floating name card is open, if any. */
  selectedPlantId?: string | null;
  /** The first camera. Read once, so the map never remounts. */
  initialRegion: Region;
  onMapPress: (coords: Coordinates) => void;
  onMarkerPress: (plantId: string) => void;
  /** Fires once when the map is ready to show a camera move. */
  onMapReady?: () => void;
  /** Fires on a real user touch or drag, never on a programmatic move. */
  onUserInteract?: () => void;
}

const DELTAS: Record<MapZoom, { latitudeDelta: number; longitudeDelta: number }> =
  {
    orchard: { latitudeDelta: 0.001, longitudeDelta: 0.001 },
    overview: { latitudeDelta: 12, longitudeDelta: 12 },
    reduced: { latitudeDelta: 0.1, longitudeDelta: 0.1 },
  };

/** The matching camera zoom for each region delta (log2(360 / delta)). */
const ZOOM_LEVELS: Record<MapZoom, number> = {
  orchard: 18.5,
  overview: 5,
  reduced: 12,
};

const OrchardMap = forwardRef<OrchardMapHandle, OrchardMapProps>(
  function OrchardMap(props, ref) {
    const {
      plants,
      mode,
      candidate,
      adjustingPlantId,
      isMyLocationEnabled,
      selectedPlantId = null,
      initialRegion,
      onMapPress,
      onMarkerPress,
      onMapReady,
      onUserInteract,
    } = props;

    const mapRef = useRef<MapView | null>(null);
    const reduceMotion = useReduceMotion();

    // Read the first camera once. A changing key or region would remount the map.
    const [firstRegion] = useState<Region>(() => initialRegion);

    useImperativeHandle(
      ref,
      () => ({
        centerOn(
          coords: Coordinates,
          zoom: MapZoom = 'orchard',
          options: { resetHeading?: boolean } = {},
        ) {
          const map = mapRef.current;
          if (map === null) {
            return;
          }
          const duration = reduceMotion ? 0 : 350;
          if (options.resetHeading === true) {
            // One camera move carries the centre, the zoom and north-up, so a
            // second call never cancels the first on Apple Maps.
            map.animateCamera(
              { center: coords, heading: 0, pitch: 0, zoom: ZOOM_LEVELS[zoom] },
              { duration },
            );
            return;
          }
          map.animateToRegion({ ...coords, ...DELTAS[zoom] }, duration);
        },
      }),
      [reduceMotion],
    );

    const handleMapPress = (event: MapPressEvent) => {
      onUserInteract?.();
      // Marker taps also arrive here on iOS. Ignore them.
      if (event.nativeEvent.action === 'marker-press') {
        return;
      }
      // Idle taps clear the open name card, so forward every mode.
      onMapPress(event.nativeEvent.coordinate);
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
          initialRegion={firstRegion}
          mapType="hybrid"
          moveOnMarkerPress={false}
          showsMyLocationButton={false}
          showsUserLocation={isMyLocationEnabled}
          showsPointsOfInterests={false}
          // The person may turn the map with two fingers. Apple Maps then
          // shows its compass at the top right, and a tap on it goes north-up.
          showsCompass
          rotateEnabled
          accessibilityLabel="Orchard map"
          onPress={handleMapPress}
          onMapReady={() => onMapReady?.()}
          onPanDrag={() => onUserInteract?.()}
          onTouchStart={() => onUserInteract?.()}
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
                // A label, not a title: the floating name card replaces the
                // native Apple Maps callout bubble.
                accessibilityLabel={getDetailTitle(plant)}
                zIndex={
                  mode === 'idle' && selectedPlantId === plant.id ? 10 : 0
                }
                centerOffset={PIN_CENTER_OFFSET}
                anchor={PIN_ANCHOR}
                stopPropagation
                onPress={(event: MarkerPressEvent) => {
                  event.stopPropagation?.();
                  handleMarkerPress(plant.id);
                }}
              >
                {/**
                 * The pin is a child view, not the `image` prop. In Bridgeless
                 * mode the `image` prop cannot load a local PNG and draws
                 * nothing. A plain Image child snapshots reliably.
                 */}
                <Image
                  source={
                    isAdjusting
                      ? ADJUSTING_PIN_IMAGE
                      : getCategoryPinImage(plant.category)
                  }
                  style={PIN_SIZE}
                  fadeDuration={0}
                />
              </Marker>
            );
          })}

          {candidate ? (
            <Marker
              key="candidate"
              identifier="candidate"
              coordinate={candidate}
              title="New plant position"
              centerOffset={PIN_CENTER_OFFSET}
              anchor={PIN_ANCHOR}
              stopPropagation
            >
              <Image
                source={CANDIDATE_PIN_IMAGE}
                style={PIN_SIZE}
                fadeDuration={0}
              />
            </Marker>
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
