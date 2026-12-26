import type { SymbolViewProps } from 'expo-symbols';

import type { ActivityType } from '../domain/activities';

/** iOS 18-safe SF Symbols, one per activity type. */
export const ACTIVITY_SYMBOLS: Record<
  ActivityType,
  NonNullable<SymbolViewProps['name']>
> = {
  flowering: 'camera.macro',
  spray: 'drop',
  fruit_thinning: 'line.3.horizontal.decrease',
  feed: 'leaf',
  harvest: 'basket',
  prune: 'scissors',
};
