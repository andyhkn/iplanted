import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { SymbolView } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  spacing,
  typography,
} from '../theme/tokens';
import ModalHeader from './ui/ModalHeader';

export interface AboutViewProps {
  /** Returns to the More screen. */
  onBack: () => void;
}

const CONTACT_EMAIL = 'info@iplanted.com';

const SECTIONS: { heading: string; paragraphs: string[] }[] = [
  {
    heading: 'What iPlanted does',
    paragraphs: [
      'iPlanted is a field guide and planting diary for the plants you grow. Each plant sits on the map where it grows, with the jobs to do each season.',
      'Add a plant, pick a category and a species, and keep the planting date, rootstock and care notes in one place.',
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
];

/** "Version 1.0.0 (build 1)", or just the version when no build is known. */
function versionLine(): string {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const build = Constants.nativeBuildVersion;
  return build ? `Version ${version} (build ${build})` : `Version ${version}`;
}

/**
 * The About page. It is swapped inside the More screen modal, so it holds no
 * modal of its own.
 */
export default function AboutView({ onBack }: AboutViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  async function openMail() {
    try {
      await Linking.openURL(`mailto:${CONTACT_EMAIL}`);
    } catch {
      Alert.alert(
        "Can't open Mail",
        `Please write to ${CONTACT_EMAIL} from your mail app.`,
      );
    }
  }

  return (
    <View style={styles.container}>
      <ModalHeader title="About iPlanted" backLabel="More" onBack={onBack} />

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        {SECTIONS.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text
              accessibilityRole="header"
              style={[styles.heading, { color: colors.textHeading }]}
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
          </View>
        ))}

        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { color: colors.textHeading }]}
          >
            Contact
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Email iPlanted at ${CONTACT_EMAIL}`}
            onPress={() => void openMail()}
            style={({ pressed }) => [styles.contact, pressed && styles.pressed]}
          >
            <Text style={[styles.paragraph, { color: colors.primary }]}>
              {CONTACT_EMAIL}
            </Text>
            <SymbolView
              name="arrow.up.forward"
              size={14}
              weight="semibold"
              tintColor={colors.primary}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
          </Pressable>
        </View>

        <Text style={[styles.version, { color: colors.textMuted }]}>
          {versionLine()}
        </Text>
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
    gap: spacing[24],
  },
  section: {
    gap: spacing[8],
  },
  heading: {
    ...typography.title2,
  },
  paragraph: {
    ...typography.body,
  },
  contact: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  version: {
    ...typography.footnote,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
