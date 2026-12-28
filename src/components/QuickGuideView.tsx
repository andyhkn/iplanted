import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import { spacing, typography } from '../theme/tokens';
import { getCategoryPinImage } from './categoryPins';
import Button from './ui/Button';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import SectionHeader from './ui/SectionHeader';

export interface QuickGuideViewProps {
  /** `onboarding` is the first run, with a hero and a Get started button. */
  mode: 'onboarding' | 'review';
  onDone: () => void;
}

const PIN_LABELS = ['Fruit', 'Berries', 'Nut', 'Other'] as const;

function IconWell({ name }: { name: SymbolViewProps['name'] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.iconWell, { backgroundColor: colors.primaryTint }]}>
      <SymbolView
        name={name}
        size={18}
        tintColor={colors.primary}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </View>
  );
}

function GuideRow({
  icon,
  title,
  description,
  children,
  last = false,
  alignTop = false,
}: {
  icon: SymbolViewProps['name'];
  title: string;
  description: string;
  children?: ReactNode;
  last?: boolean;
  /** Lines the icon well up with the first line of a row that has extra content. */
  alignTop?: boolean;
}) {
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();
  return (
    <ListRow
      last={last}
      style={alignTop ? styles.rowTop : undefined}
      accessibilityLabel={`${title}. ${description}`}
    >
      <IconWell name={icon} />
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
          {title}
        </Text>
        <Text
          numberOfLines={isAccessibilityText ? undefined : 3}
          style={[styles.rowHint, { color: colors.textMuted }]}
        >
          {description}
        </Text>
        {children}
      </View>
    </ListRow>
  );
}

/**
 * The Quick guide. The first run shows it as a full screen with a hero; the
 * More screen opens the same content in review mode. It holds no modal, so
 * the caller decides how it is shown.
 */
export default function QuickGuideView({ mode, onDone }: QuickGuideViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();
  const onboarding = mode === 'onboarding';

  return (
    <View style={styles.container}>
      {onboarding ? null : (
        <ModalHeader title="Quick guide" backLabel="More" onBack={onDone} />
      )}

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: onboarding ? spacing[16] : spacing[8],
            paddingBottom: spacing[24],
          },
        ]}
      >
        {onboarding ? (
          <View style={styles.hero}>
            <Text
              accessibilityRole="header"
              style={[styles.heroTitle, { color: colors.textHeading }]}
            >
              Welcome to iPlanted
            </Text>
            <Text style={[styles.heroText, { color: colors.textSecondary }]}>
              Map your orchard and track care.
            </Text>
          </View>
        ) : null}

        <SectionHeader title="Using the map" />
        <Card>
          <GuideRow
            icon="location.fill"
            title="Locate yourself"
            description="Tap the top-left button to find yourself"
          />
          <GuideRow
            icon="plus"
            title="Add a plant"
            description="Tap Add, then tap the map to pin."
          />
          <GuideRow
            icon="scissors"
            title="Details & care"
            description="Log variety, info, and seasonal tasks"
          />
          <GuideRow
            icon="magnifyingglass"
            title="Explore"
            description="Filter by name or seasonal tasks."
            last
          />
        </Card>

        <SectionHeader title="Plant pins" style={styles.sectionTitle} />
        <Card>
          <GuideRow
            icon="leaf"
            title="Category pins"
            description="Fruit, berries, nuts, and other plants."
            alignTop
          >
            <View
              style={[styles.pinRow, isAccessibilityText && styles.pinRowWrapped]}
            >
              {PIN_LABELS.map((label) => (
                <View key={label} style={styles.pinItem}>
                  <Image
                    source={getCategoryPinImage(label)}
                    style={styles.pinImage}
                    resizeMode="contain"
                    fadeDuration={0}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                  <Text
                    numberOfLines={isAccessibilityText ? undefined : 1}
                    style={[styles.pinLabel, { color: colors.textMuted }]}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </GuideRow>
          <GuideRow
            icon="mappin.and.ellipse"
            title="View & edit"
            description="Tap a pin to see its name and get to details"
            last
          />
        </Card>
      </ScrollView>

      {onboarding ? (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: colors.borderHairline,
              paddingBottom: insets.bottom + spacing[16],
            },
          ]}
        >
          <Button
            label="Get started"
            size="lg"
            haptic="light"
            onPress={onDone}
            accessibilityHint="Closes the guide and opens the map"
          />
        </View>
      ) : null}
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
    gap: spacing[8],
  },
  hero: {
    gap: spacing[8],
    paddingBottom: spacing[16],
  },
  heroTitle: {
    ...typography.largeTitle,
  },
  heroText: {
    ...typography.body,
  },
  sectionTitle: {
    marginTop: spacing[16],
  },
  iconWell: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  rowTop: {
    alignItems: 'flex-start',
  },
  rowText: {
    flex: 1,
    gap: spacing[4],
  },
  rowLabel: {
    ...typography.bodyStrong,
  },
  rowHint: {
    ...typography.footnote,
  },
  pinRow: {
    flexDirection: 'row',
    gap: spacing[12],
    paddingTop: spacing[8],
  },
  pinRowWrapped: {
    flexWrap: 'wrap',
  },
  pinItem: {
    alignItems: 'center',
    gap: spacing[4],
  },
  pinImage: {
    width: 28,
    height: 34,
  },
  pinLabel: {
    ...typography.caption,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing[16],
    paddingTop: spacing[12],
  },
});
