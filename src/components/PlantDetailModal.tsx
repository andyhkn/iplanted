import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { getDetailTitle, type PlantRecord } from '../domain/plant';
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  formatMonthSummary,
} from '../domain/activities';
import {
  formatPollinationType,
  isPollinationPopulated,
} from '../domain/pollination';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import { spacing, tabularNums, typography } from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import Button from './ui/Button';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';

export interface PlantDetailModalProps {
  plant: PlantRecord | null;
  onClose: () => void;
  onEdit: (plantId: string) => void;
  onAdjustLocation: (plantId: string) => void;
  onDelete: (plant: PlantRecord) => void;
}

export default function PlantDetailModal(props: PlantDetailModalProps) {
  const { plant, onClose, onEdit, onAdjustLocation, onDelete } = props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();

  const savedActivities =
    plant === null
      ? []
      : ACTIVITY_TYPES.filter((type) => plant.activities[type].length > 0);

  const showPollination =
    plant !== null &&
    isPollinationPopulated(plant.pollination_type, plant.pollination_type_other);
  const showGroup = Boolean(plant?.pollination_group?.trim());
  const showRootstock = Boolean(plant?.rootstock?.trim());
  const showNotes = Boolean(plant?.notes?.trim());
  const showOtherDetails =
    showPollination || showGroup || showRootstock || showNotes;

  function renderField(label: string, value: string) {
    return (
      <View
        key={label}
        style={styles.field}
        accessible
        accessibilityLabel={`${label}: ${value}`}
      >
        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
          {label}
        </Text>
        <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>
          {value}
        </Text>
      </View>
    );
  }

  function renderActions() {
    if (plant === null) {
      return null;
    }
    return (
      <View
        style={
          isAccessibilityText ? styles.actionsInline : styles.actionsPinned
        }
      >
        <Button
          label="Edit"
          variant="primary"
          onPress={() => onEdit(plant.id)}
        />
        <Button
          label="Adjust Location"
          variant="secondary"
          onPress={() => onAdjustLocation(plant.id)}
        />
        <Button
          label="Delete"
          variant="destructive"
          onPress={() => onDelete(plant)}
        />
        <Button label="Back to map" variant="neutral" onPress={onClose} />
      </View>
    );
  }

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[16]}>
      {plant !== null ? (
        <>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { color: colors.textHeading }]}
          >
            {getDetailTitle(plant)}
          </Text>

          <ScrollView
            style={styles.scroller}
            contentContainerStyle={[
              styles.scroll,
              !isAccessibilityText && {
                paddingBottom: insets.bottom + spacing[14],
              },
            ]}
          >
            <View style={styles.section}>
              <SectionHeader
                title="Planted on"
                size="small"
                style={styles.sectionTitle}
              />
              <Text
                style={[
                  styles.plantedDate,
                  { color: colors.textPrimary },
                  tabularNums,
                ]}
              >
                {plant.planted_date ?? 'Unknown'}
              </Text>
            </View>

            {savedActivities.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Seasonal activities"
                  size="small"
                  style={styles.sectionTitle}
                />
                {savedActivities.map((type) => {
                  const months = formatMonthSummary(plant.activities[type]);
                  return (
                    <View
                      key={type}
                      style={styles.activityRow}
                      accessible
                      accessibilityLabel={`${ACTIVITY_LABELS[type]}: ${months}`}
                    >
                      <SymbolView
                        name={ACTIVITY_SYMBOLS[type]}
                        size={18}
                        tintColor={colors.primary}
                        style={styles.activityIcon}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                      />
                      <View style={styles.activityColumn}>
                        <Text
                          style={[
                            styles.activityLabel,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {ACTIVITY_LABELS[type]}
                        </Text>
                        <Text
                          style={[
                            styles.activityMonths,
                            { color: colors.primary },
                          ]}
                        >
                          {months}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {showOtherDetails ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Other details"
                  size="small"
                  style={styles.sectionTitle}
                />
                {showPollination
                  ? renderField(
                      'Pollination type',
                      formatPollinationType(
                        plant.pollination_type,
                        plant.pollination_type_other,
                      ),
                    )
                  : null}
                {showGroup
                  ? renderField(
                      'Pollination group',
                      plant.pollination_group ?? '',
                    )
                  : null}
                {showRootstock
                  ? renderField('Rootstock', plant.rootstock ?? '')
                  : null}
                {showNotes ? renderField('Notes', plant.notes ?? '') : null}
              </View>
            ) : null}

            {/* At accessibility text sizes the buttons scroll with the details
                so they cannot use up the whole screen. */}
            {isAccessibilityText ? renderActions() : null}
          </ScrollView>

          {!isAccessibilityText ? (
            <View
              style={[styles.actions, { paddingBottom: insets.bottom + spacing[14] }]}
            >
              {renderActions()}
            </View>
          ) : null}
        </>
      ) : null}
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...typography.displayLarge,
    paddingHorizontal: spacing[22],
    marginBottom: spacing[10],
  },
  scroller: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing[22],
    paddingBottom: spacing[16],
  },
  section: {
    marginTop: spacing[18],
  },
  sectionTitle: {
    marginBottom: spacing[8],
  },
  field: {
    marginBottom: spacing[12],
  },
  fieldLabel: {
    ...typography.bodySmallStrong,
    marginBottom: spacing[4],
  },
  fieldValue: {
    ...typography.bodyLarge,
    lineHeight: 23,
  },
  plantedDate: {
    ...typography.bodyLarge,
    marginBottom: spacing[4],
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 36,
    paddingVertical: spacing[6],
  },
  activityIcon: {
    width: spacing[28],
    marginTop: 1,
  },
  activityColumn: {
    flex: 1,
  },
  activityLabel: {
    ...typography.body,
  },
  activityMonths: {
    marginTop: spacing[2],
    ...typography.bodySmall,
    fontWeight: '600',
  },
  actions: {
    gap: spacing[9],
    paddingTop: spacing[8],
    paddingHorizontal: spacing[22],
  },
  actionsPinned: {
    gap: spacing[9],
  },
  actionsInline: {
    gap: spacing[9],
    marginTop: spacing[24],
  },
});
