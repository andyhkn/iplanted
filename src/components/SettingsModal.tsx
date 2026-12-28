import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as Haptics from 'expo-haptics';

import type { AppearancePreference } from '../features/appearancePreference';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  PRESSED_OPACITY,
  getInnerRadius,
  radii,
  spacing,
  tabularNums,
  typography,
} from '../theme/tokens';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';
import AboutView from './AboutView';
import FaqsView from './FaqsView';
import QuickGuideView from './QuickGuideView';

export interface SettingsModalProps {
  plantCount: number;
  isExporting: boolean;
  isImporting: boolean;
  onExport: () => void;
  onImport: () => void;
  onClose: () => void;
  /** Development only: open the design token preview. */
  onOpenDesignPreview?: () => void;
}

const APPEARANCE_OPTIONS: { key: AppearancePreference; label: string }[] = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

type Subview = 'menu' | 'quickGuide' | 'about' | 'faqs';

const INFO_ROWS: {
  subview: Exclude<Subview, 'menu'>;
  label: string;
  icon: SymbolViewProps['name'];
}[] = [
  { subview: 'quickGuide', label: 'Quick guide', icon: 'book' },
  { subview: 'about', label: 'About iPlanted', icon: 'info.circle' },
  { subview: 'faqs', label: 'FAQs', icon: 'questionmark.circle' },
];

/** A light tap on iOS only. Haptics must never break a press. */
function tapHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // No taptic engine, no problem.
  }
}

function IconWell({ name }: { name: SymbolViewProps['name'] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.iconWell, { backgroundColor: colors.primaryTint }]}>
      <SymbolView
        name={name}
        size={18}
        tintColor={colors.primary}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </View>
  );
}

export default function SettingsModal(props: SettingsModalProps) {
  const {
    plantCount,
    isExporting,
    isImporting,
    onExport,
    onImport,
    onClose,
    onOpenDesignPreview,
  } = props;
  const insets = useSafeAreaInsets();
  const { colors, overlay, preference, setPreference } = useTheme();
  const { isAccessibilityText } = useTextScale();
  // A help page opens inside this modal, never as a second modal.
  const [subview, setSubview] = useState<Subview>('menu');
  const busy = isExporting || isImporting;
  const backToMenu = () => setSubview('menu');

  if (subview !== 'menu') {
    return (
      <ModalScreen onRequestClose={backToMenu} topSpacing={spacing[8]}>
        {subview === 'quickGuide' ? (
          <QuickGuideView mode="review" onDone={backToMenu} />
        ) : subview === 'about' ? (
          <AboutView onBack={backToMenu} />
        ) : (
          <FaqsView onBack={backToMenu} />
        )}
      </ModalScreen>
    );
  }

  function chooseAppearance(next: AppearancePreference) {
    tapHaptic();
    setPreference(next);
  }

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[8]}>
      <ModalHeader title="More" leftLabel="Close" onLeft={onClose} />

      <Text
        style={[
          styles.subheading,
          { color: colors.textMuted },
          tabularNums,
        ]}
      >
        {plantCount === 1 ? '1 plant saved' : `${plantCount} plants saved`} on
        this device
      </Text>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.bodyContent,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        <SectionHeader title="Backup & restore" style={styles.sectionTitle} />
        <Card>
          <ListRow
            disabled={busy}
            accessibilityLabel="Export plant data as CSV"
            onPress={onExport}
          >
            <IconWell name="square.and.arrow.up" />
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                Export plant data (CSV)
              </Text>
              <Text style={[styles.rowHint, { color: colors.textMuted }]}>
                Share a spreadsheet backup of all plants and schedules.
              </Text>
            </View>
            {isExporting ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                name="chevron.right"
                size={14}
                weight="semibold"
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            )}
          </ListRow>

          <ListRow
            last
            disabled={busy}
            accessibilityLabel="Import plant data from a CSV file"
            onPress={onImport}
          >
            <IconWell name="square.and.arrow.down" />
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                Import plant data (CSV)
              </Text>
              <Text style={[styles.rowHint, { color: colors.textMuted }]}>
                Replace all plants on this device with a CSV backup.
              </Text>
            </View>
            {isImporting ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                name="chevron.right"
                size={14}
                weight="semibold"
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            )}
          </ListRow>
        </Card>
        <Text style={[styles.footnote, { color: colors.textMuted }]}>
          Your plant records live on this device only. Deleting the app erases
          them. Export a CSV to create a backup so you can restore it later.
        </Text>

        <SectionHeader title="Appearance" style={styles.sectionTitle} />
        <Card>
          <View style={styles.cardPad}>
            <View
              style={[
                styles.track,
                { backgroundColor: colors.surfaceTrack },
                isAccessibilityText && styles.trackStacked,
              ]}
            >
              {APPEARANCE_OPTIONS.map((option) => {
                const active = preference === option.key;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => chooseAppearance(option.key)}
                    style={({ pressed }) => [
                      styles.segment,
                      active && [
                        styles.segmentActive,
                        {
                          backgroundColor: colors.segActive,
                          shadowColor: overlay.shadow,
                        },
                      ],
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      numberOfLines={isAccessibilityText ? undefined : 1}
                      style={[
                        styles.segmentText,
                        {
                          color: active
                            ? colors.textHeading
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>

        <SectionHeader title="Info" style={styles.sectionTitle} />
        <Card>
          {INFO_ROWS.map((row, index) => (
            <ListRow
              key={row.subview}
              last={index === INFO_ROWS.length - 1}
              accessibilityLabel={`Open ${row.label}`}
              onPress={() => setSubview(row.subview)}
            >
              <IconWell name={row.icon} />
              <View style={styles.rowText}>
                <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                  {row.label}
                </Text>
              </View>
              <SymbolView
                name="chevron.right"
                size={14}
                weight="semibold"
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </ListRow>
          ))}
        </Card>

        {__DEV__ && onOpenDesignPreview !== undefined ? (
          <>
            <SectionHeader title="Developer" style={styles.sectionTitle} />
            <Card>
              <ListRow
                last
                onPress={onOpenDesignPreview}
                accessibilityLabel="Open the design system preview"
              >
                <IconWell name="paintpalette" />
                <View style={styles.rowText}>
                  <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                    Design system preview
                  </Text>
                </View>
                <SymbolView
                  name="chevron.right"
                  size={14}
                  weight="semibold"
                  tintColor={colors.textMuted}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </ListRow>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  subheading: {
    ...typography.subhead,
    paddingHorizontal: spacing[16],
    marginTop: spacing[4],
    marginBottom: spacing[16],
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: spacing[16],
  },
  sectionTitle: {
    marginTop: spacing[16],
  },
  iconWell: {
    width: 32,
    height: 32,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  rowText: {
    flex: 1,
    paddingRight: spacing[8],
  },
  rowLabel: {
    ...typography.body,
  },
  rowHint: {
    marginTop: spacing[4],
    ...typography.footnote,
  },
  cardPad: {
    padding: spacing[12],
  },
  track: {
    flexDirection: 'row',
    borderRadius: radii.control,
    padding: spacing[4],
    gap: spacing[4],
  },
  trackStacked: {
    flexDirection: 'column',
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: getInnerRadius(radii.control, spacing[4]),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
  },
  segmentActive: {
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    ...typography.subheadStrong,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  footnote: {
    ...typography.footnote,
    marginTop: spacing[8],
    marginLeft: spacing[4],
  },
});
