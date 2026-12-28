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
    heading: 'Your data',
    paragraphs: [
      "Your garden records are stored on your device, and not backed up by us. That means they're yours to manage, and it's worth keeping a copy in case you lose or replace your device.",
      'You can export your records as a CSV file from the app. We recommend doing this from time to time and keeping a copy somewhere safe.',
    ],
  },
  {
    heading: 'Privacy',
    paragraphs: [
      'iPlanted uses your location to help you place plants on the map. Location access is optional, and you can control it through your device settings.',
      "We don't sell your personal information or use your garden records for advertising.",
    ],
  },
  {
    heading: 'A few things worth knowing',
    paragraphs: [
      'iPlanted is provided as a handy gardening tool, rather than a source of professional horticultural information. You enter your own plant info and records, so please use your own judgement when making decisions about planting and care.',
      'We will use anonymised records to improve experiences and by using the app you are giving us permission to use your recorded information.',
      "The app and its original content remain the property of their respective owners. Please don't copy, redistribute or commercially exploit the app without permission.",
      "The app is provided as is. While we do our best to keep things working smoothly, we can't guarantee uninterrupted service or that your records will always be recoverable. Keeping your own CSV backup is the safest option.",
    ],
  },
];

/**
 * "Version 1.0.0 (42)". Expo Go reports no native build number, so the build
 * falls back to the configured iOS build number, then to no brackets at all.
 */
function versionLine(): string {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const build =
    Constants.nativeBuildVersion ?? Constants.expoConfig?.ios?.buildNumber;
  return build ? `Version ${version} (${build})` : `Version ${version}`;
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
      <ModalHeader title="About" backLabel="More" onBack={onBack} />

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.textHeading }]}
          >
            About iPlanted
          </Text>
          <Text style={[styles.lead, { color: colors.textHeading }]}>
            Your garden, mapped, and recorded.
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            We built iPlanted because we&apos;re keen gardeners ourselves. But we
            kept losing track of the varieties of fruit trees and bushes we&apos;d
            planted and when certain things needed to happen. We thought there
            must be a better way!
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            So iPlanted was born: a simple way to keep track of the fruit,
            berries, and nuts growing in your garden.
          </Text>
        </View>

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
            Get in touch
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            Have an idea, spotted something that could be better, or just want to
            say hello? We&apos;d love to hear from you.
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

        <View style={styles.section}>
          <Text style={[styles.version, { color: colors.textMuted }]}>
            © 2026 iPlanted. All rights reserved.
          </Text>
          <Text style={[styles.version, { color: colors.textMuted }]}>
            {versionLine()}
          </Text>
        </View>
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
  title: {
    ...typography.largeTitle,
  },
  lead: {
    ...typography.bodyStrong,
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
