import type { ImageRequireSource, ImageURISource } from 'react-native';

import type { PlantPinKind } from '../domain/mapPins';

/**
 * Teardrop map pin sprites (assets/pins/).
 * The canvas is 40×48pt with the tip at (20, 39).
 * When the app moves to expo-maps later, the same PNGs plug into
 * AppleMaps.Annotation.
 *
 * Never import this file from a module compiled by tsconfig.test.json.
 */
export type PinImageSource = ImageURISource | ImageRequireSource;

export const PIN_SIZE = { width: 40, height: 48 } as const;

/** iOS Apple Maps offset so the bottom tip (y=39), not the middle, sits on the coordinate. */
export const PIN_CENTER_OFFSET = { x: 0, y: -15 } as const;

/** Android Google Maps normalised anchor (39 / 48 = 0.8125). */
export const PIN_ANCHOR = { x: 0.5, y: 39 / 48 } as const;

const CATEGORY_PIN_IMAGES: Record<string, PinImageSource> = {
  fruit: require('../../assets/pins/pin-fruit.png'),
  nut: require('../../assets/pins/pin-nut.png'),
  berries: require('../../assets/pins/pin-berries.png'),
  other: require('../../assets/pins/pin-other.png'),
};

export const ADJUSTING_PIN_IMAGE: PinImageSource =
  require('../../assets/pins/pin-adjusting.png');

export const CANDIDATE_PIN_IMAGE: PinImageSource =
  require('../../assets/pins/pin-candidate.png');

const PIN_KIND_IMAGES: Record<PlantPinKind, PinImageSource> = {
  fruit: CATEGORY_PIN_IMAGES.fruit,
  nut: CATEGORY_PIN_IMAGES.nut,
  berries: CATEGORY_PIN_IMAGES.berries,
  other: CATEGORY_PIN_IMAGES.other,
  adjusting: ADJUSTING_PIN_IMAGE,
};

/** Resolve the pin kind from `getPlantPinKind` to its sprite. */
export function getPinKindImage(kind: PlantPinKind): PinImageSource {
  return PIN_KIND_IMAGES[kind];
}

/** Every pin sprite, for the design system preview. */
export const ALL_PIN_IMAGES: { key: string; label: string; image: PinImageSource }[] =
  [
    { key: 'fruit', label: 'Fruit', image: CATEGORY_PIN_IMAGES.fruit },
    { key: 'nut', label: 'Nut', image: CATEGORY_PIN_IMAGES.nut },
    { key: 'berries', label: 'Berries', image: CATEGORY_PIN_IMAGES.berries },
    {
      key: 'other',
      label: 'Other & uncategorised',
      image: CATEGORY_PIN_IMAGES.other,
    },
    { key: 'adjusting', label: 'Adjusting', image: ADJUSTING_PIN_IMAGE },
    { key: 'candidate', label: 'New position', image: CANDIDATE_PIN_IMAGE },
  ];

/**
 * Resolve a plant's category to its pin sprite.
 * A null, empty or unrecognised category falls back to the Other pin.
 */
export function getCategoryPinImage(
  category: string | null | undefined,
): PinImageSource {
  const key = category?.trim().toLowerCase();
  if (key === 'fruit' || key === 'nut' || key === 'berries') {
    return CATEGORY_PIN_IMAGES[key];
  }
  return CATEGORY_PIN_IMAGES.other;
}
