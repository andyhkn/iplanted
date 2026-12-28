import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { getDetailTitle, type PlantRecord } from '../domain/plant';
import { useTheme, useThemedStyles, type Theme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  radii,
  spacing,
  typography,
} from '../theme/tokens';
import { getCategoryPinImage } from './categoryPins';

export interface PlantNameCardProps {
  plant: PlantRecord;
  /** Opens the full Detail screen. */
  onPress: () => void;
}

/**
 * The floating name card for the selected pin. It sits just above the idle
 * dock, so a tap on a pin shows the plant name without leaving the map.
 * A tap on the map itself closes the card.
 */
export default function PlantNameCard(props: PlantNameCardProps) {
  const { plant, onPress } = props;
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { isAccessibilityText } = useTextScale();

  const title = getDetailTitle(plant);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open details for ${title}`}
      accessibilityHint="Opens the plant details"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          // The card floats over the map just above the dock, so it wears the
          // same toned surface as that chrome.
          backgroundColor: colors.idleDockBg,
          borderColor: colors.idleDockBorder,
        },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[styles.pinWell, { backgroundColor: colors.surfaceElevated }]}
      >
        <Image
          source={getCategoryPinImage(plant.category)}
          style={styles.pin}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>

      <Text
        numberOfLines={isAccessibilityText ? undefined : 1}
        style={[styles.title, { color: colors.textHeading }]}
      >
        {title}
      </Text>

      {/* The same plain text-plus-chevron cue as a ListRow or SelectField. */}
      <View style={styles.detailsCue}>
        <Text style={[styles.detailsLabel, { color: colors.textSecondary }]}>
          Details
        </Text>
        <SymbolView
          name="chevron.right"
          size={14}
          weight="semibold"
          tintColor={colors.textMuted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>
    </Pressable>
  );
}

function createStyles(theme: Theme) {
  const { colors, overlay } = theme;
  return StyleSheet.create({
    card: {
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[12],
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      paddingLeft: spacing[12],
      paddingRight: spacing[8],
      paddingVertical: spacing[8],
      shadowColor: overlay.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    pinWell: {
      width: 36,
      height: 36,
      borderRadius: radii.control,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    pin: {
      width: 24,
      height: 29,
    },
    title: {
      flex: 1,
      ...typography.bodyStrong,
    },
    detailsCue: {
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[4],
      flexShrink: 0,
      paddingLeft: spacing[4],
    },
    detailsLabel: {
      ...typography.subhead,
    },
    pressed: {
      opacity: PRESSED_OPACITY,
    },
  });
}
