import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/ThemeProvider';
import { spacing, typography } from '../theme/tokens';
import ModalHeader from './ui/ModalHeader';

export interface FaqsViewProps {
  /** Returns to the More screen. */
  onBack: () => void;
}

/** Placeholder text. The real answers go in before release. */
const PLACEHOLDER_PARAGRAPHS = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet.',
  'Cras mattis consectetur purus sit amet fermentum. Donec ullamcorper nulla non metus auctor fringilla, sed posuere consectetur est at lobortis.',
  'Maecenas faucibus mollis interdum. Aenean lacinia bibendum nulla sed consectetur, donec sed odio dui.',
];

/**
 * The FAQs page. It is swapped inside the More screen modal, so it holds no
 * modal of its own.
 */
export default function FaqsView({ onBack }: FaqsViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <ModalHeader title="FAQs" backLabel="More" onBack={onBack} />

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        {PLACEHOLDER_PARAGRAPHS.map((paragraph) => (
          <Text
            key={paragraph}
            style={[styles.paragraph, { color: colors.textSecondary }]}
          >
            {paragraph}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
    gap: spacing[16],
  },
  paragraph: {
    ...typography.body,
  },
});
