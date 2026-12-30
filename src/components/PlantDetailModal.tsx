import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { getDetailTitle, type PlantRecord } from '../domain/plant';
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  MONTH_SHORT_LABELS,
  formatMonthSummary,
} from '../domain/activities';
import {
  formatPollinationType,
  isPollinationPopulated,
} from '../domain/pollination';
import { formatDisplayDate } from '../utils/dates';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing, tabularNums, typography } from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';

export interface PlantDetailModalProps {
  plant: PlantRecord | null;
  /** Label on the back action: "Map" or "List". */
  backLabel?: string;
  onClose: () => void;
  onEdit: (plantId: string) => void;
  onAdjustLocation: (plantId: string) => void;
  onDelete: (plant: PlantRecord) => void;
}

/** Harvest and spray read as earthy work, the rest as green growth. */
function isEarthActivity(type: string): boolean {
  return type === 'spray' || type === 'harvest';
}

/**
 * Plant detail: a native top bar, a hero header, and three inset-grouped
 * cards. Every action sits inside the ScrollView, so large Dynamic Type
 * never squeezes the content.
 */
export default function PlantDetailModal(props: PlantDetailModalProps) {
  const { plant, backLabel = 'Map', onClose, onEdit, onAdjustLocation, onDelete } =
    props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  if (plant === null) {
    return (
      <ModalScreen onRequestClose={onClose} topSpacing={spacing[8]}>
        <ModalHeader title="" onBack={onClose} backLabel={backLabel} />
      </ModalScreen>
    );
  }

  const title = getDetailTitle(plant);
  const category = plant.category?.trim() ?? '';
  const showCategory =
    category.length > 0 && category.toLowerCase() !== title.toLowerCase();
  const plantedDateLabel =
    plant.planted_date !== null
      ? `Planted ${formatDisplayDate(plant.planted_date)}`
      : 'Planted date unknown';

  const savedActivities = ACTIVITY_TYPES.filter(
    (type) => plant.activities[type].length > 0,
  );

  const showPollination = isPollinationPopulated(
    plant.pollination_type,
    plant.pollination_type_other,
  );
  const showGroup = Boolean(plant.pollination_group?.trim());
  const showRootstock = Boolean(plant.rootstock?.trim());
  const showNotes = Boolean(plant.notes?.trim());
  const otherDetailCount = [
    showPollination,
    showGroup,
    showRootstock,
    showNotes,
  ].filter(Boolean).length;

  let detailIndex = 0;

  function renderField(label: string, value: string) {
    detailIndex += 1;
    const isLast = detailIndex === otherDetailCount;
    return (
      <View
        key={label}
        accessible
        accessibilityLabel={`${label}: ${value}`}
        style={[
          styles.detailRow,
          !isLast && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.borderHairline,
          },
        ]}
      >
        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>
          {label}
        </Text>
        <Text style={[styles.detailValue, { color: colors.textPrimary }]}>
          {value}
        </Text>
      </View>
    );
  }

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[8]}>
      <ModalHeader
        title=""
        onBack={onClose}
        backLabel={backLabel}
        rightLabel="Edit"
        onRight={() => onEdit(plant.id)}
      />

      <ScrollView
        style={styles.scroller}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + spacing[32] },
        ]}
      >
        <View style={styles.hero}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.textHeading }]}
          >
            {title}
          </Text>
          {showCategory ? (
            <SectionHeader title={category} style={styles.categoryLabel} />
          ) : null}
          <View
            style={[
              styles.metaPill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderHairline,
              },
            ]}
          >
            <SymbolView
              name="calendar"
              size={13}
              tintColor={colors.textMuted}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <Text
              style={[
                styles.metaPillText,
                { color: colors.textSecondary },
                tabularNums,
              ]}
            >
              {plantedDateLabel}
            </Text>
          </View>
        </View>

        {savedActivities.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Seasonal activities" />
            <Card>
              {savedActivities.map((type, index) => (
                <View
                  key={type}
                  accessible
                  accessibilityLabel={`${ACTIVITY_LABELS[type]}: ${formatMonthSummary(
                    plant.activities[type],
                  )}`}
                  style={[
                    styles.activityRow,
                    index < savedActivities.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.borderHairline,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconWell,
                      {
                        backgroundColor: isEarthActivity(type)
                          ? colors.earthTint
                          : colors.primaryTint,
                      },
                    ]}
                  >
                    <SymbolView
                      name={ACTIVITY_SYMBOLS[type]}
                      size={16}
                      tintColor={
                        isEarthActivity(type) ? colors.earth : colors.primary
                      }
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                    />
                  </View>
                  <View style={styles.activityColumn}>
                    <Text
                      style={[
                        styles.activityLabel,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {ACTIVITY_LABELS[type]}
                    </Text>
                    <View style={styles.monthRow}>
                      {plant.activities[type].map((month) => (
                        <View
                          key={month}
                          style={[
                            styles.monthPill,
                            { backgroundColor: colors.primaryTint },
                          ]}
                        >
                          <Text
                            style={[
                              styles.monthPillText,
                              { color: colors.primary },
                              tabularNums,
                            ]}
                          >
                            {MONTH_SHORT_LABELS[month - 1]}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        ) : null}

        {otherDetailCount > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Other details" />
            <Card>
              {showPollination
                ? renderField(
                    'Pollination',
                    formatPollinationType(
                      plant.pollination_type,
                      plant.pollination_type_other,
                    ),
                  )
                : null}
              {showGroup
                ? renderField('Pollination group', plant.pollination_group ?? '')
                : null}
              {showRootstock
                ? renderField('Rootstock', plant.rootstock ?? '')
                : null}
              {showNotes ? renderField('Notes', plant.notes ?? '') : null}
            </Card>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Actions" />
          <Card>
            <ListRow
              accessibilityLabel="Adjust location"
              onPress={() => onAdjustLocation(plant.id)}
            >
              <Text style={[styles.actionLabel, { color: colors.primary }]}>
                Adjust location
              </Text>
              <SymbolView
                name="chevron.right"
                size={14}
                weight="semibold"
                tintColor={colors.primary}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </ListRow>
            <ListRow
              last
              accessibilityLabel="Delete plant"
              onPress={() => onDelete(plant)}
            >
              <Text
                style={[styles.actionLabel, { color: colors.destructive }]}
              >
                Delete plant
              </Text>
            </ListRow>
          </Card>
        </View>
      </ScrollView>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  scroller: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing[16],
  },
  hero: {
    paddingTop: spacing[8],
    paddingBottom: spacing[16],
    gap: spacing[8],
  },
  title: {
    ...typography.largeTitle,
  },
  categoryLabel: {
    marginBottom: 0,
  },
  metaPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing[4],
  },
  metaPillText: {
    ...typography.footnote,
    fontWeight: '600',
  },
  section: {
    marginTop: spacing[8],
    marginBottom: spacing[16],
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[12],
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
  },
  iconWell: {
    width: 30,
    height: 30,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityColumn: {
    flex: 1,
    gap: spacing[4],
  },
  activityLabel: {
    ...typography.body,
  },
  monthRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[4],
  },
  monthPill: {
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[4],
    borderRadius: radii.pill,
  },
  monthPillText: {
    ...typography.footnoteStrong,
  },
  detailRow: {
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
    gap: spacing[4],
  },
  detailLabel: {
    ...typography.footnoteStrong,
  },
  detailValue: {
    ...typography.body,
  },
  actionLabel: {
    ...typography.bodyStrong,
    flex: 1,
  },
});
