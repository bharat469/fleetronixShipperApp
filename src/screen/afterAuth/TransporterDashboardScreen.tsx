import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  RefreshControl,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  getActiveShipmentsDateRange,
  ShipmentPeriod,
} from '../../helpers';
import ScreenHeader from '../../components/loadRequest/ScreenHeader';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import { useTransporterDashboard } from '../../hooks/loads/useTransporterDashboard';
import { useDriverEarnings } from '../../hooks/loads/useDriverEarnings';
import { useActiveShipmentsQuery } from '../../hooks/shipments/useActiveShipmentsQuery';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import TransporterMetricCard, {
  TransporterMetricCardSkeleton,
} from '../../components/dashboard/TransporterMetricCard';
import ActiveShipmentsSection from '../../components/dashboard/ActiveShipmentsSection';
import RecentLoadsSection from '../../components/dashboard/RecentLoadsSection';
import PaymentsSection from '../../components/dashboard/PaymentsSection';
import { DriverExpenseModal } from '../../components/dashboard/DriverExpenseModal';
import { ActiveShipmentViewModel } from '../../api/types/shipments';
import { ShipperLoadItemViewModel } from '../../services/shipperDashboardMapper';

export const TransporterDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);
  const [isDriverExpenseModalVisible, setIsDriverExpenseModalVisible] = useState(false);
  const [selectedShipmentPeriod, setSelectedShipmentPeriod] = useState<ShipmentPeriod>('this_month');

  // User Profile for Header Initials
  const { data: userProfile } = useUserProfileQuery();
  const userInitials =
    userProfile?.first_name && userProfile?.last_name
      ? `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
      : userProfile?.first_name
      ? userProfile.first_name.slice(0, 2).toUpperCase()
      : 'TR';

  // TanStack Query for Transporter Dashboard (GET /api/loads/dashboard/transporter)
  const {
    data: dashboard,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useTransporterDashboard();

  // Dynamic Date Range based on Period Selection (mirrors Shipper Dashboard behavior)
  const shipmentDateRange = useMemo(
    () => getActiveShipmentsDateRange(selectedShipmentPeriod),
    [selectedShipmentPeriod]
  );

  // TanStack Query for Active Shipments — transporter can use with enabled:true
  const {
    data: activeShipments,
    isLoading: isActiveShipmentsLoading,
    isFetching: isActiveShipmentsFetching,
    refetch: refetchActiveShipments,
  } = useActiveShipmentsQuery({
    page: 1,
    per_page: 5,
    from_date: shipmentDateRange.from_date,
    to_date: shipmentDateRange.to_date,
    enabled: true, // transporter can always fetch active shipments
  });

  // TanStack Query for Driver Earnings (lazy — only fetches when modal is opened)
  const {
    data: driverEarningsData,
    isLoading: isDriverEarningsLoading,
    isError: isDriverEarningsError,
    error: driverEarningsError,
    refetch: refetchDriverEarnings,
  } = useDriverEarnings();

  useEffect(() => {
    if (isError && error) {
      setIsErrorSheetVisible(true);
    }
  }, [isError, error]);

  const handleViewAllShipments = () => {
    navigation.navigate('Shipments');
  };

  const handleActiveShipmentPress = (shipment: ActiveShipmentViewModel) => {
    const progressPercent = Math.round(shipment.progress * 100);
    const trackingInfo = `Stage: ${shipment.stage.toUpperCase()}\nProgress: ${progressPercent}%\nData Source: ${
      shipment.progressSource === 'gps' ? 'Live GPS Location' : 'Shipment Lifecycle'
    }`;
    const locationInfo = shipment.currentLocation
      ? `\nGPS: (${shipment.currentLocation.latitude}, ${shipment.currentLocation.longitude})`
      : '\nGPS: Unavailable';

    Alert.alert(
      `Shipment ${shipment.lrNumber}`,
      `Route: ${shipment.source} → ${shipment.destination}\nStatus: ${shipment.status}\nDistance: ${
        shipment.distance || 'N/A'
      }${shipment.eta ? `\nETA: ${shipment.eta}` : ''}\n\n${trackingInfo}${locationInfo}`
    );
  };

  const handleLoadPress = (load: ShipperLoadItemViewModel) => {
    Alert.alert(
      `Load ${load.lrNumber}`,
      `Route: ${load.source} → ${load.destination}\nStatus: ${load.status}\nDistance: ${
        load.distance || 'N/A'
      }`
    );
  };

  const handleDriverExpenseCardPress = (cardKey: string) => {
    if (cardKey === 'driver_expense') {
      setIsDriverExpenseModalVisible(true);
    }
  };

  // Dynamic metric cards: Independent Driver Expense card takes value from driver-earnings API (total_earning)
  const cardsToShow = useMemo(() => {
    if (!dashboard?.cards) return [];
    return dashboard.cards.map((card) => {
      if (card.iconType === 'driver_expense' && driverEarningsData) {
        return {
          ...card,
          value: driverEarningsData.totalExpense,
          formattedValue: driverEarningsData.formattedTotalExpense,
        };
      }
      return card;
    });
  }, [dashboard?.cards, driverEarningsData]);

  // Pull to refresh handler
  const handleRefresh = async () => {
    await Promise.all([refetch(), refetchActiveShipments(), refetchDriverEarnings()]);
  };

  // Use activeShipments from the dedicated query if available, fallback to dashboard
  const shipmentsToShow = activeShipments ?? dashboard?.activeShipments ?? [];
  const isShipmentsLoading = isLoading || isActiveShipmentsLoading;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <ScreenHeader
        showMenu={true}
        onNotificationPress={() => navigation.navigate('Notifications')}
        onSearchPress={() => navigation.navigate('SearchDrivers')}
        userInitials={userInitials}
      />

      {/* Overall Dashboard Vertically Scrollable */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching || isActiveShipmentsFetching}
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

        {/* 1. HORIZONTAL METRIC CARDS ROW (Transporter Persona Only) */}
        <View style={styles.horizontalCardsSection}>
          {isLoading ? (
            <FlatList
              horizontal
              data={[1, 2, 3, 4, 5]}
              keyExtractor={(item) => `skeleton-${item}`}
              showsHorizontalScrollIndicator={false}
              renderItem={({ index }) => (
                <TransporterMetricCardSkeleton
                  isFirst={index === 0}
                  isLast={index === 4}
                />
              )}
            />
          ) : (
            <FlatList
              horizontal
              data={cardsToShow}
              keyExtractor={(item) => item.key}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <TransporterMetricCard
                  card={item}
                  isFirst={index === 0}
                  isLast={index === (cardsToShow.length ?? 0) - 1}
                  onPress={
                    item.iconType === 'driver_expense'
                      ? () => handleDriverExpenseCardPress(item.key)
                      : undefined
                  }
                />
              )}
            />
          )}
        </View>

        {/* 2. ACTIVE SHIPMENTS SECTION with This Month / Last Month toggle */}
        <View style={styles.paddedSection}>
          <ActiveShipmentsSection
            shipments={shipmentsToShow}
            isLoading={isShipmentsLoading}
            selectedPeriod={selectedShipmentPeriod}
            onPeriodChange={setSelectedShipmentPeriod}
            onShipmentPress={handleActiveShipmentPress}
          />
        </View>

        {/* 3. OPTIONAL: LOADS BY REGION */}
        {dashboard?.loadByRegion && dashboard.loadByRegion.length > 0 ? (
          <View style={styles.paddedSection}>
            <Text style={styles.sectionHeaderTitle}>Loads by Region</Text>
            <View style={styles.whiteCardContainer}>
              {dashboard.loadByRegion.map((regionItem, index) => {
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
                            { width: remainingWidth, backgroundColor: '#CBD5E1' },
                          ]}
                        />
                      ) : null}
                      <Text style={styles.regionCountText}>
                        {Math.round(regionItem.completed)}%
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* 4. OPTIONAL: RECENT LOADS */}
        {dashboard?.recentLoads && dashboard.recentLoads.length > 0 ? (
          <View style={styles.paddedSection}>
            <RecentLoadsSection
              loads={dashboard.recentLoads}
              isLoading={isLoading}
              onViewAll={handleViewAllShipments}
              onLoadPress={handleLoadPress}
              showCapacity
            />
          </View>
        ) : null}

        {/* 5. OPTIONAL: PAYMENTS / EARNINGS SUMMARY */}
        {dashboard?.paymentSummary && dashboard.paymentSummary.hasPaymentData ? (
          <View style={styles.paddedSection}>
            <PaymentsSection
              paymentSummary={dashboard.paymentSummary}
              isLoading={isLoading}
              paidLabel="Received Amount"
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Driver Expense Modal — opens when tapping the Driver Expense metric card */}
      <DriverExpenseModal
        visible={isDriverExpenseModalVisible}
        onClose={() => setIsDriverExpenseModalVisible(false)}
        data={driverEarningsData}
        isLoading={isDriverEarningsLoading}
        isError={isDriverEarningsError}
        error={driverEarningsError}
        onRetry={refetchDriverEarnings}
      />

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Dashboard Error"
        errorMessage={
          error?.message || 'Unable to load Transporter Dashboard. Please try again.'
        }
      />
    </SafeAreaView>
  );
};

export default TransporterDashboardScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    paddingBottom: mvs(36),
  },

  /* Dashboard Header Title Row */
  dashboardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ms(16),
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

  /* Horizontal Cards Section */
  horizontalCardsSection: {
    marginBottom: mvs(4),
  },

  /* Padded Section for standard-width components */
  paddedSection: {
    paddingHorizontal: ms(16),
  },

  /* Additional Sections */
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginTop: mvs(16),
    marginBottom: mvs(10),
  },
  whiteCardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    gap: mvs(12),
  },
  regionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  regionName: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
    flex: 1,
  },
  regionBarGraphic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  barSegment: {
    height: mvs(8),
    borderRadius: ms(4),
  },
  regionCountText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
    minWidth: ms(34),
    textAlign: 'right',
  },
});
