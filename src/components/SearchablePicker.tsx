import { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing, typography } from '../theme/tokens';
import Button from './ui/Button';
import Card from './ui/Card';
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
  /** Confirmation button inside the free-text view. */
  customConfirmLabel?: string;
  /** Allow the free-text view to save an empty value. Default false. */
  allowEmptyCustom?: boolean;
  /**
   * Offer a top row with this label that selects null ("All"). When omitted
   * there is no such row. The row follows the search box like any other row.
   */
  allOptionLabel?: string;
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
    customConfirmLabel = 'Use this name',
    allowEmptyCustom = false,
    allOptionLabel,
  } = props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(startInCustom);
  const [customText, setCustomText] = useState(customValue);

  const searchText = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!searchText) {
      return options;
    }
    return options.filter((option) => option.toLowerCase().includes(searchText));
  }, [options, searchText]);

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
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[
            styles.gutter,
            { paddingBottom: insets.bottom + spacing[24] },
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
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderHairline,
                color: colors.textPrimary,
              },
            ]}
          />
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
  const showEmptyMessage = filtered.length === 0 && showSearch;
  const showAllRow =
    allOptionLabel !== undefined &&
    (searchText === '' || allOptionLabel.toLowerCase().includes(searchText));
  const totalRows =
    (showAllRow ? 1 : 0) +
    filtered.length +
    (showEmptyMessage ? 1 : 0) +
    (showOtherRow ? 1 : 0) +
    (showClearRow ? 1 : 0);
  let rowIndex = 0;
  function nextIsLast(): boolean {
    rowIndex += 1;
    return rowIndex === totalRows;
  }

  return (
    <View style={styles.panel}>
      <ModalHeader title={title} onBack={onClose} style={styles.header} />

      {showSearch ? (
        <View style={[styles.gutter, styles.searchWrap]}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderHairline,
              },
            ]}
          >
            <SymbolView
              name="magnifyingglass"
              size={17}
              tintColor={colors.textMuted}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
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
              style={[styles.searchInput, { color: colors.textPrimary }]}
            />
          </View>
        </View>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        <Card>
          {showAllRow && allOptionLabel !== undefined ? (
            <ListRow
              selected={value === null}
              last={nextIsLast()}
              accessibilityState={{ selected: value === null }}
              onPress={() => onSelect(null)}
            >
              <Text style={[styles.rowText, { color: colors.textPrimary }]}>
                {allOptionLabel}
              </Text>
              {value === null ? (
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
          ) : null}

          {filtered.map((option) => {
            const selected = option === value;
            return (
              <ListRow
                key={option}
                selected={selected}
                last={nextIsLast()}
                accessibilityState={{ selected }}
                onPress={() => onSelect(option)}
              >
                <Text style={[styles.rowText, { color: colors.textPrimary }]}>
                  {option}
                </Text>
                {selected ? (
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
            );
          })}

          {showEmptyMessage ? (
            <ListRow last={nextIsLast()}>
              <Text style={[styles.empty, { color: colors.textMuted }]}>
                {allowCustom
                  ? `No matches. Choose ${customRowLabel} to type your own.`
                  : 'No matches.'}
              </Text>
            </ListRow>
          ) : null}

          {showOtherRow ? (
            <ListRow
              last={nextIsLast()}
              onPress={startCustom}
              accessibilityLabel={customRowLabel}
            >
              <Text style={[styles.otherText, { color: colors.primary }]}>
                {customRowLabel}
              </Text>
              <SymbolView
                name="chevron.right"
                size={14}
                weight="semibold"
                tintColor={colors.textMuted}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </ListRow>
          ) : null}

          {showClearRow ? (
            <ListRow last={nextIsLast()} onPress={() => onSelect(null)}>
              <Text style={[styles.clearText, { color: colors.destructive }]}>
                Clear {title.toLowerCase()}
              </Text>
            </ListRow>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
  gutter: {
    paddingHorizontal: spacing[16],
  },
  header: {
    marginBottom: spacing[8],
  },
  label: {
    ...typography.footnoteStrong,
    marginBottom: spacing[8],
  },
  searchWrap: {
    marginBottom: spacing[8],
  },
  searchBar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    borderRadius: radii.control,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
  },
  searchInput: {
    ...typography.body,
    flex: 1,
    paddingVertical: 0,
  },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.input,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[12],
    ...typography.body,
  },
  list: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[4],
  },
  rowText: {
    flex: 1,
    flexShrink: 1,
    ...typography.body,
  },
  empty: {
    ...typography.subhead,
    flexShrink: 1,
  },
  otherText: {
    flex: 1,
    ...typography.body,
    fontWeight: '600',
  },
  clearText: {
    flex: 1,
    ...typography.body,
  },
  useButton: {
    marginTop: spacing[24],
  },
});
