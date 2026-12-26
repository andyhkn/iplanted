import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing, tabularNums, typography } from '../theme/tokens';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';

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
  const { colors } = useTheme();
  const busy = isExporting || isImporting;

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[8]}>
      <ModalHeader
        title="More"
        leftLabel="Close"
        onLeft={onClose}
        rightLabel="Done"
        onRight={onClose}
      />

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

        <SectionHeader title="On-device storage" style={styles.sectionTitle} />
        <Card>
          <View style={styles.infoBody}>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Your plant records live on this phone only. Deleting the app erases
              them. Export a CSV now and then to keep a safe backup.
            </Text>
          </View>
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
  infoBody: {
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[16],
  },
  infoText: {
    ...typography.footnote,
  },
});
