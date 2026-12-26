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
  /** Offer the "Other / Unlisted" free-text row. Default true. */
  allowCustom?: boolean;
  /** Offer the "Clear ..." row when a value is set. Default true. */
  showClear?: boolean;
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
  } = props;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [customText, setCustomText] = useState('');

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) {
      return options;
    }
    return options.filter((option) => option.toLowerCase().includes(search));
  }, [options, query]);

  function startCustom() {
    setCustomText(value !== null && !options.includes(value) ? value : '');
    setCustomMode(true);
  }

  if (customMode) {
    const trimmed = customText.trim();
    return (
      <View style={styles.panel}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCustomMode(false)}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Back</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.heading}>
            Other {title.toLowerCase()}
          </Text>
          <View style={styles.headerButton} />
        </View>

        <Text style={styles.label}>{title}</Text>
        <TextInput
          value={customText}
          onChangeText={setCustomText}
          placeholder="Type your own name"
          placeholderTextColor="#595959"
          accessibilityLabel={`Own ${title.toLowerCase()} name`}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          clearButtonMode="while-editing"
          style={styles.input}
        />
        <Text style={styles.hint}>
          This name is saved exactly as you type it. It will appear in the
          species filter later.
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={trimmed.length === 0}
          accessibilityState={{ disabled: trimmed.length === 0 }}
          onPress={() => onSelect(trimmed)}
          style={({ pressed }) => [
            styles.useButton,
            (pressed || trimmed.length === 0) && styles.pressed,
          ]}
        >
          <Text style={styles.useButtonText}>Use this name</Text>
        </Pressable>
      </View>
    );
  }

  const showOtherRow = allowCustom;
  const showClearRow = showClear && value !== null;

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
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
              ? 'No matches. Choose Other / Unlisted to type your own.'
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
            <Text style={styles.otherText}>Other / Unlisted</Text>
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
