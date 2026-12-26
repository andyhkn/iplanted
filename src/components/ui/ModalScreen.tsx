import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export interface ModalScreenProps {
  children: ReactNode;
  onRequestClose: () => void;
  /** Extra space under the safe-area top inset. Default 8. */
  topSpacing?: number;
}

/**
 * Shared full-screen modal shell: safe-area top padding, the slide animation
 * (or none with Reduce Motion) and the themed page background colour.
 */
export default function ModalScreen({
  children,
  onRequestClose,
  topSpacing = spacing[8],
}: ModalScreenProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();

  return (
    <Modal
      visible
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={onRequestClose}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + topSpacing,
          },
        ]}
      >
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
