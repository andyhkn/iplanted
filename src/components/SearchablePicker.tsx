import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SearchablePickerProps {
  title: string;
  value: string | null;
  options: readonly string[];
  onSelect: (value: string | null) => void;
  onClose: () => void;
  /** Show the search box. Default true. */
  showSearch?: boolean;
  /** Offer the free-text "Other" row. Default true. */
  allowCustom?: boolean;
  /** Offer the "Clear ..." row when a value is set. Default true. */
  showClear?: boolean;
  /** Open the free-text view straight away. Default false. */
  startInCustom?: boolean;
  /** Text to pre-fill in the free-text view. */
  customValue?: string;
  /** Row label that opens the free-text view. Default "Other". */
  customRowLabel?: string;
  /** Placeholder inside the free-text view. */
  customPlaceholder?: string;
  /** Hint under the free-text input. */
  customHint?: string;
  /** Confirmation button inside the free-text view. */
  customConfirmLabel?: string;
  /** Allow the free-text view to save an empty value. Default false. */
  allowEmptyCustom?: boolean;
}

export default function SearchablePicker(props: SearchablePickerProps) {
  const {
    title,
    value,
    options,
    onSelect,
    onClose,
    showSearch = true,
    allowCustom = true,
    showClear = true,
    startInCustom = false,
    customValue = '',
    customRowLabel = 'Other',
    customPlaceholder = 'Type your own name',
    customHint = 'This name is saved as you type it and will appear in Explore.',
    customConfirmLabel = 'Use this name',
    allowEmptyCustom = false,
  } = props;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(startInCustom);
  const [customText, setCustomText] = useState(customValue);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) {
      return options;
    }
    return options.filter((option) => option.toLowerCase().includes(search));
  }, [options, query]);

  function startCustom() {
    setCustomText(
      customValue !== '' || startInCustom
        ? customValue
        : value !== null && !options.includes(value)
          ? value
          : '',
    );
    setCustomMode(true);
  }

  function closeCustom() {
    if (startInCustom) {
      onClose();
      return;
    }
    setCustomMode(false);
  }

  if (customMode) {
    const trimmed = customText.trim();
    const canUse = allowEmptyCustom || trimmed.length > 0;
    return (
      <View style={styles.panel}>
        <View style={[styles.header, styles.gutter]}>
          <Pressable
            accessibilityRole="button"
            onPress={closeCustom}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Back</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.heading}>
            Other {title.toLowerCase()}
          </Text>
          <View style={styles.headerButton} />
        </View>

        <View style={styles.gutter}>
          <Text style={styles.label}>{title}</Text>
          <TextInput
            value={customText}
            onChangeText={setCustomText}
            placeholder={customPlaceholder}
            placeholderTextColor="#595959"
            accessibilityLabel={`Own ${title.toLowerCase()} name`}
            autoFocus
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            clearButtonMode="while-editing"
            style={styles.input}
          />
          <Text style={styles.hint}>{customHint}</Text>

          <Pressable
            accessibilityRole="button"
            disabled={!canUse}
            accessibilityState={{ disabled: !canUse }}
            onPress={() => onSelect(trimmed.length > 0 ? trimmed : null)}
            style={({ pressed }) => [
              styles.useButton,
              (pressed || !canUse) && styles.pressed,
            ]}
          >
            <Text style={styles.useButtonText}>{customConfirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const showOtherRow = allowCustom;
  const showClearRow = showClear && value !== null;

  return (
    <View style={styles.panel}>
      <View style={[styles.header, styles.gutter]}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.headerButton}
        >
          <Text style={styles.headerButtonText}>Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>
          {title}
        </Text>
        <View style={styles.headerButton} />
      </View>

      {showSearch ? (
        <View style={styles.gutter}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${title.toLowerCase()}`}
            placeholderTextColor="#595959"
            accessibilityLabel={`Search ${title.toLowerCase()}`}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={styles.input}
          />
        </View>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 30 },
        ]}
      >
        {filtered.map((option) => {
          const selected = option === value;
          const isLast = !showOtherRow && !showClearRow;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(option)}
              style={({ pressed }) => [
                styles.row,
                isLast && styles.rowLast,
                selected && styles.rowSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.rowText}>{option}</Text>
              {selected ? <Text style={styles.tick}>Selected</Text> : null}
            </Pressable>
          );
        })}

        {filtered.length === 0 && showSearch ? (
          <Text style={styles.empty}>
            {allowCustom
              ? `No matches. Choose ${customRowLabel} to type your own.`
              : 'No matches.'}
          </Text>
        ) : null}

        {showOtherRow ? (
          <Pressable
            accessibilityRole="button"
            onPress={startCustom}
            style={({ pressed }) => [
              styles.row,
              styles.otherRow,
              !showClearRow && styles.rowNoBorder,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.otherText}>{customRowLabel}</Text>
          </Pressable>
        ) : null}

        {showClearRow ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onSelect(null)}
            style={({ pressed }) => [
              styles.row,
              styles.clearRow,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.clearText}>Clear {title.toLowerCase()}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
  gutter: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerButton: {
    minWidth: 64,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerButtonText: {
    fontSize: 16,
    color: '#1b5e20',
    fontWeight: '600',
  },
  heading: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#1b2b1c',
    textAlign: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#222',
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
  hint: {
    fontSize: 13,
    color: '#666',
    marginTop: 10,
  },
  list: {
    paddingTop: 10,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d6d6d6',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowNoBorder: {
    borderBottomWidth: 0,
  },
  rowSelected: {
    backgroundColor: '#e7f2e8',
  },
  rowText: {
    flex: 1,
    flexShrink: 1,
    fontSize: 17,
    color: '#111',
  },
  tick: {
    flexShrink: 0,
    marginLeft: 10,
    fontSize: 13,
    color: '#1b5e20',
    fontWeight: '600',
  },
  empty: {
    fontSize: 14,
    color: '#555',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  otherRow: {
    marginTop: 8,
    borderBottomWidth: 0,
  },
  otherText: {
    fontSize: 17,
    color: '#1b5e20',
    fontWeight: '600',
  },
  clearRow: {
    borderBottomWidth: 0,
  },
  clearText: {
    fontSize: 16,
    color: '#a11414',
  },
  useButton: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: '#1b5e20',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  useButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
