import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageBotIcon } from '../../helpers/svgs';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { useUnreadMessageCount } from '../../hooks/chat/useUnreadMessageCount';
import { UnreadMessageBadge } from '../common/UnreadMessageBadge';

export interface FloatingMessageBotProps {
  style?: ViewStyle;
  onPress?: () => void;
  testID?: string;
}

/**
 * Reusable floating message bot / chat button.
 * - Displays MessageBotIcon with "Messages" label.
 * - Shows real-time unread message badge when unread messages > 0.
 * - Hides badge when unread count is 0.
 * - Formats 99+ for count > 99.
 * - Tapping navigates to 'Chats' conversation overview.
 * - Preserves existing sizing, position, animation, and styles.
 */
export const FloatingMessageBot: React.FC<FloatingMessageBotProps> = ({
  style,
  onPress,
  testID = 'floating-message-bot',
}) => {
  const navigation = useNavigation<any>();
  const unreadCount = useUnreadMessageCount();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      navigation.navigate('Chats');
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handlePress}
      style={[styles.floatingMessagesBtn, style]}
      accessibilityRole="button"
      accessibilityLabel={`Messages${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      testID={testID}
    >
      <MessageBotIcon width={ms(18)} height={mvs(18)} color="#FFFFFF" />
      <Text style={styles.floatingMessagesText}>Messages</Text>
      {unreadCount > 0 && (
        <UnreadMessageBadge count={unreadCount} variant="bot" testID="floating-bot-unread-badge" />
      )}
    </TouchableOpacity>
  );
};

export default FloatingMessageBot;

const styles = StyleSheet.create({
  floatingMessagesBtn: {
    position: 'absolute',
    bottom: mvs(16),
    right: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#0F172A',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(10),
    borderRadius: ms(24),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 50,
  },
  floatingMessagesText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
});
