import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { AfterAuthParamList } from '../../navigation/types';
import { FontFamily, ms, mvs, rf, BackArrowIcon, Colors } from '../../helpers';
import { MobileMapView } from '../../components/map/MobileMapView';
import { TripNotStartedBottomSheet } from '../../components/shipments/TripNotStartedBottomSheet';
import { ShipmentActionModal, ShipmentModalActionType } from '../../components/shipments/ShipmentActionModal';
import { useShipmentsMapView } from '../../hooks/shipments/useShipmentsMapView';
import { canReportBreakdown, canPlanHandover, canAccessDocuments, getTripTrackingMode } from '../../services/tripStatusGuard';
import { ActiveShipmentCardViewModel } from '../../api/types/shipments';
import { useUserRole } from '../../hooks/user/useUserRole';

type ShipmentTrackingRouteProp = RouteProp<AfterAuthParamList, 'ShipmentTracking'>;

export const ShipmentTrackingScreen: React.FC = () => {
  const role = useUserRole();
  const isShipper = role === 'shipper';
  const route = useRoute<ShipmentTrackingRouteProp>();
  const navigation = useNavigation();

  const { shipmentId, shipment: initialShipment } = route.params || {};

  // Pagination state
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Fetch Map View Shipments query via TanStack Query: GET /api/shipments/map-view?page=1&per_page=10
  const {
    data: mapShipments,
    isPending,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useShipmentsMapView(page, perPage);

  const activeShipments = (mapShipments || []) as unknown as ActiveShipmentCardViewModel[];

  // Combine initial shipment if not present in active list
  const allShipments = useMemo(() => {
    if (!initialShipment) return activeShipments;
    const exists = activeShipments.some((s) => s.id === initialShipment.id);
    if (!exists) return [initialShipment, ...activeShipments];
    return activeShipments;
  }, [initialShipment, activeShipments]);

  // Active selected shipment for header and details
  const [selectedShipmentState, setSelectedShipmentState] = useState<
    ActiveShipmentCardViewModel | any | null
  >(null);

  const currentSelectedShipment = useMemo(() => {
    if (selectedShipmentState) return selectedShipmentState;
    if (initialShipment) return initialShipment;
    if (shipmentId && allShipments.length > 0) {
      return allShipments.find((s) => s.id === shipmentId) || allShipments[0];
    }
    return allShipments[0] || null;
  }, [selectedShipmentState, initialShipment, shipmentId, allShipments]);

  // Trip-Status Restriction Bottom Sheet State
  const [restrictionSheet, setRestrictionSheet] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({
    visible: false,
    title: 'Trip Not Started',
    message: '',
  });

  // Action modal state
  const [modalActionType, setModalActionType] = useState<ShipmentModalActionType>(null);
  const [selectedActionShipment, setSelectedActionShipment] = useState<ActiveShipmentCardViewModel | null>(null);

  // Guarded breakdown action
  const handleReportBreakdown = useCallback((shipment: any) => {
    if (isShipper) return;
    const check = canReportBreakdown(shipment);
    if (!check.allowed) {
      setRestrictionSheet({
        visible: true,
        title: check.title,
        message: check.message,
      });
      return;
    }
    setSelectedActionShipment(shipment);
    setModalActionType('breakdown');
  }, [isShipper]);

  // Guarded handover action
  const handlePlanHandover = useCallback((shipment: any) => {
    if (isShipper) return;
    const check = canPlanHandover(shipment);
    if (!check.allowed) {
      setRestrictionSheet({
        visible: true,
        title: check.title,
        message: check.message,
      });
      return;
    }
    setSelectedActionShipment(shipment);
    setModalActionType('handover');
  }, [isShipper]);

  // Guarded documents action
  const handleDocuments = useCallback((shipment: any) => {
    const check = canAccessDocuments(shipment);
    if (!check.allowed) {
      setRestrictionSheet({
        visible: true,
        title: check.title,
        message: check.message,
      });
      return;
    }
    setSelectedActionShipment(shipment);
    setModalActionType('documents');
  }, []);

  // Tracking status mode calculation for header badge
  const activeTripMode = getTripTrackingMode(currentSelectedShipment);
  const activeTripIdentifier =
    currentSelectedShipment?.lrNumber || currentSelectedShipment?.id || '';

  const isInitialLoading = (isLoading || isPending) && allShipments.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* 1. Header: Back Button, Title, Trip ID, and Status Badge */}
      <View style={styles.header}>
        <View style={styles.headerLeftRow}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <BackArrowIcon width={ms(18)} height={mvs(18)} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitlesCol}>
            <Text style={styles.headerMainTitle}>Map View</Text>
            {activeTripIdentifier ? (
              <Text style={styles.headerSubId} numberOfLines={1}>
                {activeTripIdentifier}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Right Status Badge */}
        {currentSelectedShipment ? (
          <View
            style={[
              styles.headerBadge,
              activeTripMode.isAwaitingStart
                ? styles.badgeAwaiting
                : activeTripMode.mode === 'live'
                ? styles.badgeLive
                : styles.badgeCompleted,
            ]}
          >
            {activeTripMode.mode === 'live' ? <View style={styles.liveDot} /> : null}
            <Text
              style={[
                styles.headerBadgeText,
                activeTripMode.isAwaitingStart
                  ? styles.badgeTextAwaiting
                  : activeTripMode.mode === 'live'
                  ? styles.badgeTextLive
                  : styles.badgeTextCompleted,
              ]}
              numberOfLines={1}
            >
              {activeTripMode.isAwaitingStart ? 'Awaiting Trip Start' : activeTripMode.statusLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 2. Main Content: Map / Loading / Error / Empty State */}
      <View style={styles.mapContainer}>
        {isInitialLoading ? (
          <View style={styles.centerStateContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.stateTitle}>Loading Shipments Map...</Text>
            <Text style={styles.stateSubtitle}>Fetching active routes and coordinates</Text>
          </View>
        ) : isError && allShipments.length === 0 ? (
          <View style={styles.centerStateContainer}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.stateTitle}>Failed to Load Map</Text>
            <Text style={styles.stateSubtitle}>
              {error?.message || 'Unable to connect to the shipments server.'}
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              activeOpacity={0.8}
              onPress={() => refetch()}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : allShipments.length === 0 ? (
          <View style={styles.centerStateContainer}>
            <Text style={styles.emptyIcon}>🚚</Text>
            <Text style={styles.stateTitle}>No Active Shipments</Text>
            <Text style={styles.stateSubtitle}>There are currently no active shipments on the map.</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              activeOpacity={0.8}
              onPress={() => refetch()}
            >
              <Text style={styles.retryBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <MobileMapView
              shipments={allShipments}
              initialSelectedShipmentId={shipmentId || initialShipment?.id}
              onSelectShipment={(shipment) => setSelectedShipmentState(shipment)}
              onReportBreakdown={handleReportBreakdown}
              onPlanHandover={handlePlanHandover}
              onDocuments={handleDocuments}
            />

            {/* Refreshing Floating Indicator */}
            {isFetching && !isInitialLoading ? (
              <View style={styles.fetchingPill}>
                <ActivityIndicator size="small" color="#2563EB" />
                <Text style={styles.fetchingText}>Updating...</Text>
              </View>
            ) : null}
          </>
        )}
      </View>

      {/* 3. Trip-Status Restriction Bottom Sheet */}
      <TripNotStartedBottomSheet
        visible={restrictionSheet.visible}
        title={restrictionSheet.title}
        message={restrictionSheet.message}
        onClose={() => setRestrictionSheet((prev) => ({ ...prev, visible: false }))}
      />

      {/* 4. Action Modal for Started Trips */}
      <ShipmentActionModal
        visible={modalActionType !== null}
        actionType={modalActionType}
        shipment={selectedActionShipment}
        onClose={() => setModalActionType(null)}
        onSubmitBreakdown={(id, notes) => {
          Alert.alert(
            'Breakdown Alert Reported',
            `Vehicle breakdown for consignment ${id} logged:\n\n"${notes}"`
          );
        }}
        onSubmitHandover={(id, details) => {
          Alert.alert(
            'Handover Initiated',
            `Consignment ${id} handover planned.\n${
              details.newVehicle ? `New Vehicle: ${details.newVehicle}\n` : ''
            }Reason: "${details.reason}"`
          );
        }}
      />
    </SafeAreaView>
  );
};

export default ShipmentTrackingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: mvs(52),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    zIndex: 10,
  },
  headerLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  backBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitlesCol: {
    justifyContent: 'center',
  },
  headerMainTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  headerSubId: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(1),
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3.5),
    borderRadius: ms(12),
    maxWidth: ms(140),
  },
  badgeAwaiting: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  badgeLive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  badgeCompleted: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  liveDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#10B981',
  },
  headerBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
  },
  badgeTextAwaiting: {
    color: '#D97706',
  },
  badgeTextLive: {
    color: '#059669',
  },
  badgeTextCompleted: {
    color: '#475569',
  },
  mapContainer: {
    flex: 1,
  },
  centerStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(24),
    backgroundColor: '#F8FAFC',
  },
  errorIcon: {
    fontSize: rf(36),
    marginBottom: mvs(10),
  },
  emptyIcon: {
    fontSize: rf(36),
    marginBottom: mvs(10),
  },
  stateTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    marginBottom: mvs(4),
    textAlign: 'center',
  },
  stateSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    marginBottom: mvs(16),
  },
  retryBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(10),
    borderRadius: ms(8),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  fetchingPill: {
    position: 'absolute',
    top: mvs(70),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 30,
  },
  fetchingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#2563EB',
  },
});
