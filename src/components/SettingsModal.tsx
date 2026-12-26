import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { spacing, typography } from '../theme/tokens';
import Button from './ui/Button';
import ListRow from './ui/ListRow';
import ModalScreen from './ui/ModalScreen';

export interface SettingsModalProps {
  plantCount: number;
  isExporting: boolean;
  isImporting: boolean;
  onExport: () => void;
  onImport: () => void;
  onClose: () => void;
}

export default function SettingsModal(props: SettingsModalProps) {
  const {
    plantCount,
    isExporting,
    isImporting,
    onExport,
    onImport,
    onClose,
  } = props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const busy = isExporting || isImporting;

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[16]}>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: colors.textHeading }]}
        >
          More
        </Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          {plantCount === 1 ? '1 plant saved' : `${plantCount} plants saved`}{' '}
          on this device
        </Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <View
          style={[
            styles.section,
            { borderColor: colors.borderDivider },
          ]}
        >
          <ListRow
            last
            disabled={busy}
            accessibilityLabel="Export plant data as CSV"
            onPress={onExport}
            style={[styles.row, { borderTopWidth: 0 }]}
          >
            <SymbolView
              name="square.and.arrow.up"
              size={22}
              tintColor={colors.primary}
              style={styles.rowIcon}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                Export plant data (CSV)
              </Text>
              <Text style={[styles.rowHint, { color: colors.textMuted }]}>
                Save a copy of every plant and its seasonal activities…
              </Text>
            </View>
            {isExporting ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                name="chevron.right"
                size={16}
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            )}
          </ListRow>

          <ListRow
            disabled={busy}
            accessibilityLabel="Import plant data from a CSV file"
            onPress={onImport}
            style={[styles.row, { borderTopColor: colors.borderDivider }]}
          >
            <SymbolView
              name="square.and.arrow.down"
              size={22}
              tintColor={colors.primary}
              style={styles.rowIcon}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                Import plant data (CSV)
              </Text>
              <Text style={[styles.rowHint, { color: colors.textMuted }]}>
                Replaces every plant on this device with the plants in the file.
              </Text>
            </View>
            {isImporting ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <SymbolView
                name="chevron.right"
                size={16}
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            )}
          </ListRow>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[14] }]}>
        <Button label="Back to map" variant="neutral" size="lg" onPress={onClose} />
      </View>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing[18],
    paddingHorizontal: spacing[20],
  },
  heading: {
    ...typography.display,
  },
  subheading: {
    marginTop: spacing[4],
    ...typography.bodySmall,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[20],
  },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 60,
    gap: spacing[12],
    paddingVertical: spacing[12],
    paddingHorizontal: 0,
    borderBottomWidth: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: spacing[28],
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    ...typography.bodyLarge,
  },
  rowHint: {
    marginTop: spacing[3],
    ...typography.footnoteMuted,
  },
  footer: {
    paddingTop: spacing[8],
    paddingHorizontal: spacing[20],
  },
});
