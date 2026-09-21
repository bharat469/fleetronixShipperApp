import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  PinIcon,
  UpArrowIcon,
  DownArrowIcon,
} from '../../helpers';
import ScreenHeader from '../../components/loadRequest/ScreenHeader';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import { useLogout } from '../../hooks/auth/useLogout';
import { useShipperDashboardQuery } from '../../hooks/dashboard/useShipperDashboardQuery';
import { useActiveShipmentsQuery } from '../../hooks/shipments/useActiveShipmentsQuery';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import RecentLoadsSection from '../../components/dashboard/RecentLoadsSection';
import PaymentsSection from '../../components/dashboard/PaymentsSection';
import ActiveShipmentsSection from '../../components/dashboard/ActiveShipmentsSection';
import { ShipperLoadItemViewModel } from '../../services/shipperDashboardMapper';
import { ActiveShipmentViewModel } from '../../api/types/shipments';
import { getActiveShipmentsDateRange, ShipmentPeriod } from '../../helpers/dateUtils';

export const ShipperDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { logout } = useLogout();
  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);
  const [selectedShipmentPeriod, setSelectedShipmentPeriod] = useState<ShipmentPeriod>('this_month');

  // User Profile for Header Initials
  const { data: userProfile } = useUserProfileQuery();
  const userInitials = userProfile?.first_name && userProfile?.last_name
    ? `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
    : userProfile?.first_name
    ? userProfile.first_name.slice(0, 2).toUpperCase()
    : 'VC';

  // TanStack Query for Shipper Dashboard Overview
  const {
    data: dashboard,
    isLoading: isDashboardLoading,
    isFetching: isDashboardFetching,
    isError: isDashboardError,
    error: dashboardError,
    refetch: refetchDashboard,
  } = useShipperDashboardQuery();

  // Dynamic Date Range based on Period Selection:
  // - For 'this_month': to_date = today (e.g. 2026-09-21), from_date = 2026-08-31
  // - For 'last_month': to_date = 2026-08-31 (was from_date), from_date = 2026-07-31 (one month before)
  const shipmentDateRange = useMemo(
    () => getActiveShipmentsDateRange(selectedShipmentPeriod),
    [selectedShipmentPeriod]
  );

  // TanStack Query for Active Shipments with dynamic to_date & period toggling
  const {
    data: activeShipments,
    isLoading: isActiveShipmentsLoading,
    isFetching: isActiveShipmentsFetching,
    isError: isActiveShipmentsError,
    error: activeShipmentsError,
    refetch: refetchActiveShipments,
  } = useActiveShipmentsQuery({
    page: 1,
    per_page: 5,
    from_date: shipmentDateRange.from_date,
    to_date: shipmentDateRange.to_date,
  });

  useEffect(() => {
    if ((isDashboardError && dashboardError) || (isActiveShipmentsError && activeShipmentsError)) {
      setIsErrorSheetVisible(true);
    }
  }, [isDashboardError, dashboardError, isActiveShipmentsError, activeShipmentsError]);

  const handleProfilePress = () => {
    Alert.alert('Profile Options', 'Choose an action', [
      { text: 'View Profile', onPress: () => navigation.navigate('Profile') },
      { text: 'Log Out', style: 'destructive', onPress: logout },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleViewAllLoads = () => {
    navigation.navigate('Loads');
  };

  const handleLoadPress = (load: ShipperLoadItemViewModel) => {
    if (load.sourceCoordinates || load.destinationCoordinates) {
      Alert.alert(
        `Load ${load.lrNumber}`,
        `Route: ${load.source} → ${load.destination}\nStatus: ${load.status}\nDistance: ${load.distance || 'N/A'}\nCoordinates: (${load.sourceCoordinates?.latitude ?? 'N/A'}, ${load.sourceCoordinates?.longitude ?? 'N/A'})`
      );
    } else {
      Alert.alert(
        `Load ${load.lrNumber}`,
        `Route: ${load.source} → ${load.destination}\nStatus: ${load.status}\nDistance: ${load.distance || 'N/A'}`
      );
    }
  };

  const handleActiveShipmentPress = (shipment: ActiveShipmentViewModel) => {
    const progressPercent = Math.round(shipment.progress * 100);
    const trackingInfo = `Stage: ${shipment.stage.toUpperCase()}\nProgress: ${progressPercent}%\nData Source: ${shipment.progressSource === 'gps' ? 'Live GPS Location' : 'Shipment Lifecycle'}`;
    const locationInfo = shipment.currentLocation
      ? `\nGPS: (${shipment.currentLocation.latitude}, ${shipment.currentLocation.longitude})`
      : '\nGPS: Unavailable';

    Alert.alert(
      `Shipment ${shipment.lrNumber}`,
      `Route: ${shipment.source} → ${shipment.destination}\nStatus: ${shipment.status}\nDistance: ${shipment.distance || 'N/A'}${shipment.eta ? `\nETA: ${shipment.eta}` : ''}\n\n${trackingInfo}${locationInfo}`
    );
  };

  const handleRefresh = async () => {
    await Promise.all([refetchDashboard(), refetchActiveShipments()]);
  };



  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <ScreenHeader
        showMenu={false}
        onNotificationPress={() => Alert.alert('Notifications', 'No new notifications.')}
        onSearchPress={() => Alert.alert('Search', 'Search feature active.')}
        onProfilePress={handleProfilePress}
        userInitials={userInitials}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isDashboardFetching || isActiveShipmentsFetching}
            onRefresh={handleRefresh}
            colors={['#DC2626']}
            tintColor="#DC2626"
          />
        }
      >
        {/* Title Header with Live Sync Badge */}
        <View style={styles.dashboardTitleRow}>
          <Text style={styles.dashboardTitle}>Dashboard</Text>
          <View style={styles.liveSyncBadge}>
            <View style={styles.liveSyncDot} />
            <Text style={styles.liveSyncText}>Live Sync</Text>
          </View>
        </View>

        {isDashboardLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#DC2626" />
            <Text style={styles.loadingText}>Loading Dashboard...</Text>
          </View>
        ) : (
          <>
            {/* 1. Metric Cards Grid (2x2) */}
            <View style={styles.metricsGrid}>
              {/* Card 1: Total Shipment */}
              <View style={[styles.metricCard, { backgroundColor: '#EFF6FF' }]}>
                <Text style={styles.metricLabel}>Total Shipment</Text>
                <View style={styles.metricValueRow}>
                  <Text style={styles.metricValue}>
                    {dashboard?.totalShipments.formattedValue || '0'}
                  </Text>
                  {dashboard?.totalShipments.changeText ? (
                    <View
                      style={[
                        styles.changeBadge,
                        dashboard.totalShipments.isPositive ? styles.positiveBadge : styles.negativeBadge,
                      ]}
                    >
                      <Text
                        style={
                          dashboard.totalShipments.isPositive
                            ? styles.positiveBadgeText
                            : styles.negativeBadgeText
                        }
                      >
                        {dashboard.totalShipments.changeText}
                      </Text>
                      {dashboard.totalShipments.isPositive ? (
                        <UpArrowIcon width={ms(10)} height={mvs(10)} color="#15803D" />
                      ) : (
                        <DownArrowIcon width={ms(10)} height={mvs(10)} color="#DC2626" />
                      )}
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Card 2: Pending Quotations */}
              <View style={[styles.metricCard, { backgroundColor: '#EEF2FF' }]}>
                <Text style={styles.metricLabel}>Pending Quotations</Text>
                <View style={styles.metricValueRow}>
                  <Text style={styles.metricValue}>
                    {dashboard?.pendingQuotes.formattedValue || '0'}
                  </Text>
                  {dashboard?.pendingQuotes.changeText ? (
                    <View
                      style={[
                        styles.changeBadge,
                        dashboard.pendingQuotes.isPositive ? styles.positiveBadge : styles.negativeBadge,
                      ]}
                    >
                      <Text
                        style={
                          dashboard.pendingQuotes.isPositive
                            ? styles.positiveBadgeText
                            : styles.negativeBadgeText
                        }
                      >
                        {dashboard.pendingQuotes.changeText}
                      </Text>
                      {dashboard.pendingQuotes.isPositive ? (
                        <UpArrowIcon width={ms(10)} height={mvs(10)} color="#15803D" />
                      ) : (
                        <DownArrowIcon width={ms(10)} height={mvs(10)} color="#DC2626" />
                      )}
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Card 3: Active Shipments */}
              <View style={[styles.metricCard, { backgroundColor: '#EFF6FF' }]}>
                <Text style={styles.metricLabel}>Active Shipments</Text>
                <View style={styles.metricValueRow}>
                  <Text style={styles.metricValue}>
                    {dashboard?.activeShipments.formattedValue || '0'}
                  </Text>
                  {dashboard?.activeShipments.changeText ? (
                    <View
                      style={[
                        styles.changeBadge,
                        dashboard.activeShipments.isPositive ? styles.positiveBadge : styles.negativeBadge,
                      ]}
                    >
                      <Text
                        style={
                          dashboard.activeShipments.isPositive
                            ? styles.positiveBadgeText
                            : styles.negativeBadgeText
                        }
                      >
                        {dashboard.activeShipments.changeText}
                      </Text>
                      {dashboard.activeShipments.isPositive ? (
                        <UpArrowIcon width={ms(10)} height={mvs(10)} color="#15803D" />
                      ) : (
                        <DownArrowIcon width={ms(10)} height={mvs(10)} color="#DC2626" />
                      )}
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Card 4: Total Expense */}
              <View style={[styles.metricCard, { backgroundColor: '#F4F0FF' }]}>
                <Text style={styles.metricLabel}>Total Expense</Text>
                <View style={styles.metricValueRow}>
                  <Text style={styles.metricValue}>
                    {dashboard?.totalExpenses.formattedValue || '₹0'}
                  </Text>
                  {dashboard?.totalExpenses.changeText ? (
                    <View
                      style={[
                        styles.changeBadge,
                        dashboard.totalExpenses.isPositive ? styles.positiveBadge : styles.negativeBadge,
                      ]}
                    >
                      <Text
                        style={
                          dashboard.totalExpenses.isPositive
                            ? styles.positiveBadgeText
                            : styles.negativeBadgeText
                        }
                      >
                        {dashboard.totalExpenses.changeText}
                      </Text>
                      {dashboard.totalExpenses.isPositive ? (
                        <UpArrowIcon width={ms(10)} height={mvs(10)} color="#15803D" />
                      ) : (
                        <DownArrowIcon width={ms(10)} height={mvs(10)} color="#DC2626" />
                      )}
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {/* 2. Active Shipments Section (Dynamic TanStack Query) */}
            <ActiveShipmentsSection
              shipments={activeShipments}
              isLoading={isActiveShipmentsLoading}
              selectedPeriod={selectedShipmentPeriod}
              onPeriodChange={setSelectedShipmentPeriod}
              onShipmentPress={handleActiveShipmentPress}
            />

            {/* 3. Loads by Region Section */}
            <View style={styles.sectionMargin}>
              <Text style={styles.sectionHeaderTitle}>Loads by Region</Text>
              <View style={styles.whiteCardContainer}>
                {dashboard?.loadByRegion && dashboard.loadByRegion.length > 0 ? (
                  dashboard.loadByRegion.map((regionItem, index) => {
                    const completedWidth = Math.max(ms(6), (regionItem.completed / 100) * ms(90));
                    const remainingWidth = Math.max(ms(6), (regionItem.remaining / 100) * ms(90));

                    return (
                      <View key={`region-${index}`} style={styles.regionRow}>
                        <Text style={styles.regionName} numberOfLines={1}>
                          {regionItem.formattedRegion || regionItem.region}
                        </Text>
                        <View style={styles.regionBarGraphic}>
                          {regionItem.completed > 0 ? (
                            <View
                              style={[
                                styles.barSegment,
                                { width: completedWidth, backgroundColor: '#0F172A' },
                              ]}
                            />
                          ) : null}
                          {regionItem.remaining > 0 ? (
                            <View
                              style={[
                                styles.barSegment,
                                {
                                  width: remainingWidth,
                                  backgroundColor: '#CBD5E1',
                                },
                              ]}
                            />
                          ) : null}
                          <Text style={styles.regionCountText}>
                            {Math.round(regionItem.completed)}%
                          </Text>
                        </View>
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyTitle}>No regional load data</Text>
                    <Text style={styles.emptySubtitle}>Regional volume distribution will appear here.</Text>
                  </View>
                )}
              </View>
            </View>

            {/* 4. RECENT LOADS SECTION (Fully API-Driven & Screenshot-Matched) */}
            <RecentLoadsSection
              loads={dashboard?.recentLoads}
              isLoading={isDashboardLoading}
              onViewAll={handleViewAllLoads}
              onLoadPress={handleLoadPress}
            />

            {/* 5. PAYMENTS SECTION (Fully API-Driven & Screenshot-Matched) */}
            <PaymentsSection
              paymentSummary={dashboard?.paymentSummary}
              isLoading={isDashboardLoading}
            />
          </>
        )}
      </ScrollView>

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Dashboard Error"
        errorMessage={dashboardError?.message || activeShipmentsError?.message || 'Unable to load Shipper Dashboard. Please try again.'}
      />
    </SafeAreaView>
  );
};

export default ShipperDashboardScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    paddingHorizontal: ms(16),
    paddingBottom: mvs(32),
  },

  /* Dashboard Header Title Row */
  dashboardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(14),
    marginBottom: mvs(14),
  },
  dashboardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
  },
  liveSyncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#E6F4EA',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#D1FADF',
  },
  liveSyncDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#10B981',
  },
  liveSyncText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#059669',
  },

  loadingContainer: {
    paddingVertical: mvs(60),
    alignItems: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#64748B',
  },

  /* Metric Cards Grid */
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: mvs(12),
    marginBottom: mvs(16),
  },
  metricCard: {
    width: '48%',
    borderRadius: ms(14),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(12),
    justifyContent: 'center',
  },
  metricLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
    marginBottom: mvs(6),
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(2),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(2),
    borderRadius: ms(10),
  },
  positiveBadge: {
    backgroundColor: '#DCFCE7',
  },
  negativeBadge: {
    backgroundColor: '#FEE2E2',
  },
  positiveBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#15803D',
  },
  negativeBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#DC2626',
  },

  /* White Card Container */
  whiteCardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },

  /* Card Header Row */
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  activeTabTitleWrapper: {
    position: 'relative',
    paddingBottom: mvs(4),
  },
  cardHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  activeTabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: mvs(2),
    backgroundColor: '#0F172A',
    borderRadius: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
  },
  legendDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
  },
  legendText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },

  /* Shipment Items */
  shipmentCardItem: {
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: ms(12),
    padding: ms(12),
    marginBottom: mvs(12),
    backgroundColor: '#FAFAFA',
  },
  shipmentTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(6),
  },
  lrTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  shipperName: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  statusPillCol: {
    alignItems: 'flex-end',
  },
  statusPill: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  onTimePill: {
    backgroundColor: '#DCFCE7',
  },
  onTimeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#15803D',
  },
  delayedPill: {
    backgroundColor: '#FEE2E2',
  },
  delayedText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#DC2626',
  },
  etaText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
    marginTop: mvs(3),
  },

  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: mvs(6),
  },
  routeCities: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  distanceBadge: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderStyle: 'dashed',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(12),
  },
  distanceText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#EF4444',
  },

  /* Route Progress Visual */
  progressVisualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: mvs(8),
    paddingHorizontal: ms(4),
  },
  pinCircle: {
    width: ms(24),
    height: ms(24),
    borderRadius: ms(12),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressLineActive: {
    flex: 1,
    height: mvs(3),
    backgroundColor: '#EF4444',
  },
  truckCircle: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressLineInactive: {
    flex: 1,
    height: mvs(3),
    backgroundColor: '#E2E8F0',
  },

  /* Section Margins */
  sectionMargin: {
    marginTop: mvs(16),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginBottom: mvs(10),
  },
  viewAllText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#EF4444',
  },

  /* Loads by Region */
  regionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(7),
  },
  regionName: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#334155',
    width: ms(80),
  },
  regionBarGraphic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  barSegment: {
    height: mvs(8),
    borderRadius: ms(4),
  },
  dotSegment: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: '#CBD5E1',
  },

  regionCountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#64748B',
    marginLeft: ms(6),
  },
  emptyContainer: {
    paddingVertical: mvs(24),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(16),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginBottom: mvs(4),
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#94A3B8',
    textAlign: 'center',
  },
});
