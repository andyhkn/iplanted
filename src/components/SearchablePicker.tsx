import { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing, typography } from '../theme/tokens';
import Button from './ui/Button';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';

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
  const { colors } = useTheme();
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
        <ModalHeader
          title={`Other ${title.toLowerCase()}`}
          onBack={closeCustom}
          style={styles.header}
        />

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.gutter,
            { paddingBottom: insets.bottom + spacing[20] },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {title}
          </Text>
          <TextInput
            value={customText}
            onChangeText={setCustomText}
            placeholder={customPlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={`Own ${title.toLowerCase()} name`}
            autoFocus
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            clearButtonMode="while-editing"
            style={[
              styles.input,
              {
                borderColor: colors.borderInput,
                color: colors.textPrimary,
              },
            ]}
          />
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            {customHint}
          </Text>

          <Button
            label={customConfirmLabel}
            size="lg"
            disabled={!canUse}
            onPress={() => onSelect(trimmed.length > 0 ? trimmed : null)}
            style={styles.useButton}
          />
        </ScrollView>
      </View>
    );
  }

  const showOtherRow = allowCustom;
  const showClearRow = showClear && value !== null;

  return (
    <View style={styles.panel}>
      <ModalHeader title={title} onBack={onClose} style={styles.header} />

      {showSearch ? (
        <View style={styles.gutter}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${title.toLowerCase()}`}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={`Search ${title.toLowerCase()}`}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={[
              styles.input,
              {
                borderColor: colors.borderInput,
                color: colors.textPrimary,
              },
            ]}
          />
        </View>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + spacing[30] },
        ]}
      >
        {filtered.map((option) => {
          const selected = option === value;
          const isLast = !showOtherRow && !showClearRow;
          return (
            <ListRow
              key={option}
              selected={selected}
              last={isLast}
              accessibilityState={{ selected }}
              onPress={() => onSelect(option)}
            >
              <Text style={[styles.rowText, { color: colors.textPrimary }]}>
                {option}
              </Text>
              {selected ? (
                <Text style={[styles.tick, { color: colors.primary }]}>
                  Selected
                </Text>
              ) : null}
            </ListRow>
          );
        })}

        {filtered.length === 0 && showSearch ? (
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            {allowCustom
              ? `No matches. Choose ${customRowLabel} to type your own.`
              : 'No matches.'}
          </Text>
        ) : null}

        {showOtherRow ? (
          <ListRow
            last={!showClearRow}
            onPress={startCustom}
            style={styles.otherRow}
          >
            <Text style={[styles.otherText, { color: colors.primary }]}>
              {customRowLabel}
            </Text>
          </ListRow>
        ) : null}

        {showClearRow ? (
          <ListRow last onPress={() => onSelect(null)}>
            <Text style={[styles.clearText, { color: colors.destructive }]}>
              Clear {title.toLowerCase()}
            </Text>
          </ListRow>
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
    paddingHorizontal: spacing[20],
  },
  header: {
    marginBottom: spacing[12],
  },
  label: {
    ...typography.bodySmallStrong,
    marginBottom: spacing[6],
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii[10],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    ...typography.bodyLarge,
  },
  hint: {
    ...typography.footnote,
    marginTop: spacing[10],
  },
  list: {
    paddingTop: spacing[10],
    paddingHorizontal: spacing[20],
  },
  rowText: {
    flex: 1,
    flexShrink: 1,
    ...typography.bodyLarge,
  },
  tick: {
    flexShrink: 0,
    marginLeft: spacing[10],
    ...typography.footnoteStrong,
  },
  empty: {
    ...typography.small,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[10],
  },
  otherRow: {
    marginTop: spacing[8],
    borderBottomWidth: 0,
  },
  otherText: {
    ...typography.bodyLarge,
    fontWeight: '600',
  },
  clearText: {
    ...typography.body,
  },
  useButton: {
    marginTop: spacing[18],
  },
});
