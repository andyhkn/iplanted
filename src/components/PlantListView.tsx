import { useMemo } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import {
  getListMatchMessage,
  getListSubtitle,
  getListTitle,
  sortPlantsForList,
  type ListSortMode,
} from '../domain/plantList';
import { isExploreFilterActive, type ExploreFilter } from '../domain/exploreFilter';
import type { PlantRecord } from '../domain/plant';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  radii,
  spacing,
  tabularNums,
  typography,
} from '../theme/tokens';
import { getCategoryPinImage } from './categoryPins';
import Button from './ui/Button';
import Card from './ui/Card';

export interface PlantListViewProps {
  /** Every saved plant, for the count line and the empty states. */
  plants: readonly PlantRecord[];
  /** The plants that pass the Explore filter. */
  visiblePlants: readonly PlantRecord[];
  filter: ExploreFilter;
  sortMode: ListSortMode;
  onOpenPlant: (plantId: string) => void;
  onClearFilters: () => void;
}

/**
 * The List view. It sits over the still-mounted map as an opaque sheet, so
 * the map keeps its camera and only the visible plants are listed.
 */
export default function PlantListView(props: PlantListViewProps) {
  const {
    plants,
    visiblePlants,
    filter,
    sortMode,
    onOpenPlant,
    onClearFilters,
  } = props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();

  const sorted = useMemo(
    () => sortPlantsForList(visiblePlants, sortMode),
    [visiblePlants, sortMode],
  );
  const now = new Date();
  const filterActive = isExploreFilterActive(filter);
  const message = getListMatchMessage(
    visiblePlants.length,
    plants.length,
    filter,
    now,
  );

  // Clear the top toggle row and the bottom dock, plus the filter pill when
  // one is shown above the dock. These follow the topStack paddingTop
  // (insets.top + spacing[16]) and the dockStack bottom (insets.bottom +
  // spacing[24]) so the first and last rows stay unobstructed.
  const topPadding = insets.top + spacing[16] + 38 + spacing[24];
  const bottomPadding =
    insets.bottom +
    spacing[24] +
    spacing[12] * 2 +
    56 +
    spacing[16] +
    (filterActive ? spacing[48] + spacing[8] : 0);

  if (plants.length === 0) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: topPadding },
        ]}
      >
        <View style={styles.emptyWrap}>
          <Card style={styles.emptyCard}>
            <Text style={[styles.emptyTitle, { color: colors.textHeading }]}>
              No plants yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Tap Add below to place your first plant on the map.
            </Text>
          </Card>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={sorted}
        keyExtractor={(plant) => plant.id}
        contentContainerStyle={{
          paddingTop: topPadding,
          paddingBottom: bottomPadding,
        }}
        ListHeaderComponent={
          <Text
            accessibilityRole="header"
            style={[
              styles.matchMessage,
              { color: colors.textSecondary },
              tabularNums,
            ]}
          >
            {message}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: colors.textHeading }]}>
                No matching plants
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Change the filters in Explore to see more plants.
              </Text>
              <Button
                label="Clear filters"
                variant="neutral"
                bordered
                onPress={onClearFilters}
                style={styles.emptyButton}
              />
            </Card>
          </View>
        }
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === sorted.length - 1;
          const title = getListTitle(item, filter, now);
          const subtitle = getListSubtitle(item);
          const label =
            subtitle === null ? title : `${title}, ${subtitle}`;
          return (
            <View
              style={[
                styles.rowOuter,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderHairline,
                },
                isFirst && styles.rowOuterFirst,
                isLast && styles.rowOuterLast,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => onOpenPlant(item.id)}
                style={({ pressed }) => [
                  styles.row,
                  { borderBottomColor: colors.borderHairline },
                  !isLast && styles.rowDivider,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.pinWell,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <Image
                    source={getCategoryPinImage(item.category)}
                    style={styles.pinImage}
                    resizeMode="contain"
                    fadeDuration={0}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                </View>
                <View style={styles.rowText}>
                  <Text
                    numberOfLines={isAccessibilityText ? undefined : 1}
                    style={[styles.rowTitle, { color: colors.textHeading }]}
                  >
                    {title}
                  </Text>
                  {subtitle !== null ? (
                    <Text
                      numberOfLines={isAccessibilityText ? undefined : 1}
                      style={[
                        styles.rowSubtitle,
                        { color: colors.textSecondary },
                        tabularNums,
                      ]}
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <SymbolView
                  name="chevron.right"
                  size={14}
                  weight="semibold"
                  tintColor={colors.textMuted}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  matchMessage: {
    ...typography.footnoteStrong,
    paddingHorizontal: spacing[16],
    paddingBottom: spacing[12],
  },
  rowOuter: {
    marginHorizontal: spacing[16],
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowOuterFirst: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
  },
  rowOuterLast: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomLeftRadius: radii.card,
    borderBottomRightRadius: radii.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    minHeight: 58,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pinWell: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pinImage: {
    width: 24,
    height: 29,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    gap: spacing[4],
  },
  rowTitle: {
    ...typography.bodyStrong,
  },
  rowSubtitle: {
    ...typography.footnote,
  },
  emptyWrap: {
    paddingHorizontal: spacing[16],
  },
  emptyCard: {
    padding: spacing[16],
    gap: spacing[8],
    minHeight: MIN_TOUCH_TARGET,
  },
  emptyTitle: {
    ...typography.bodyStrong,
  },
  emptyText: {
    ...typography.footnote,
  },
  emptyButton: {
    marginTop: spacing[4],
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
