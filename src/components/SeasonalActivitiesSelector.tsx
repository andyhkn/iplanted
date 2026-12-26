import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  MONTH_SHORT_LABELS,
  formatMonthSummary,
  type ActivityType,
  type PlantActivities,
} from '../domain/activities';
import { ACTIVITY_SYMBOLS } from './activitySymbols';

export interface SeasonalActivitiesSelectorProps {
  activities: PlantActivities;
  onChange: (next: PlantActivities) => void;
  disabled?: boolean;
}

/**
 * Six collapsed activity rows. Tapping a row opens a 4 x 3 grid of months
 * for that one activity; only one grid is open at a time.
 */
export default function SeasonalActivitiesSelector(
  props: SeasonalActivitiesSelectorProps,
) {
  const { activities, onChange, disabled = false } = props;
  const [expanded, setExpanded] = useState<ActivityType | null>(null);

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
          <View key={type} style={styles.block}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={
                months.length > 0
                  ? `${ACTIVITY_LABELS[type]}, ${formatMonthSummary(months)}`
                  : `${ACTIVITY_LABELS[type]}, no months chosen`
              }
              disabled={disabled}
              onPress={() => setExpanded(isOpen ? null : type)}
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name={ACTIVITY_SYMBOLS[type]}
                size={20}
                tintColor="#1b5e20"
                style={styles.icon}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{ACTIVITY_LABELS[type]}</Text>
                {months.length > 0 ? (
                  <Text style={styles.rowSummary}>
                    {formatMonthSummary(months)}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.chevron}>{isOpen ? 'Hide' : 'Change'}</Text>
            </Pressable>

            {isOpen ? (
              <View style={styles.grid}>
                {MONTH_SHORT_LABELS.map((label, index) => {
                  const month = index + 1;
                  const selected = months.includes(month);
                  return (
                    <View key={month} style={styles.cell}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`${label} ${month}`}
                        disabled={disabled}
                        onPress={() => toggleMonth(type, month)}
                        style={({ pressed }) => [
                          styles.month,
                          selected && styles.monthSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthText,
                            selected && styles.monthTextSelected,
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
  block: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d6d6d6',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  icon: {
    width: 28,
  },
  rowText: {
    flex: 1,
    paddingRight: 8,
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  rowSummary: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  chevron: {
    fontSize: 14,
    color: '#1b5e20',
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 10,
  },
  cell: {
    width: '25%',
    padding: 3,
  },
  month: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5b5b5',
    backgroundColor: '#f7f7f7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthSelected: {
    backgroundColor: '#1b5e20',
    borderColor: '#1b5e20',
  },
  monthText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  monthTextSelected: {
    color: '#fff',
  },
  pressed: {
    opacity: 0.6,
  },
});
