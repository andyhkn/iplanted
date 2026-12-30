import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Image, StyleSheet, View } from 'react-native';
import MapView, {
  Marker,
  type MapPressEvent,
  type MarkerPressEvent,
  type Region,
} from 'react-native-maps';

import { getPlantPinKind } from '../domain/mapPins';
import {
  getDetailTitle,
  type Coordinates,
  type PlantRecord,
} from '../domain/plant';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  CANDIDATE_PIN_IMAGE,
  PIN_ANCHOR,
  PIN_CENTER_OFFSET,
  PIN_SIZE,
  getPinKindImage,
  type PinImageSource,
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

/**
 * How long a pin keeps tracking view changes when <Image onLoad> does not
 * fire, for example for a local asset already in the cache.
 */
const PIN_TRACK_FALLBACK_MS = 400;

interface PinMarkerProps {
  coordinate: Coordinates;
  image: PinImageSource;
  identifier?: string;
  title?: string;
  accessibilityLabel?: string;
  zIndex?: number;
  onPress?: (event: MarkerPressEvent) => void;
  /** The moving candidate pin always tracks, so it never lags behind. */
  keepTracking?: boolean;
}

/**
 * One map pin. The image sits in a plain, non-collapsable View so the native
 * map can always snapshot it under Fabric. Tracking starts on mount and when
 * the sprite changes, then stops one frame after the image loads (or after a
 * short fallback), so moving the map stays smooth.
 */
function PinMarker(props: PinMarkerProps) {
  const {
    coordinate,
    image,
    identifier,
    title,
    accessibilityLabel,
    zIndex,
    onPress,
    keepTracking = false,
  } = props;
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const frameRef = useRef<number | null>(null);
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (fallbackRef.current !== null) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  };

  useEffect(() => {
    // A new sprite needs a fresh snapshot.
    clearTimers();
    setTracksViewChanges(true);
    if (keepTracking) {
      return clearTimers;
    }
    fallbackRef.current = setTimeout(() => {
      fallbackRef.current = null;
      setTracksViewChanges(false);
    }, PIN_TRACK_FALLBACK_MS);
    return clearTimers;
  }, [image, keepTracking]);

  const handleLoad = () => {
    if (keepTracking) {
      return;
    }
    if (fallbackRef.current !== null) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      setTracksViewChanges(false);
    });
  };

  return (
    <Marker
      identifier={identifier}
      coordinate={{
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
      }}
      title={title}
      accessibilityLabel={accessibilityLabel ?? title}
      zIndex={zIndex}
      centerOffset={PIN_CENTER_OFFSET}
      anchor={PIN_ANCHOR}
      tracksViewChanges={tracksViewChanges}
      stopPropagation
      onPress={onPress}
    >
      <View collapsable={false} style={styles.pinFrame}>
        <Image
          source={image}
          style={styles.pinImage}
          fadeDuration={0}
          onLoad={handleLoad}
        />
      </View>
    </Marker>
  );
}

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
      // A press without a usable point (for example on the user-location dot
      // or a map control) must never create an empty or invalid candidate.
      const coordinate = event.nativeEvent.coordinate as
        | Coordinates
        | undefined;
      if (
        !coordinate ||
        !Number.isFinite(coordinate.latitude) ||
        !Number.isFinite(coordinate.longitude)
      ) {
        return;
      }
      // Idle taps clear the open name card, so forward every mode.
      onMapPress({
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
      });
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
            const kind = getPlantPinKind(plant, mode, adjustingPlantId);
            return (
              <PinMarker
                key={plant.id}
                identifier={plant.id}
                coordinate={{
                  latitude: plant.latitude,
                  longitude: plant.longitude,
                }}
                image={getPinKindImage(kind)}
                // A label, not a title: the floating name card replaces the
                // native Apple Maps callout bubble.
                accessibilityLabel={getDetailTitle(plant)}
                zIndex={
                  mode === 'idle' && selectedPlantId === plant.id ? 10 : 0
                }
                onPress={(event: MarkerPressEvent) => {
                  event.stopPropagation?.();
                  handleMarkerPress(plant.id);
                }}
              />
            );
          })}

          {candidate ? (
            <PinMarker
              key="candidate"
              identifier="candidate"
              coordinate={candidate}
              title="New plant position"
              image={CANDIDATE_PIN_IMAGE}
              keepTracking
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
  pinFrame: {
    width: PIN_SIZE.width,
    height: PIN_SIZE.height,
  },
  pinImage: {
    width: PIN_SIZE.width,
    height: PIN_SIZE.height,
  },
});

export default OrchardMap;
