import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SymbolView } from 'expo-symbols';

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
  PRESSED_OPACITY,
  radii,
  spacing,
  typography,
} from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import ListRow from './ui/ListRow';

export interface SeasonalActivitiesSelectorProps {
  activities: PlantActivities;
  onChange: (next: PlantActivities) => void;
  disabled?: boolean;
}

/**
 * Six collapsed activity rows. Tapping a row opens a grid of months for that
 * one activity; only one grid is open at a time. The grid keeps 4 columns at
 * default text size and widens the cells as Dynamic Type grows.
 */
export default function SeasonalActivitiesSelector(
  props: SeasonalActivitiesSelectorProps,
) {
  const { activities, onChange, disabled = false } = props;
  const { colors, overlay } = useTheme();
  const { isLargeText, isAccessibilityText } = useTextScale();
  const [expanded, setExpanded] = useState<ActivityType | null>(null);

  const cellWidth: StyleProp<ViewStyle> = isAccessibilityText
    ? styles.cellHalf
    : isLargeText
      ? styles.cellThird
      : styles.cellQuarter;

  function toggleMonth(type: ActivityType, month: number) {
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
        return (
          <View key={type}>
            <ListRow
              disabled={disabled}
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={
                months.length > 0
                  ? `${ACTIVITY_LABELS[type]}, ${formatMonthSummary(months)}`
                  : `${ACTIVITY_LABELS[type]}, no months chosen`
              }
              onPress={() => setExpanded(isOpen ? null : type)}
              last={isOpen}
              style={styles.row}
            >
              <SymbolView
                name={ACTIVITY_SYMBOLS[type]}
                size={20}
                tintColor={colors.primary}
                style={styles.icon}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <View style={styles.rowText}>
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                  {ACTIVITY_LABELS[type]}
                </Text>
                {months.length > 0 ? (
                  <Text style={[styles.rowSummary, { color: colors.textMuted }]}>
                    {formatMonthSummary(months)}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.chevron, { color: colors.primary }]}>
                {isOpen ? 'Hide' : 'Change'}
              </Text>
            </ListRow>

            {isOpen ? (
              <View
                style={[
                  styles.grid,
                  { borderBottomColor: colors.borderDivider },
                ]}
              >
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
                          { borderColor: colors.borderControl },
                          { backgroundColor: colors.surfaceSubtle },
                          selected && {
                            backgroundColor: colors.primary,
                            borderColor: colors.primary,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthText,
                            { color: colors.textSecondary },
                            selected && { color: overlay.onDark },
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
  row: {
    paddingHorizontal: spacing[4],
  },
  icon: {
    width: spacing[28],
  },
  rowText: {
    flex: 1,
    paddingRight: spacing[8],
  },
  rowLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  rowSummary: {
    ...typography.small,
    marginTop: spacing[2],
  },
  chevron: {
    ...typography.small,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: spacing[10],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    padding: spacing[3],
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
    minHeight: 44,
    borderRadius: radii[8],
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
