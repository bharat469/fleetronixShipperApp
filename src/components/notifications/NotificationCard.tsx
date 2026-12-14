import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { NotificationItem } from '../../types/notification';
import { FontFamily, ms, mvs, rf } from '../../helpers';
import {
  BellIcon,
  TabShipmentIcon,
  TabLoadsIcon,
  TabPaymentIcon,
  TruckIcon,
  CheckCircleIcon,
} from '../../helpers';
import { formatRelativeTime, formatDateTimeDisplay } from '../../helpers/dateUtils';

interface NotificationCardProps {
  notification: NotificationItem;
  onPress?: (notification: NotificationItem) => void;
}

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onPress,
}) => {
  const isUnread = !notification.is_read && !notification.read;

  const renderIcon = () => {
    const type = (notification.type || '').toLowerCase();
    const title = (notification.title || '').toLowerCase();
    const message = (notification.message || '').toLowerCase();

    if (type.includes('shipment') || title.includes('shipment') || message.includes('shipment')) {
      return (
        <View style={[styles.iconContainer, { backgroundColor: '#EFF6FF' }]}>
          <TabShipmentIcon width={ms(20)} height={mvs(20)} color="#2563EB" />
        </View>
      );
    }
    if (type.includes('payment') || title.includes('payment') || message.includes('payment') || title.includes('paid')) {
      return (
        <View style={[styles.iconContainer, { backgroundColor: '#ECFDF5' }]}>
          <TabPaymentIcon width={ms(20)} height={mvs(20)} color="#059669" />
        </View>
      );
    }
    if (type.includes('load') || title.includes('load') || message.includes('load') || title.includes('quote')) {
      return (
        <View style={[styles.iconContainer, { backgroundColor: '#FEF2F2' }]}>
          <TabLoadsIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
        </View>
      );
    }
    if (type.includes('trip') || title.includes('trip') || message.includes('driver')) {
      return (
        <View style={[styles.iconContainer, { backgroundColor: '#FFFBEB' }]}>
          <TruckIcon width={ms(20)} height={mvs(20)} color="#D97706" />
        </View>
      );
    }

    return (
      <View style={[styles.iconContainer, { backgroundColor: '#F1F5F9' }]}>
        <BellIcon width={ms(18)} height={mvs(18)} color="#475569" />
      </View>
    );
  };

  const formattedTime =
    formatRelativeTime(notification.created_at) ||
    formatDateTimeDisplay(notification.created_at) ||
    '';

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      style={[
        styles.card,
        isUnread ? styles.unreadCard : styles.readCard,
      ]}
      onPress={() => onPress && onPress(notification)}
    >
      {/* Icon */}
      {renderIcon()}

      {/* Content */}
      <View style={styles.contentCol}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, isUnread ? styles.titleUnread : styles.titleRead]} numberOfLines={2}>
            {notification.title || 'Notification'}
          </Text>
          {isUnread && <View style={styles.unreadDot} />}
        </View>

        {!!notification.message && (
          <Text style={styles.message} numberOfLines={3}>
            {notification.message}
          </Text>
        )}

        <View style={styles.footerRow}>
          <Text style={styles.timeText}>{formattedTime}</Text>
          {notification.load_id && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Load #{notification.load_id.slice(-6).toUpperCase()}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default NotificationCard;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: ms(14),
    borderRadius: ms(12),
    marginBottom: mvs(10),
    alignItems: 'flex-start',
    borderWidth: 1,
  },
  unreadCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  readCard: {
    backgroundColor: '#F8FAFC',
    borderColor: '#F1F5F9',
  },
  iconContainer: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  contentCol: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ms(6),
  },
  title: {
    flex: 1,
    fontSize: rf(14),
  },
  titleUnread: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  titleRead: {
    fontFamily: FontFamily.medium,
    color: '#334155',
  },
  unreadDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: '#DC2626',
  },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    marginTop: mvs(4),
    lineHeight: mvs(18),
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: mvs(8),
  },
  timeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  badge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(6),
    paddingVertical: mvs(2),
    borderRadius: ms(4),
  },
  badgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#475569',
  },
});
