import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { useReduceMotion } from '../hooks/useReduceMotion';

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
  const reduceMotion = useReduceMotion();
  const busy = isExporting || isImporting;

  return (
    <Modal
      visible
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.heading}>
            Settings
          </Text>
          <Text style={styles.subheading}>
            {plantCount === 1 ? '1 plant saved' : `${plantCount} plants saved`}{' '}
            on this iPhone
          </Text>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
        >
          <View style={styles.section}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Export plant data as CSV"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={onExport}
              style={({ pressed }) => [
                styles.row,
                (pressed || busy) && styles.pressed,
              ]}
            >
              <SymbolView
                name="square.and.arrow.up"
                size={22}
                tintColor="#1b5e20"
                style={styles.rowIcon}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>Export plant data (CSV)</Text>
                <Text style={styles.rowHint}>
                  Share a copy of every plant and its seasonal activities.
                </Text>
              </View>
              {isExporting ? (
                <ActivityIndicator color="#1b5e20" />
              ) : (
                <SymbolView
                  name="chevron.right"
                  size={16}
                  tintColor="#595959"
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Import plant data from a CSV file"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={onImport}
              style={({ pressed }) => [
                styles.row,
                styles.rowTop,
                (pressed || busy) && styles.pressed,
              ]}
            >
              <SymbolView
                name="square.and.arrow.down"
                size={22}
                tintColor="#1b5e20"
                style={styles.rowIcon}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>Import plant data (CSV)</Text>
                <Text style={styles.rowHint}>
                  Replaces every plant on this iPhone with the plants in the
                  file.
                </Text>
              </View>
              {isImporting ? (
                <ActivityIndicator color="#1b5e20" />
              ) : (
                <SymbolView
                  name="chevron.right"
                  size={16}
                  tintColor="#595959"
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              )}
            </Pressable>
          </View>

          <Text style={styles.warning}>
            Import replaces your plant records. Export a copy first if you are
            not sure.
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    marginBottom: 18,
    paddingHorizontal: 20,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1b2b1c',
  },
  subheading: {
    marginTop: 4,
    fontSize: 15,
    color: '#555',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#d6d6d6',
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowTop: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#d6d6d6',
  },
  rowIcon: {
    width: 26,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 17,
    color: '#111',
  },
  rowHint: {
    marginTop: 3,
    fontSize: 13,
    color: '#595959',
    lineHeight: 18,
  },
  warning: {
    marginTop: 10,
    fontSize: 13,
    color: '#8a5300',
    lineHeight: 18,
  },
  footer: {
    paddingTop: 8,
    paddingHorizontal: 20,
  },
  closeButton: {
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f2f2f2',
  },
  closeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  pressed: {
    opacity: 0.6,
  },
});
