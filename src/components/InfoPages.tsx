import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SymbolViewProps } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { spacing, typography } from '../theme/tokens';

export type InfoPageKey = 'quickGuide' | 'about' | 'faqs';

export interface InfoSection {
  heading: string;
  paragraphs: string[];
  /** Numbered steps, shown under the paragraphs. */
  steps?: string[];
}

export interface InfoPage {
  key: InfoPageKey;
  /** Row label on the More screen, and the header title of the page. */
  rowLabel: string;
  icon: SymbolViewProps['name'];
  sections: InfoSection[];
}

/**
 * Help and legal copy for the More screen. Each entry opens as its own page
 * inside the same modal, so no modals are stacked.
 */
export const INFO_PAGES: readonly InfoPage[] = [
  {
    key: 'quickGuide',
    rowLabel: 'Quick guide',
    icon: 'book',
    sections: [
      {
        heading: 'Place a plant',
        paragraphs: ['Add the plant where it grows on the map.'],
        steps: [
          'Tap Add at the bottom of the map.',
          'Tap the map where the plant grows, or tap Use my location.',
          'Tap Continue.',
        ],
      },
      {
        heading: 'Name the plant',
        paragraphs: [],
        steps: [
          'Choose a category: Fruit, Nut, Berries or Other.',
          'Choose a species from the list, or type your own name.',
          'Add a planted date, or leave it as Unknown.',
          'Tap Save.',
        ],
      },
      {
        heading: 'Find a plant again',
        paragraphs: [
          'Tap a pin to see its name card. Tap the card to open the full record.',
          'Tap Edit to change the details. Tap Adjust location to move the pin.',
          'Tap Explore to filter by job, month, category or species.',
        ],
      },
      {
        heading: 'Keep a backup',
        paragraphs: [
          'Tap More, then Export plant data (CSV). Send the file to Files or iCloud so you keep a copy.',
          'Import plant data (CSV) replaces every plant on this phone. Do that only when you want to restore a backup.',
        ],
      },
    ],
  },
  {
    key: 'about',
    rowLabel: 'About',
    icon: 'info.circle',
    sections: [
      {
        heading: 'iPlanted',
        paragraphs: [
          'iPlanted is a field guide and planting diary for the plants you grow. Each plant sits on the map where it grows, with the jobs to do each season.',
        ],
      },
      {
        heading: 'Your records',
        paragraphs: [
          'All plant records stay on this iPhone, inside the app. There is no account and no sign-in.',
          'Deleting the app erases every record. Export a CSV backup before you delete the app or change phones.',
        ],
      },
      {
        heading: 'Privacy',
        paragraphs: [
          'Your plants, notes and map positions are not sent anywhere. Anonymised records can be used to improve the app experience.',
          'The app reads your location only when you tap Locate me or Use my location. It asks for one position at a time and does not follow you in the background.',
        ],
      },
      {
        heading: 'Version',
        paragraphs: ['iPlanted 1.0.0'],
      },
    ],
  },
  {
    key: 'faqs',
    rowLabel: 'FAQs',
    icon: 'questionmark.circle',
    sections: [
      {
        heading: 'Frequently asked questions',
        paragraphs: [
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet.',
          'Cras mattis consectetur purus sit amet fermentum. Donec ullamcorper nulla non metus auctor fringilla, sed posuere consectetur est at lobortis.',
          'Maecenas faucibus mollis interdum. Aenean lacinia bibendum nulla sed consectetur, donec sed odio dui.',
        ],
      },
    ],
  },
];

/** The page for one key. The key always comes from INFO_PAGES. */
export function getInfoPage(key: InfoPageKey): InfoPage {
  const page = INFO_PAGES.find((item) => item.key === key);
  if (page === undefined) {
    throw new Error(`Unknown info page: ${key}`);
  }
  return page;
}

export interface InfoPageContentProps {
  page: InfoPage;
}

/** The scrollable body of one help page. */
export function InfoPageContent({ page }: InfoPageContentProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <ScrollView
      style={styles.body}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing[24] },
      ]}
    >
      {page.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { color: colors.textPrimary }]}
          >
            {section.heading}
          </Text>
          {section.paragraphs.map((paragraph) => (
            <Text
              key={paragraph}
              style={[styles.paragraph, { color: colors.textSecondary }]}
            >
              {paragraph}
            </Text>
          ))}
          {section.steps === undefined ? null : (
            <View style={styles.steps}>
              {section.steps.map((step, index) => (
                <View key={step} style={styles.step}>
                  <Text style={[styles.stepNumber, { color: colors.primary }]}>
                    {`${index + 1}`}
                  </Text>
                  <Text style={[styles.stepText, { color: colors.textSecondary }]}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
    gap: spacing[24],
  },
  section: {
    gap: spacing[8],
  },
  heading: {
    ...typography.headline,
  },
  paragraph: {
    ...typography.body,
  },
  steps: {
    gap: spacing[8],
  },
  step: {
    flexDirection: 'row',
    gap: spacing[12],
  },
  stepNumber: {
    ...typography.bodyStrong,
    minWidth: spacing[16],
  },
  stepText: {
    ...typography.body,
    flex: 1,
  },
});
