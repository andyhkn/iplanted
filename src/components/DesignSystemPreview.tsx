import { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { ACTIVITY_LABELS, ACTIVITY_TYPES } from '../domain/activities';
import {
  ThemeProvider,
  useTheme,
  type ColorScheme,
} from '../theme/ThemeProvider';
import {
  MIN_TOUCH_TARGET,
  mapPinColors,
  radii,
  spacing,
  tabularNums,
  typography,
  type ThemeColors,
} from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import { ALL_PIN_IMAGES, PIN_SIZE } from './categoryPins';
import Button from './ui/Button';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import SectionHeader from './ui/SectionHeader';
import SelectField from './ui/SelectField';

export interface DesignSystemPreviewProps {
  onClose: () => void;
}

const TYPOGRAPHY_SAMPLES: { name: keyof typeof typography; text: string }[] = [
  { name: 'caption', text: 'caption 12' },
  { name: 'footnote', text: 'footnote 13' },
  { name: 'footnoteStrong', text: 'footnoteStrong 13' },
  { name: 'subhead', text: 'subhead 15' },
  { name: 'subheadStrong', text: 'subheadStrong 15' },
  { name: 'body', text: 'body 17' },
  { name: 'bodyStrong', text: 'bodyStrong 17' },
  { name: 'headline', text: 'headline 17' },
  { name: 'title2', text: 'title2 22' },
  { name: 'largeTitle', text: 'largeTitle 32' },
];

function Swatch({ name, value }: { name: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${name}: ${value}`}
      style={styles.swatchRow}
    >
      <View
        style={[
          styles.swatch,
          { backgroundColor: value, borderColor: colors.borderHairline },
        ]}
      />
      <View style={styles.swatchText}>
        <Text style={[styles.swatchName, { color: colors.textPrimary }]}>
          {name}
        </Text>
        <Text
          style={[styles.swatchValue, { color: colors.textMuted }, tabularNums]}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

/** Everything below the preview header. Colours follow the forced scheme. */
function PreviewBody() {
  const { colors, overlay, isDark } = useTheme();
  const [selectedRow, setSelectedRow] = useState(true);
  const colorEntries = Object.entries(colors) as [keyof ThemeColors, string][];

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
    >
      <SectionHeader title="Colour tokens" style={styles.sectionTitle} />
      <Card>
        <View style={styles.swatchGrid}>
          {colorEntries.map(([name, value]) => (
            <Swatch key={name} name={name} value={value} />
          ))}
        </View>
      </Card>

      <SectionHeader title="Surface elevations" style={styles.sectionTitle} />
      <Card>
        <View style={styles.stack}>
          {(
            ['background', 'surface', 'surfaceElevated', 'surfaceTrack'] as const
          ).map((key) => (
            <View
              key={key}
              style={[
                styles.elevationRow,
                {
                  backgroundColor: colors[key],
                  borderColor: colors.borderHairline,
                },
              ]}
            >
              <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
                {key}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <SectionHeader title="Map overlay colours" style={styles.sectionTitle} />
      <View
        style={[
          styles.overlaySample,
          { backgroundColor: overlay.surface, borderColor: overlay.border },
        ]}
      >
        <View style={[styles.overlayPill, { backgroundColor: overlay.pill }]}>
          <Text style={[styles.overlayText, { color: overlay.text }]}>
            Map pill
          </Text>
          <Text style={[styles.overlayText, { color: overlay.textMuted }]}>
            muted
          </Text>
          <Text style={[styles.overlayText, { color: overlay.accent }]}>
            accent
          </Text>
        </View>
        <View style={styles.overlayButtonRow}>
          <View
            style={[styles.overlayFill, { backgroundColor: overlay.primaryFill }]}
          >
            <Text style={[styles.overlayText, { color: overlay.onPrimaryFill }]}>
              primaryFill
            </Text>
          </View>
          <View
            style={[styles.overlayFill, { backgroundColor: overlay.buttonMuted }]}
          >
            <Text style={[styles.overlayText, { color: overlay.text }]}>
              buttonMuted
            </Text>
          </View>
        </View>
      </View>

      <SectionHeader title="Map pins" style={styles.sectionTitle} />
      <Card>
        <View style={styles.pinGrid}>
          {ALL_PIN_IMAGES.map(({ key, label, image }) => (
            <View key={key} style={styles.pinItem}>
              <Image
                source={image}
                style={styles.pinImage}
                accessibilityLabel={label}
              />
              <Text style={[styles.pinLabel, { color: colors.textSecondary }]}>
                {label}
              </Text>
              <Text
                style={[styles.pinHex, { color: colors.textMuted }, tabularNums]}
              >
                {mapPinColors[key as keyof typeof mapPinColors]}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <SectionHeader title="Typography" style={styles.sectionTitle} />
      <Card>
        <View style={styles.stack}>
          {TYPOGRAPHY_SAMPLES.map(({ name, text }) => (
            <View key={name} style={styles.typeRow}>
              <Text style={[typography[name], { color: colors.textPrimary }]}>
                {text}
              </Text>
            </View>
          ))}
          <View style={styles.typeRow}>
            <Text
              style={[
                typography.body,
                tabularNums,
                { color: colors.textPrimary },
              ]}
            >
              0123456789 · tabularNums
            </Text>
          </View>
        </View>
      </Card>

      <SectionHeader title="Buttons" style={styles.sectionTitle} />
      <View style={styles.buttonStack}>
        <Button label="Primary" onPress={() => {}} />
        <Button label="Secondary" variant="secondary" onPress={() => {}} />
        <Button label="Neutral" variant="neutral" bordered onPress={() => {}} />
        <Button label="Destructive" variant="destructive" onPress={() => {}} />
        <Button label="Disabled" disabled onPress={() => {}} />
        <Button label="Loading" loading onPress={() => {}} />
      </View>
      <View
        style={[
          styles.overlaySample,
          { backgroundColor: overlay.surface, borderColor: overlay.border },
        ]}
      >
        <Button
          label="overlayPrimary"
          variant="overlayPrimary"
          onPress={() => {}}
        />
        <Button
          label="overlayMuted"
          variant="overlayMuted"
          onPress={() => {}}
        />
      </View>

      <SectionHeader title="Rows and fields" style={styles.sectionTitle} />
      <Card>
        <ListRow
          selected={selectedRow}
          onPress={() => setSelectedRow((value) => !value)}
          accessibilityState={{ selected: selectedRow }}
        >
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            Selected list row
          </Text>
          {selectedRow ? (
            <SymbolView
              name="checkmark"
              size={17}
              weight="semibold"
              tintColor={colors.primary}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          ) : null}
        </ListRow>
        <ListRow last style={styles.selectRowWrap}>
          <SelectField
            value="Meyer Lemon"
            placeholder="Choose a value"
            label="Select"
            onPress={() => {}}
            style={styles.selectRow}
          />
        </ListRow>
      </Card>

      <SectionHeader title="Pills" style={styles.sectionTitle} />
      <View style={styles.chipRow}>
        {['All', 'Fruit', 'Nut'].map((label, index) => {
          const selected = index === 0;
          return (
            <View
              key={label}
              style={[
                styles.categoryPill,
                {
                  backgroundColor: selected
                    ? colors.primary
                    : colors.surfaceElevated,
                  borderColor: colors.borderHairline,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selected ? colors.onPrimary : colors.textPrimary },
                ]}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={styles.chipRow}>
        {['Sep', 'Oct', 'Nov'].map((label) => (
          <View
            key={label}
            style={[styles.monthPill, { backgroundColor: colors.primaryTint }]}
          >
            <Text
              style={[styles.monthText, { color: colors.primary }, tabularNums]}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title="Activity icon wells" style={styles.sectionTitle} />
      <Card>
        <View style={styles.wellGrid}>
          {ACTIVITY_TYPES.map((type) => {
            const earth = type === 'spray' || type === 'harvest';
            return (
              <View key={type} style={styles.wellItem}>
                <View
                  style={[
                    styles.well,
                    {
                      backgroundColor: earth
                        ? colors.earthTint
                        : colors.primaryTint,
                    },
                  ]}
                >
                  <SymbolView
                    name={ACTIVITY_SYMBOLS[type]}
                    size={18}
                    tintColor={earth ? colors.earth : colors.primary}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                </View>
                <Text
                  style={[styles.wellLabel, { color: colors.textSecondary }]}
                >
                  {ACTIVITY_LABELS[type]}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Text style={[styles.footnote, { color: colors.textMuted }]}>
        {isDark
          ? 'Dark: primary #6BCB82 with dark onPrimary text.'
          : 'Light: primary #1E5631 with white onPrimary text.'}
      </Text>
    </ScrollView>
  );
}

function PreviewShell({
  scheme,
  onSchemeChange,
  onClose,
}: {
  scheme: ColorScheme;
  onSchemeChange: (value: ColorScheme) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={{ paddingTop: insets.top + spacing[8] }}>
        <ModalHeader title="Design system" leftLabel="Close" onLeft={onClose} />
        <View style={styles.switchRow}>
          <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
            Dark mode
          </Text>
          <Switch
            accessibilityLabel="Dark mode"
            value={scheme === 'dark'}
            onValueChange={(value) => onSchemeChange(value ? 'dark' : 'light')}
            trackColor={{ true: colors.primary, false: colors.surfaceTrack }}
          />
        </View>
      </View>
      <View style={styles.flex}>
        <PreviewBody />
      </View>
      <View style={{ height: insets.bottom + spacing[24] }} />
    </View>
  );
}

/**
 * Phase 3B token preview. Opened from More in development only. It is a plain
 * full-screen view, not a Modal, so no modals ever stack.
 */
export default function DesignSystemPreview({
  onClose,
}: DesignSystemPreviewProps) {
  const [scheme, setScheme] = useState<ColorScheme>('light');
  return (
    <View style={styles.absoluteFill}>
      <ThemeProvider colorSchemeOverride={scheme}>
        <PreviewShell
          scheme={scheme}
          onSchemeChange={setScheme}
          onClose={onClose}
        />
      </ThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  absoluteFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing[16],
    marginBottom: spacing[8],
  },
  content: {
    paddingHorizontal: spacing[16],
    paddingBottom: spacing[24],
  },
  sectionTitle: {
    marginTop: spacing[16],
  },
  swatchGrid: {
    padding: spacing[8],
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    minHeight: 40,
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: radii.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  swatchText: {
    flex: 1,
  },
  swatchName: {
    ...typography.subheadStrong,
  },
  swatchValue: {
    ...typography.footnote,
  },
  stack: {
    padding: spacing[8],
    gap: spacing[8],
  },
  elevationRow: {
    minHeight: 48,
    borderRadius: radii.control,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
  },
  bodyText: {
    ...typography.body,
  },
  overlaySample: {
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[12],
    gap: spacing[8],
  },
  overlayPill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    flexDirection: 'row',
    gap: spacing[12],
    flexWrap: 'wrap',
  },
  overlayButtonRow: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  overlayFill: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
  },
  overlayText: {
    ...typography.subheadStrong,
  },
  typeRow: {
    paddingVertical: spacing[4],
  },
  buttonStack: {
    gap: spacing[8],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[8],
    marginTop: spacing[8],
  },
  categoryPill: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    paddingHorizontal: spacing[16],
  },
  chipText: {
    ...typography.subheadStrong,
  },
  monthPill: {
    minHeight: 36,
    borderRadius: radii.control,
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
  },
  monthText: {
    ...typography.subheadStrong,
  },
  wellGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing[12],
    gap: spacing[12],
  },
  wellItem: {
    width: '30%',
    alignItems: 'center',
    gap: spacing[4],
  },
  well: {
    width: 30,
    height: 30,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wellLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  pinGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing[12],
    gap: spacing[12],
  },
  pinItem: {
    width: '30%',
    alignItems: 'center',
    gap: spacing[4],
  },
  pinImage: {
    width: PIN_SIZE.width,
    height: PIN_SIZE.height,
  },
  pinLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  pinHex: {
    ...typography.caption,
    fontWeight: '400',
  },
  selectRow: {
    flex: 1,
  },
  selectRowWrap: {
    paddingVertical: 0,
  },
  footnote: {
    ...typography.footnote,
    marginTop: spacing[16],
  },
});
