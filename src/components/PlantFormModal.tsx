import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PlantCandidate } from '../domain/plant';

export interface PlantFormModalProps {
  candidate: PlantCandidate | null;
  onBack: () => void;
  onSave: (variety: string) => Promise<void>;
}

export default function PlantFormModal(props: PlantFormModalProps) {
  const { candidate, onBack, onSave } = props;
  const insets = useSafeAreaInsets();
  const [variety, setVariety] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const name = variety.trim();
    if (!name) {
      setError('Enter a variety or a name for this plant.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(name);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save this plant. Try again.',
      );
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={candidate !== null}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onBack}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
          <Text style={styles.heading}>Add plant</Text>

          {candidate !== null ? (
            <>
              <Text style={styles.field}>
                Position: {candidate.latitude.toFixed(6)},{' '}
                {candidate.longitude.toFixed(6)}
              </Text>
              <Text style={styles.field}>
                Source:{' '}
                {candidate.location_source === 'gps'
                  ? `GPS, about ${Math.round(candidate.accuracy_m ?? 0)} m`
                  : 'Manual'}
              </Text>
            </>
          ) : null}

          <Text style={styles.label}>Variety or name</Text>
          <TextInput
            value={variety}
            onChangeText={(text) => {
              setVariety(text);
              setError(null);
            }}
            placeholder="For example: Braeburn"
            autoCapitalize="words"
            autoCorrect={false}
            style={styles.input}
            editable={!saving}
          />
          <Text style={styles.note}>
            Category, common species, date and notes arrive in Phase 3.
          </Text>

          {error !== null ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onBack}
              disabled={saving}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>Back</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void save()}
              disabled={saving || variety.trim().length === 0}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                (pressed || saving || variety.trim().length === 0) &&
                  styles.pressed,
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryText}>Save Plant</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 22,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1b5e20',
    marginBottom: 16,
  },
  field: {
    fontSize: 15,
    color: '#444',
    marginBottom: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#222',
    marginTop: 18,
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#9a9a9a',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 17,
    color: '#111',
  },
  note: {
    fontSize: 13,
    color: '#666',
    marginTop: 10,
  },
  error: {
    fontSize: 14,
    color: '#a11414',
    marginTop: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 'auto',
    paddingBottom: 24,
  },
  button: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: '#1b5e20',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondary: {
    backgroundColor: '#f2f2f2',
    borderWidth: 1,
    borderColor: '#9a9a9a',
  },
  secondaryText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
