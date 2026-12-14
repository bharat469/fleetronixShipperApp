import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  StatusBar,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ms, mvs, formatErrorMessage } from '../../helpers';
import ShipmentsHeader from '../../components/shipments/ShipmentsHeader';
import ShipmentsTabs, { ShipmentTabKey } from '../../components/shipments/ShipmentsTabs';
import ShipmentsToolbar from '../../components/shipments/ShipmentsToolbar';
import ShipmentCard from '../../components/shipments/ShipmentCard';
import CompletedShipmentCard from '../../components/shipments/CompletedShipmentCard';
import PODShipmentCard from '../../components/shipments/PODShipmentCard';
import ShipmentCardSkeleton from '../../components/shipments/ShipmentCardSkeleton';
import ShipmentsEmptyState from '../../components/shipments/ShipmentsEmptyState';
import ShipmentsErrorState from '../../components/shipments/ShipmentsErrorState';
import ShipmentActionModal, { ShipmentModalActionType } from '../../components/shipments/ShipmentActionModal';
import ShipmentsFilterModal, { ShipmentsFilterState } from '../../components/shipments/ShipmentsFilterModal';
import PODViewerModal from '../../components/shipments/PODViewerModal';
import PODGalleryModal from '../../components/shipments/PODGalleryModal';
import PODActionModal from '../../components/shipments/PODActionModal';
import EwayDocumentsModal from '../../components/shipments/EwayDocumentsModal';
import { useActiveShipmentsQuery } from '../../hooks/shipments/useActiveShipmentsQuery';
import { useCompletedShipmentsQuery } from '../../hooks/shipments/useCompletedShipmentsQuery';
import { usePodShipmentsQuery } from '../../hooks/shipments/usePodShipmentsQuery';
import { usePODActionMutation } from '../../hooks/shipments/usePODActionMutation';
import { useShipmentsMapView } from '../../hooks/shipments/useShipmentsMapView';
import {
  ActiveShipmentCardViewModel,
  CompletedShipmentViewModel,
  PODAttachment,
} from '../../api/types/shipments';

import { MobileMapView } from '../../components/map/MobileMapView';
import { TripNotStartedBottomSheet } from '../../components/shipments/TripNotStartedBottomSheet';
import { useNavigation } from '@react-navigation/native';
import { AfterAuthNavigationProp } from '../../navigation/types';
import { canReportBreakdown, canPlanHandover, canAccessDocuments } from '../../services/tripStatusGuard';
import { useUserRole } from '../../hooks/user/useUserRole';

export const ShipmentsScreen: React.FC = () => {
  const navigation = useNavigation<AfterAuthNavigationProp>();

  // Tab State (Active Shipments selected by default)
  const [activeTab, setActiveTab] = useState<ShipmentTabKey>('active');

  // Search Input State with 400ms debounce
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Filter & Sort State
  const [filters, setFilters] = useState<ShipmentsFilterState>({
    status: undefined,
    sortOrder: 'desc',
  });
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  // Active Shipment Action Modal State (Live Tracking, Report Breakdown, Plan Handover, Documents)
  const [selectedActiveShipment, setSelectedActiveShipment] = useState<ActiveShipmentCardViewModel | null>(null);
  const [modalActionType, setModalActionType] = useState<ShipmentModalActionType>(null);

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

  // POD Viewer & Gallery State
  const [isViewerVisible, setIsViewerVisible] = useState(false);
  const [viewerDocuments, setViewerDocuments] = useState<PODAttachment[]>([]);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);

  const [isGalleryVisible, setIsGalleryVisible] = useState(false);
  const [galleryDocuments, setGalleryDocuments] = useState<PODAttachment[]>([]);

  // POD Action Confirmation Modal State
  const [podActionModal, setPodActionModal] = useState<{
    visible: boolean;
    actionType: 'approve' | 'reject' | null;
    shipment: CompletedShipmentViewModel | null;
    initialRemark?: string;
  }>({
    visible: false,
    actionType: null,
    shipment: null,
    initialRemark: '',
  });

  const podActionMutation = usePODActionMutation();

  // E-way Bill / eBay Files Modal State for Completed & Active Shipments
  const [ewayModalShipment, setEwayModalShipment] = useState<CompletedShipmentViewModel | ActiveShipmentCardViewModel | any | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 1. TanStack Query for Active Shipments:
  // GET /api/shipments/active?page=1&per_page=10&sort_order=desc
  const {
    data: rawActiveShipments,
    isLoading: isActiveLoading,
    isFetching: isActiveFetching,
    isError: isActiveError,
    error: activeError,
    refetch: refetchActive,
  } = useActiveShipmentsQuery({
    page: 1,
    per_page: 10,
    sort_order: filters.sortOrder || 'desc',
    search: debouncedSearch || undefined,
    enabled: activeTab === 'active',
  });

  // 2. TanStack Query for Completed Shipments:
  // GET /api/shipments/completed?page=1&per_page=10&sort_order=desc
  const {
    data: completedData,
    isLoading: isCompletedLoading,
    isFetching: isCompletedFetching,
    isError: isCompletedError,
    error: completedError,
    refetch: refetchCompleted,
  } = useCompletedShipmentsQuery({
    page: 1,
    per_page: 10,
    sort_order: filters.sortOrder || 'desc',
    search: debouncedSearch || undefined,
    enabled: activeTab === 'completed',
  });

  // 3. TanStack Query for Proof of Delivery (POD) Shipments:
  // GET /api/shipments/pod?page=1&per_page=10&sort_order=desc
  const {
    data: podData,
    isLoading: isPodLoading,
    isFetching: isPodFetching,
    isError: isPodError,
    error: podError,
    refetch: refetchPod,
  } = usePodShipmentsQuery({
    page: 1,
    per_page: 10,
    sort_order: filters.sortOrder || 'desc',
    search: debouncedSearch || undefined,
    enabled: activeTab === 'pod',
  });

  // 4. TanStack Query for Map View Shipments:
  // GET /api/shipments/map-view?page=1&per_page=20
  const {
    data: mapShipmentsData,
    isLoading: isMapLoading,
    isFetching: isMapFetching,
    isError: isMapError,
    error: mapError,
    refetch: refetchMapView,
  } = useShipmentsMapView(1, 20, {
    enabled: activeTab === 'map_view',
  });

  // Client-side filtering for Active Shipments
  const filteredActiveShipments = useMemo(() => {
    if (!rawActiveShipments || !Array.isArray(rawActiveShipments)) return [];

    let list = rawActiveShipments as unknown as ActiveShipmentCardViewModel[];

    if (filters.status) {
      const target = filters.status.toLowerCase();
      if (target === 'sos') {
        list = list.filter((item) => item.isSos);
      } else {
        list = list.filter((item) => item.status.toLowerCase().includes(target));
      }
    }

    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (item) =>
          item.lrNumber.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q) ||
          item.destination.toLowerCase().includes(q) ||
          (item.driver?.name && item.driver.name.toLowerCase().includes(q)) ||
          (item.vehicle?.number && item.vehicle.number.toLowerCase().includes(q)) ||
          (item.shipper?.company && item.shipper.company.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q))
      );
    }

    return list;
  }, [rawActiveShipments, filters.status, debouncedSearch]);

  // Client-side filtering for Completed Shipments
  const filteredCompletedShipments = useMemo<CompletedShipmentViewModel[]>(() => {
    if (!completedData || !Array.isArray(completedData)) return [];

    let list = completedData;

    if (filters.status) {
      const target = filters.status.toLowerCase();
      list = list.filter((item: CompletedShipmentViewModel) =>
        (item.status && item.status.toLowerCase().includes(target)) ||
        (item.delayText && item.delayText.toLowerCase().includes(target))
      );
    }

    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (item: CompletedShipmentViewModel) =>
          item.lrNumber.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q) ||
          item.destination.toLowerCase().includes(q) ||
          (item.driver?.name && item.driver.name.toLowerCase().includes(q)) ||
          (item.driver?.phone && item.driver.phone.toLowerCase().includes(q)) ||
          (item.vehicle?.number && item.vehicle.number.toLowerCase().includes(q)) ||
          (item.shipper?.company && item.shipper.company.toLowerCase().includes(q)) ||
          (item.load?.material && item.load.material.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q))
      );
    }

    return list;
  }, [completedData, filters.status, debouncedSearch]);

  // Client-side filtering for POD Shipments
  const filteredPodShipments = useMemo<CompletedShipmentViewModel[]>(() => {
    if (!podData || !Array.isArray(podData)) return [];

    let list = podData;

    if (filters.status) {
      const target = filters.status.toLowerCase();
      list = list.filter((item: CompletedShipmentViewModel) =>
        (item.status && item.status.toLowerCase().includes(target)) ||
        (item.delayText && item.delayText.toLowerCase().includes(target))
      );
    }

    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (item: CompletedShipmentViewModel) =>
          item.lrNumber.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q) ||
          item.destination.toLowerCase().includes(q) ||
          (item.driver?.name && item.driver.name.toLowerCase().includes(q)) ||
          (item.driver?.phone && item.driver.phone.toLowerCase().includes(q)) ||
          (item.vehicle?.number && item.vehicle.number.toLowerCase().includes(q)) ||
          (item.shipper?.company && item.shipper.company.toLowerCase().includes(q)) ||
          (item.load?.material && item.load.material.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q))
      );
    }

    return list;
  }, [podData, filters.status, debouncedSearch]);

  // Tab change handler
  const handleTabChange = useCallback((tab: ShipmentTabKey) => {
    setActiveTab(tab);
  }, []);

  // Card Action Handlers for Active Shipments
  const handleLiveTracking = useCallback((shipment: ActiveShipmentCardViewModel) => {
    setSelectedActiveShipment(shipment);
    setActiveTab('map_view');
  }, []);

  const role = useUserRole();
  const isShipper = role === 'shipper';

  const handleReportBreakdown = useCallback((shipment: ActiveShipmentCardViewModel) => {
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

    setSelectedActiveShipment(shipment);
    setModalActionType('breakdown');
  }, [isShipper]);

  const handlePlanHandover = useCallback((shipment: ActiveShipmentCardViewModel) => {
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

    setSelectedActiveShipment(shipment);
    setModalActionType('handover');
  }, [isShipper]);

  const handleDocuments = useCallback((shipment: ActiveShipmentCardViewModel) => {
    const check = canAccessDocuments(shipment);

    if (!check.allowed) {
      setRestrictionSheet({
        visible: true,
        title: check.title,
        message: check.message,
      });
      return;
    }

    setEwayModalShipment(shipment as any);
  }, []);

  const handleBreakdownSubmit = useCallback((shipmentId: string, notes: string) => {
    Alert.alert(
      'Breakdown Alert Reported',
      `Vehicle breakdown for consignment ${shipmentId} has been logged:\n\n"${notes}"\n\nDispatch team has been notified.`
    );
  }, []);

  const handleHandoverSubmit = useCallback(
    (shipmentId: string, details: { newVehicle?: string; reason: string }) => {
      Alert.alert(
        'Handover Initiated',
        `Consignment ${shipmentId} handover planned.\n${details.newVehicle ? `Assigned Vehicle: ${details.newVehicle}\n` : ''
        }Reason: ${details.reason}`
      );
    },
    []
  );

  // Completed Shipment Card Handlers
  const handleCallDriver = useCallback((phone?: string, name?: string) => {
    if (!phone) {
      Alert.alert('Contact Driver', `Phone number is not available for ${name || 'the driver'}.`);
      return;
    }
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert('Call Error', `Unable to make a call to ${phone}.`);
    });
  }, []);

  const handleReportCompleted = useCallback((shipment: CompletedShipmentViewModel) => {
    Alert.alert(
      'Report Shipment Issue',
      `Issue for consignment ${shipment.lrNumber || shipment.id}:\n\nWould you like to file a ticket with Fleetronix support?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Report',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Report Logged', `Report for ${shipment.lrNumber} has been logged with support.`);
          },
        },
      ]
    );
  }, []);

  const handleFeedbackCompleted = useCallback(
    (shipment: CompletedShipmentViewModel) => {
      const isMongoId = (val?: any): boolean =>
        typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

      const rawObj = (shipment.raw || {}) as any;
      const rawDriverObj =
        typeof rawObj.driver === 'object' && rawObj.driver !== null
          ? rawObj.driver
          : null;
      const rawTripObj =
        typeof rawObj.trip === 'object' && rawObj.trip !== null
          ? rawObj.trip
          : null;

      // MongoDB Load ID (e.g. "6a7b1bc74fa1326d7151ca83") for endpoint /ratings/loads/{loadId}/transporter-feedback
      const loadId = String(
        (isMongoId(rawObj.load_id) ? rawObj.load_id : undefined) ||
        (isMongoId(shipment.loadId) ? shipment.loadId : undefined) ||
        (isMongoId(rawObj._id) ? rawObj._id : undefined) ||
        (isMongoId(shipment.rawId) ? shipment.rawId : undefined) ||
        (isMongoId(shipment.id) ? shipment.id : undefined) ||
        rawObj.load_id ||
        shipment.loadId ||
        '6a7b1bc74fa1326d7151ca83'
      );

      const fallbackDriverId = String(
        rawObj.driver_id ||
        rawDriverObj?._id ||
        rawDriverObj?.id ||
        (typeof rawObj.driver === 'string' && isMongoId(rawObj.driver) ? rawObj.driver : undefined) ||
        '6a5dc8a5569c4b6fa1fcc9fc'
      );

      // Extract MongoDB trip_id (e.g. "6abca11a6a8fdd30a448ebd9"), never 'TRIP...' string
      const subTrip = Array.isArray(rawObj.sub_trips) && rawObj.sub_trips.length > 0 ? rawObj.sub_trips[0] : null;
      const tripId = String(
        (subTrip?.trip_id && !String(subTrip.trip_id).startsWith('TRIP') ? subTrip.trip_id : undefined) ||
        (rawObj.trip_id && !String(rawObj.trip_id).startsWith('TRIP') ? rawObj.trip_id : undefined) ||
        (isMongoId(rawObj._id) ? rawObj._id : undefined) ||
        (isMongoId(shipment.rawId) ? shipment.rawId : undefined) ||
        (isMongoId(rawTripObj?._id) ? rawTripObj._id : undefined) ||
        (isMongoId(rawTripObj?.id) ? rawTripObj.id : undefined) ||
        (isMongoId(shipment.tripId) ? shipment.tripId : undefined) ||
        (isMongoId(shipment.id) ? shipment.id : undefined) ||
        '6abca11a6a8fdd30a448ebd9'
      );

      const mappedDrivers = [
        {
          driver_id: fallbackDriverId,
          driver_name:
            subTrip?.driver_name ||
            rawObj.driver_name ||
            (shipment.driver.name !== 'Not assigned' ? shipment.driver.name : 'Ajay Sharma'),
          vehicle_number:
            subTrip?.vehicle_registration_no ||
            rawObj.vehicle_registration_no ||
            (shipment.vehicle.number !== 'Not assigned' ? shipment.vehicle.number : 'HR05DJ1200'),
          trip_id: tripId,
        },
      ];

      navigation.navigate('Feedback', {
        loadId,
        shipmentId: shipment.id,
        lrNumber: shipment.lrNumber,
        shipperName: shipment.shipper?.company || shipment.shipper?.contactName,
        companyName: shipment.transporter?.name,
        drivers: mappedDrivers,
        initialRating: shipment.rating,
      });
    },
    [navigation]
  );

  const handleOpenDoc = useCallback((shipment: CompletedShipmentViewModel | ActiveShipmentCardViewModel, docIndex: number) => {
    const docs =
      (shipment.podDocuments && shipment.podDocuments.length > 0)
        ? shipment.podDocuments
        : (shipment.documents && shipment.documents.length > 0)
        ? shipment.documents
        : [];
    setViewerDocuments(docs);
    setViewerInitialIndex(docIndex);
    setIsViewerVisible(true);
  }, []);

  const handleOpenGallery = useCallback((shipment: CompletedShipmentViewModel | ActiveShipmentCardViewModel) => {
    const docs =
      (shipment.podDocuments && shipment.podDocuments.length > 0)
        ? shipment.podDocuments
        : (shipment.documents && shipment.documents.length > 0)
        ? shipment.documents
        : [];
    setGalleryDocuments(docs);
    setIsGalleryVisible(true);
  }, []);

  const handleOpenEwayDocuments = useCallback((shipment: CompletedShipmentViewModel) => {
    setEwayModalShipment(shipment);
  }, []);

  // POD Action Handlers
  const handlePodApprove = useCallback((shipment: CompletedShipmentViewModel, remark?: string) => {
    setPodActionModal({
      visible: true,
      actionType: 'approve',
      shipment,
      initialRemark: remark || '',
    });
  }, []);

  const handlePodReject = useCallback((shipment: CompletedShipmentViewModel, remark?: string) => {
    setPodActionModal({
      visible: true,
      actionType: 'reject',
      shipment,
      initialRemark: remark || '',
    });
  }, []);

  const handlePodConfirmAction = useCallback(
    async (action: 'approve' | 'reject', remark?: string) => {
      const shipment = podActionModal.shipment;
      if (!shipment) return;

      const shipmentId =
        shipment.rawId ||
        (shipment.raw?._id as string) ||
        (shipment.raw?.id as string) ||
        shipment.id;

      if (!shipmentId) {
        Alert.alert('Error', 'Unable to determine valid shipment ID for this action.');
        return;
      }

      try {
        await podActionMutation.mutateAsync({
          shipmentId,
          action,
          remark: remark || undefined,
        });

        setPodActionModal((prev) => ({ ...prev, visible: false }));
        Alert.alert(
          'Success',
          action === 'approve'
            ? `POD for load ${shipment.loadId || shipment.lrNumber} has been approved successfully.`
            : `POD for load ${shipment.loadId || shipment.lrNumber} has been rejected.`
        );
      } catch (err: any) {
        Alert.alert(
          'Action Failed',
          formatErrorMessage(err, 'Unable to update POD status. Please check your connection and try again.')
        );
      }
    },
    [podActionModal.shipment, podActionMutation]
  );

  const isFilterActive = Boolean(filters.status || filters.sortOrder === 'asc');

  // Determine current active tab states
  const isActiveTab = activeTab === 'active';
  const isCompletedTab = activeTab === 'completed';
  const isPodTab = activeTab === 'pod';
  const isMapViewTab = activeTab === 'map_view';

  const isCurrentLoading = isActiveTab
    ? isActiveLoading
    : isCompletedTab
      ? isCompletedLoading
      : isPodTab
        ? isPodLoading
        : isMapViewTab
          ? isMapLoading
          : false;

  const isCurrentFetching = isActiveTab
    ? isActiveFetching
    : isCompletedTab
      ? isCompletedFetching
      : isPodTab
        ? isPodFetching
        : isMapViewTab
          ? isMapFetching
          : false;

  const isCurrentError = isActiveTab
    ? isActiveError
    : isCompletedTab
      ? isCompletedError
      : isPodTab
        ? isPodError
        : isMapViewTab
          ? isMapError
          : false;

  const currentError = isActiveTab
    ? activeError
    : isCompletedTab
      ? completedError
      : isPodTab
        ? podError
        : isMapViewTab
          ? mapError
          : null;

  const handleRefresh = useCallback(() => {
    if (isActiveTab) return refetchActive();
    if (isCompletedTab) return refetchCompleted();
    if (isPodTab) return refetchPod();
    if (isMapViewTab) return refetchMapView();
  }, [isActiveTab, isCompletedTab, isPodTab, isMapViewTab, refetchActive, refetchCompleted, refetchPod, refetchMapView]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ShipmentsHeader
        onNotificationPress={() => navigation.navigate('Notifications')}
        onSearchPress={() => navigation.navigate('SearchDrivers')}
      />

      {/* 2. Screen Title & Horizontally Scrollable Tabs */}
      <ShipmentsTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* 3. Search and Filter Row */}
      <ShipmentsToolbar
        searchText={searchInput}
        onSearchChange={setSearchInput}
        onFilterPress={() => setIsFilterModalVisible(true)}
        onSortPress={() => {
          setFilters((prev) => ({
            ...prev,
            sortOrder: prev.sortOrder === 'desc' ? 'asc' : 'desc',
          }));
        }}
        sortOrder={filters.sortOrder}
        isFilterActive={isFilterActive}
      />

      {/* 4. Main Content Area */}
      <View style={styles.content}>
        {isMapViewTab ? (
          /* Mobile Map View Tab */
          <MobileMapView
            shipments={
              (mapShipmentsData && mapShipmentsData.length > 0)
                ? (mapShipmentsData as any)
                : filteredActiveShipments.length > 0
                  ? filteredActiveShipments
                  : (rawActiveShipments as any) || []
            }
            initialSelectedShipmentId={selectedActiveShipment?.id}
            onReportBreakdown={handleReportBreakdown}
            onPlanHandover={handlePlanHandover}
            onDocuments={handleDocuments}
          />
        ) : isCurrentLoading ? (
          // Initial Loading Skeleton
          <View style={styles.skeletonList}>
            <ShipmentCardSkeleton />
            <ShipmentCardSkeleton />
          </View>
          ) : isCurrentError ? (
            // Error State with Retry
            <ShipmentsErrorState
              errorMessage={currentError?.message || 'Unable to connect to the shipments server.'}
              onRetry={() => handleRefresh()}
            />
          ) : isPodTab ? (
            // Proof of Delivery (POD) Shipments FlatList
            <FlatList
              data={filteredPodShipments}
              keyExtractor={(item, index) => (item.id ? `${item.id}-${index}` : `pod-shipment-${index}`)}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isCurrentFetching && !isCurrentLoading}
                  onRefresh={() => {
                    void handleRefresh();
                  }}
                  colors={['#DC2626']}
                  tintColor="#DC2626"
                />
              }
              renderItem={({ item }) => (
                <PODShipmentCard
                  shipment={item}
                  onApprove={handlePodApprove}
                  onReject={handlePodReject}
                  onOpenDoc={handleOpenDoc}
                  onCall={handleCallDriver}
                  partyRole={isShipper ? 'transporter' : 'shipper'}
                />
              )}
              ListEmptyComponent={
                <ShipmentsEmptyState
                  onRefresh={() => handleRefresh()}
                  message="No proofs of delivery available"
                />
              }
            />
          ) : isCompletedTab ? (
            // Completed Shipments FlatList
            <FlatList
              data={filteredCompletedShipments}
              keyExtractor={(item, index) => (item.id ? `${item.id}-${index}` : `completed-shipment-${index}`)}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isCurrentFetching && !isCurrentLoading}
                  onRefresh={() => {
                    void handleRefresh();
                  }}
                  colors={['#DC2626']}
                  tintColor="#DC2626"
                />
              }
              renderItem={({ item }) => (
                <CompletedShipmentCard
                  shipment={item}
                  onOpenDoc={handleOpenDoc}
                  onOpenGallery={handleOpenGallery}
                  onCall={handleCallDriver}
                  onDocuments={handleOpenEwayDocuments}
                  onFeedback={handleFeedbackCompleted}
                  // Completed tab: no Proof of Delivery or Documents; Feedback only for shippers
                  showProofOfDelivery={false}
                  showDocuments={false}
                  showFeedback={isShipper}
                />
              )}
              ListEmptyComponent={
                <ShipmentsEmptyState
                  onRefresh={() => handleRefresh()}
                  message="No completed shipments found"
                />
              }
            />
          ) : (
            // Active Shipments FlatList
                    <FlatList
                      data={filteredActiveShipments}
                      keyExtractor={(item, index) => (item.id ? `${item.id}-${index}` : `active-shipment-${index}`)}
                      contentContainerStyle={styles.listContent}
                      showsVerticalScrollIndicator={false}
                      refreshControl={
                        <RefreshControl
                          refreshing={isCurrentFetching && !isCurrentLoading}
                          onRefresh={() => {
                            void handleRefresh();
                          }}
                          colors={['#DC2626']}
                          tintColor="#DC2626"
                        />
                      }
                      renderItem={({ item }) => (
                        <ShipmentCard
                          shipment={item}
                          onLiveTracking={handleLiveTracking}
                          onReportBreakdown={handleReportBreakdown}
                          onPlanHandover={handlePlanHandover}
                          onDocuments={handleDocuments}
                          onOpenDoc={handleOpenDoc}
                          onOpenGallery={handleOpenGallery}
                          // Active tab: no Proof of Delivery / Documents
                          showProofOfDelivery={false}
                          showDocuments={false}
                        />
                      )}
            ListEmptyComponent={
              <ShipmentsEmptyState
                onRefresh={() => handleRefresh()}
                message="No active shipments found"
              />
            }
          />
        )}
      </View>

      {/* 5. Trip-Status Restriction Bottom Sheet */}
      <TripNotStartedBottomSheet
        visible={restrictionSheet.visible}
        title={restrictionSheet.title}
        message={restrictionSheet.message}
        onClose={() => setRestrictionSheet((prev) => ({ ...prev, visible: false }))}
      />

      {/* 6. POD Single / Multi Attachment Viewer Modal */}
      <PODViewerModal
        visible={isViewerVisible}
        documents={viewerDocuments}
        initialIndex={viewerInitialIndex}
        onClose={() => setIsViewerVisible(false)}
      />

      {/* 7. POD Gallery Grid Modal */}
      <PODGalleryModal
        visible={isGalleryVisible}
        documents={galleryDocuments}
        onClose={() => setIsGalleryVisible(false)}
        onSelectDocument={(index) => {
          setIsGalleryVisible(false);
          setViewerDocuments(galleryDocuments);
          setViewerInitialIndex(index);
          setIsViewerVisible(true);
        }}
      />

      {/* 8. Active Shipment Action Modal (Breakdown, Handover, Documents) */}
      <ShipmentActionModal
        visible={modalActionType !== null}
        actionType={modalActionType}
        shipment={selectedActiveShipment}
        onClose={() => setModalActionType(null)}
        onSubmitBreakdown={handleBreakdownSubmit}
        onSubmitHandover={handleHandoverSubmit}
      />

      {/* 9. Filter & Sort Modal */}
      <ShipmentsFilterModal
        visible={isFilterModalVisible}
        filters={filters}
        onClose={() => setIsFilterModalVisible(false)}
        onApply={(newFilters) => setFilters(newFilters)}
      />

      {/* 10. POD Action (Approve / Reject) Confirmation Modal */}
      <PODActionModal
        visible={podActionModal.visible}
        actionType={podActionModal.actionType}
        loadId={
          podActionModal.shipment?.loadId ||
          podActionModal.shipment?.lrNumber ||
          podActionModal.shipment?.id ||
          'Shipment'
        }
        initialRemark={podActionModal.initialRemark}
        isPending={podActionMutation.isPending}
        onClose={() => setPodActionModal((prev) => ({ ...prev, visible: false }))}
        onConfirm={handlePodConfirmAction}
      />

      {/* 11. E-way Bill / eBay Files Modal for Completed Shipments */}
      <EwayDocumentsModal
        visible={ewayModalShipment !== null}
        shipment={ewayModalShipment}
        onClose={() => setEwayModalShipment(null)}
        onViewDocument={(doc, index, allDocs) => {
          setViewerDocuments(allDocs);
          setViewerInitialIndex(index);
          setIsViewerVisible(true);
        }}
      />
    </SafeAreaView>
  );
};

export default ShipmentsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  skeletonList: {
    padding: ms(16),
  },
  listContent: {
    padding: ms(16),
    paddingBottom: mvs(84),
  },
});
