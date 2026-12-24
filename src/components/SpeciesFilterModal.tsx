import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '../hooks/useReduceMotion';

export interface SpeciesFilterModalProps {
  options: string[];
  activeSpecies: string | null;
  visibleCount: number;
  totalCount: number;
  onSelect: (species: string | null) => void;
  onClose: () => void;
}

export default function SpeciesFilterModal(props: SpeciesFilterModalProps) {
  const {
    options,
    activeSpecies,
    visibleCount,
    totalCount,
    onSelect,
    onClose,
  } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  return (
    <Modal
      visible
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        <View style={styles.header}>
          <Text style={styles.heading}>Filter by common species</Text>
          <Text style={styles.subheading}>
            {activeSpecies !== null
              ? `${visibleCount} of ${totalCount} plants shown`
              : `${totalCount} plants`}
          </Text>
        </View>

        <ScrollView style={styles.scroller} contentContainerStyle={styles.list}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onSelect(null)}
            style={({ pressed }) => [
              styles.row,
              activeSpecies === null && styles.rowActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.rowText}>All plants</Text>
            {activeSpecies === null ? (
              <Text style={styles.tick}>Selected</Text>
            ) : null}
          </Pressable>

          {options.map((option) => {
            const active =
              activeSpecies !== null &&
              activeSpecies.toLowerCase() === option.toLowerCase();
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                onPress={() => onSelect(option)}
                style={({ pressed }) => [
                  styles.row,
                  active && styles.rowActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.rowText}>{option}</Text>
                {active ? <Text style={styles.tick}>Selected</Text> : null}
              </Pressable>
            );
          })}

          {options.length === 0 ? (
            <Text style={styles.empty}>
              No species names yet. Add a plant with a common species to use
              this filter. Plants without a common species always stay hidden
              while a species filter is on.
            </Text>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
          {activeSpecies !== null ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onSelect(null)}
              style={({ pressed }) => [
                styles.button,
                styles.clear,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.clearText}>Clear filter</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.button,
              styles.close,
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
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 10,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1b2b1c',
  },
  subheading: {
    marginTop: 4,
    fontSize: 14,
    color: '#555',
  },
  scroller: {
    flex: 1,
  },
  list: {
    paddingBottom: 16,
  },
  row: {
    minHeight: 50,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d6d6d6',
  },
  rowActive: {
    backgroundColor: '#e7f2e8',
  },
  rowText: {
    fontSize: 17,
    color: '#111',
  },
  tick: {
    position: 'absolute',
    right: 12,
    fontSize: 13,
    color: '#1b5e20',
    fontWeight: '600',
  },
  empty: {
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  footer: {
    gap: 9,
    paddingTop: 8,
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clear: {
    backgroundColor: '#e7f2e8',
    borderWidth: 1,
    borderColor: '#1b5e20',
  },
  clearText: {
    color: '#1b5e20',
    fontSize: 16,
    fontWeight: '600',
  },
  close: {
    backgroundColor: '#f2f2f2',
  },
  closeText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
