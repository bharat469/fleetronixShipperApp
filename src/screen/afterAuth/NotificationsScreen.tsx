import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AfterAuthParamList } from '../../navigation/types';
import { useNotifications } from '../../hooks/notifications/useNotifications';
import { useMarkNotificationRead } from '../../hooks/notifications/useMarkNotificationRead';
import { useMarkAllNotificationsRead } from '../../hooks/notifications/useMarkAllNotificationsRead';
import { useNotificationSocket } from '../../hooks/notifications/useNotificationSocket';
import { NotificationCard } from '../../components/notifications/NotificationCard';
import { NotificationItem } from '../../types/notification';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  BackArrowIcon,
  BellIcon,
  SearchIcon,
  CheckCircleIcon,
} from '../../helpers';

export const NotificationsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AfterAuthParamList>>();

  const [page, setPage] = useState<number>(1);
  useNotificationSocket();

  // TanStack Query hook - hits GET /loads/notifications?page=1&per_page=20&type=normal&sort_by=created_at&sort_order=desc
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useNotifications({
    page,
    per_page: 20,
    type: 'normal',
    sort_by: 'created_at',
    sort_order: 'desc',
  });

  // Mutations
  const markNotificationReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();

  const notificationsPayload = (data as any)?.data || data;
  const notifications: NotificationItem[] = notificationsPayload?.notifications || [];
  const totalPages = notificationsPayload?.total_pages || notificationsPayload?.pagination?.total_pages || 1;
  const totalNotifications = notificationsPayload?.total ?? notificationsPayload?.pagination?.total ?? notifications.length;
  const unreadCount =
    notificationsPayload?.unread_count ??
    notifications.filter((n) => !n.is_read && !n.read).length;

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleMarkAllAsRead = () => {
    if (markAllReadMutation.isPending) return;
    markAllReadMutation.mutate(undefined, {
      onError: (err) => {
        Alert.alert('Error', err.message || 'Failed to mark all notifications as read.');
      },
    });
  };

  const handleNotificationPress = (item: NotificationItem) => {
    const notificationId = item.id || item._id || (item as any)?.notification_id;

    // Trigger POST /loads/notifications/{id}/read
    if (notificationId) {
      markNotificationReadMutation.mutate(String(notificationId), {
        onError: (err) => {
          console.warn('[NotificationsScreen] Failed to mark notification as read:', err?.message || err);
        },
      });
    }

    // Navigate to associated load or shipment if available
    if (item.load_id) {
      navigation.navigate('LoadChat', {
        loadId: item.load_id,
        quoteId: item.quote_id,
      });
    } else if (item.shipment_id) {
      navigation.navigate('ShipmentTracking', {
        shipmentId: item.shipment_id,
        mode: 'preview',
      });
    }
  };

  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      );
    }

    if (isError) {
      return (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconCircle, { backgroundColor: '#FEF2F2' }]}>
            <BellIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
          </View>
          <Text style={styles.emptyTitle}>Unable to load notifications</Text>
          <Text style={styles.emptySubtitle}>
            {error?.message || 'Something went wrong while fetching notifications.'}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <BellIcon width={ms(30)} height={mvs(30)} color="#94A3B8" />
        </View>
        <Text style={styles.emptyTitle}>You're all caught up</Text>
        <Text style={styles.emptySubtitle}>
          Updates regarding your loads, bids, shipments, and driver assignments will appear here.
        </Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (totalPages <= 1 || notifications.length === 0) return null;

    return (
      <View style={styles.paginationRow}>
        <TouchableOpacity
          style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1 || isFetching}
          activeOpacity={0.7}
        >
          <Text style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}>
            Previous
          </Text>
        </TouchableOpacity>

        <Text style={styles.pageIndicator}>
          Page {page} of {totalPages}
        </Text>

        <TouchableOpacity
          style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
          onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || isFetching}
          activeOpacity={0.7}
        >
          <Text
            style={[styles.pageBtnText, page >= totalPages && styles.pageBtnTextDisabled]}
          >
            Next
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          accessibilityLabel="Go back"
        >
          <BackArrowIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
        </TouchableOpacity>

        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>
            {unreadCount > 0 ? `${unreadCount} unread` : 'Activity & updates'}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => navigation.navigate('SearchDrivers')}
            activeOpacity={0.7}
            accessibilityLabel="Search Drivers"
          >
            <SearchIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Action Subheader Bar */}
      {notifications.length > 0 && (
        <View style={styles.subHeaderBar}>
          <Text style={styles.subHeaderCount}>
            {totalNotifications} notifications
          </Text>

          <TouchableOpacity
            style={[
              styles.markAllBtn,
              markAllReadMutation.isPending && styles.markAllBtnDisabled,
            ]}
            onPress={handleMarkAllAsRead}
            disabled={markAllReadMutation.isPending}
            activeOpacity={0.7}
          >
            {markAllReadMutation.isPending ? (
              <ActivityIndicator size="small" color="#DC2626" style={{ marginRight: ms(4) }} />
            ) : (
              <View style={{ marginRight: ms(4) }}>
                <CheckCircleIcon
                  width={ms(14)}
                  height={mvs(14)}
                  color={unreadCount > 0 ? '#DC2626' : '#64748B'}
                />
              </View>
            )}
            <Text
              style={[
                styles.markAllBtnText,
                markAllReadMutation.isPending && styles.markAllBtnTextDisabled,
              ]}
            >
              Mark all as read
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* List */}
      <FlatList
        data={notifications}
        keyExtractor={(item, index) => String(item.id || item._id || `notification-${index}`)}
        renderItem={({ item }) => (
          <NotificationCard
            notification={item}
            onPress={handleNotificationPress}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={handleRefresh}
            colors={['#DC2626']}
            tintColor="#DC2626"
          />
        }
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    padding: ms(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleCol: {
    flex: 1,
    marginLeft: ms(8),
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#0F172A',
  },
  headerSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  searchBtn: {
    padding: ms(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  subHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  subHeaderCount: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
    borderRadius: ms(6),
  },
  markAllBtnDisabled: {
    opacity: 0.5,
  },
  markAllBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#DC2626',
  },
  markAllBtnTextDisabled: {
    color: '#94A3B8',
  },
  listContent: {
    padding: ms(16),
    flexGrow: 1,
  },
  centerContainer: {
    paddingVertical: mvs(60),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#64748B',
    marginTop: mvs(10),
  },
  emptyContainer: {
    paddingVertical: mvs(60),
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: mvs(20),
  },
  emptyIconCircle: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    marginBottom: mvs(6),
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(9),
    borderRadius: ms(8),
    marginTop: mvs(16),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(16),
  },
  pageBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  pageBtnDisabled: {
    opacity: 0.4,
    borderColor: '#E2E8F0',
  },
  pageBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#1E293B',
  },
  pageBtnTextDisabled: {
    color: '#94A3B8',
  },
  pageIndicator: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
});
