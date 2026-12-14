import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';

export interface UnreadMessageBadgeProps {
  /** Unread message count to display */
  count?: number;
  /** Display variant: 'tab' for bottom tab icon corner, 'bot' for floating message bot button, 'inline' for row badges */
  variant?: 'tab' | 'bot' | 'inline';
  /** Optional custom container style */
  style?: ViewStyle;
  /** Optional custom text style */
  textStyle?: TextStyle;
  /** Test identifier */
  testID?: string;
}

/**
 * Format count as string:
 * - 0 or negative: ''
 * - 1 to 99: '1' ... '99'
 * - > 99: '99+'
 */
export const formatUnreadCount = (count?: number | null): string => {
  if (count == null || count <= 0) return '';
  if (count > 99) return '99+';
  return String(count);
};

/**
 * Reusable badge component for displaying unread message count.
 * - Hides automatically when count is zero.
 * - Displays '99+' for counts > 99.
 * - Uses pointerEvents="none" so it never blocks taps on underlying button or tab.
 * - Properly positioned so it doesn't shift icons or labels.
 */
export const UnreadMessageBadge: React.FC<UnreadMessageBadgeProps> = ({
  count,
  variant = 'tab',
  style,
  textStyle,
  testID = 'unread-message-badge',
}) => {
  const validCount = Number(count) || 0;

  // Zero unread messages hides the badge completely
  if (validCount <= 0) {
    return null;
  }

  const badgeText = formatUnreadCount(validCount);

  return (
    <View
      pointerEvents="none"
      style={[
        variant === 'tab'
          ? styles.tabBadge
          : variant === 'bot'
          ? styles.botBadge
          : styles.inlineBadge,
        style,
      ]}
      accessibilityRole="text"
      accessibilityLabel={`${badgeText} unread messages`}
      testID={testID}
    >
      <Text
        style={[
          variant === 'tab' ? styles.tabBadgeText : styles.botBadgeText,
          textStyle,
        ]}
      >
        {badgeText}
      </Text>
    </View>
  );
};

export default UnreadMessageBadge;

const styles = StyleSheet.create({
  tabBadge: {
    position: 'absolute',
    top: mvs(-4),
    right: ms(-9),
    minWidth: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    paddingHorizontal: ms(2),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  tabBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(8),
    color: '#FFFFFF',
    textAlign: 'center',
    includeFontPadding: false,
  },
  botBadge: {
    minWidth: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(4),
    marginLeft: ms(2),
  },
  botBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
    textAlign: 'center',
    includeFontPadding: false,
  },
  inlineBadge: {
    minWidth: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(3),
  },
});
