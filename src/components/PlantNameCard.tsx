import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { getDetailTitle, type PlantRecord } from '../domain/plant';
import { formatDisplayDate } from '../utils/dates';
import {
  useTheme,
  useThemedStyles,
  type Theme,
} from '../theme/ThemeProvider';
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

export interface PlantNameCardProps {
  plant: PlantRecord;
  /** Opens the full Detail screen. */
  onPress: () => void;
  /** Closes the card and keeps the map untouched. */
  onDismiss: () => void;
}

/**
 * The floating name card for the selected pin. It sits just above the idle
 * dock, so a tap on a pin shows the plant name without leaving the map.
 */
export default function PlantNameCard(props: PlantNameCardProps) {
  const { plant, onPress, onDismiss } = props;
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { isAccessibilityText } = useTextScale();

  const title = getDetailTitle(plant);
  const category = plant.category?.trim() ?? '';
  const showCategory =
    category.length > 0 && category.toLowerCase() !== title.toLowerCase();
  const plantedDate =
    plant.planted_date !== null
      ? `Planted ${formatDisplayDate(plant.planted_date)}`
      : null;
  const detailLine = [showCategory ? category : null, plantedDate]
    .filter((part): part is string => part !== null)
    .join(' · ');

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderHairline,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${title}`}
        accessibilityHint="Opens the plant details"
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <Image
          source={getCategoryPinImage(plant.category)}
          style={styles.pin}
          fadeDuration={0}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View style={styles.textColumn}>
          <Text
            numberOfLines={isAccessibilityText ? undefined : 1}
            style={[styles.title, { color: colors.textHeading }]}
          >
            {title}
          </Text>
          {detailLine.length > 0 ? (
            <Text
              numberOfLines={isAccessibilityText ? undefined : 1}
              style={[styles.detail, { color: colors.textSecondary }, tabularNums]}
            >
              {detailLine}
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

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close plant card"
        onPress={onDismiss}
        style={({ pressed }) => [styles.dismiss, pressed && styles.pressed]}
      >
        <SymbolView
          name="xmark"
          size={15}
          weight="semibold"
          tintColor={colors.textMuted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Pressable>
    </View>
  );
}

function createStyles(theme: Theme) {
  const { colors, overlay } = theme;
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      shadowColor: overlay.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    main: {
      flex: 1,
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[12],
      paddingLeft: spacing[16],
      paddingRight: spacing[8],
      paddingVertical: spacing[12],
    },
    pin: {
      width: 30,
      height: 36,
    },
    textColumn: {
      flex: 1,
      gap: spacing[4],
    },
    title: {
      ...typography.bodyStrong,
    },
    detail: {
      ...typography.footnote,
      color: colors.textSecondary,
    },
    dismiss: {
      width: MIN_TOUCH_TARGET,
      minHeight: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: PRESSED_OPACITY,
    },
  });
}
