import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';

import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  MONTH_SHORT_LABELS,
  formatMonthSummary,
  type ActivityType,
  type PlantActivities,
} from '../domain/activities';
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
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import ListRow from './ui/ListRow';

export interface SeasonalActivitiesSelectorProps {
  activities: PlantActivities;
  onChange: (next: PlantActivities) => void;
  disabled?: boolean;
}

/** Light tap feedback on a month cell. iOS only, and never throws. */
function fireLightHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics are a nicety; a missing taptic engine must not break a tap.
  }
}

/**
 * Six collapsed activity rows inside one card. Tapping a row opens a calm
 * month grid for that one activity; only one grid is open at a time. The grid
 * keeps 4 columns at default text size and widens the cells as Dynamic Type
 * grows.
 */
export default function SeasonalActivitiesSelector(
  props: SeasonalActivitiesSelectorProps,
) {
  const { activities, onChange, disabled = false } = props;
  const { colors } = useTheme();
  const { isLargeText, isAccessibilityText } = useTextScale();
  const [expanded, setExpanded] = useState<ActivityType | null>(null);

  const cellWidth: StyleProp<ViewStyle> = isAccessibilityText
    ? styles.cellHalf
    : isLargeText
      ? styles.cellThird
      : styles.cellQuarter;

  function toggleMonth(type: ActivityType, month: number) {
    fireLightHaptic();
    const current = activities[type];
    const next = current.includes(month)
      ? current.filter((value) => value !== month)
      : [...current, month].sort((left, right) => left - right);
    onChange({ ...activities, [type]: next });
  }

  return (
    <View>
      {ACTIVITY_TYPES.map((type) => {
        const isOpen = expanded === type;
        const months = activities[type];
        const earthWell = type === 'spray' || type === 'harvest';
        return (
          <View key={type}>
            <ListRow
              disabled={disabled}
              last={isOpen}
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={
                months.length > 0
                  ? `${ACTIVITY_LABELS[type]}, ${formatMonthSummary(months)}`
                  : `${ACTIVITY_LABELS[type]}, no months chosen`
              }
              onPress={() => setExpanded(isOpen ? null : type)}
            >
              <View
                style={[
                  styles.iconWell,
                  {
                    backgroundColor: earthWell
                      ? colors.earthTint
                      : colors.primaryTint,
                  },
                ]}
              >
                <SymbolView
                  name={ACTIVITY_SYMBOLS[type]}
                  size={16}
                  tintColor={earthWell ? colors.earth : colors.primary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </View>

              <View style={styles.rowText}>
                <Text
                  style={[styles.rowLabel, { color: colors.textPrimary }]}
                >
                  {ACTIVITY_LABELS[type]}
                </Text>
                {months.length > 0 ? (
                  <View style={styles.pillRow}>
                    {months.map((month) => (
                      <View
                        key={month}
                        style={[
                          styles.pill,
                          { backgroundColor: colors.primaryTint },
                        ]}
                      >
                        <Text
                          style={[
                            styles.pillText,
                            { color: colors.primary },
                            tabularNums,
                          ]}
                        >
                          {MONTH_SHORT_LABELS[month - 1]}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>

              <SymbolView
                name={isOpen ? 'chevron.down' : 'chevron.right'}
                size={14}
                weight="semibold"
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </ListRow>

            {isOpen ? (
              <View style={styles.grid}>
                {MONTH_SHORT_LABELS.map((label, index) => {
                  const month = index + 1;
                  const selected = months.includes(month);
                  return (
                    <View key={month} style={[styles.cell, cellWidth]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`${label} ${month}`}
                        disabled={disabled}
                        onPress={() => toggleMonth(type, month)}
                        style={({ pressed }) => [
                          styles.month,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : colors.surfaceElevated,
                            borderWidth: selected ? 0 : StyleSheet.hairlineWidth,
                            borderColor: colors.borderHairline,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthText,
                            {
                              color: selected
                                ? colors.onPrimary
                                : colors.textSecondary,
                            },
                            tabularNums,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  iconWell: {
    width: 30,
    height: 30,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
    flexShrink: 0,
  },
  rowText: {
    flex: 1,
    paddingRight: spacing[8],
  },
  rowLabel: {
    ...typography.body,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[4],
    marginTop: spacing[4],
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing[8],
    paddingVertical: 2,
  },
  pillText: {
    ...typography.caption,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing[8],
    paddingBottom: spacing[12],
  },
  cell: {
    padding: spacing[4],
  },
  cellQuarter: {
    width: '25%',
  },
  cellThird: {
    width: '33.333%',
  },
  cellHalf: {
    width: '50%',
  },
  month: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    ...typography.subheadStrong,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
