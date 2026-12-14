import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  RefreshControl,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  DateRangePreset,
  ChatBubbleIcon,
  MessageBotIcon,
  formatErrorMessage,
} from '../../helpers';
import ScreenHeader from '../../components/loadRequest/ScreenHeader';
import LoadsHeaderTabs from '../../components/loads/LoadsHeaderTabs';
import LoadsSearchBar from '../../components/loads/LoadsSearchBar';
import LoadsFilterBar from '../../components/loads/LoadsFilterBar';
import LoadCard from '../../components/loads/LoadCard';
import LoadCardSkeleton from '../../components/loads/LoadCardSkeleton';
import LoadsEmptyState from '../../components/loads/LoadsEmptyState';
import LoadsErrorState from '../../components/loads/LoadsErrorState';
import DateRangeModal from '../../components/loads/DateRangeModal';
import FilterModal from '../../components/loads/FilterModal';
import FloatingMessageBot from '../../components/chat/FloatingMessageBot';
import loadsApi from '../../api/loadsApi';
import { usePersonaLoads } from '../../hooks/loads/useLoadsQueries';
import { getPublicQuoteState } from '../../services/loads/browseLoadsMapper';
import { useAppSelector } from '../../store';
import { useApproveLoadPayment } from '../../hooks/loads/useApproveLoadPayment';
import { useUserRole } from '../../hooks/user/useUserRole';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useChatUnreadCount } from '../../hooks/chat/useLoadsOverview';
import {
  LoadTabKey,
  LoadCardViewModel,
  LoadsFilterState,
} from '../../types/loads/browseLoads';

export const LoadsScreen: React.FC = () => {
  // Redux: Persona Detection (Shipper or Transporter)
  const persona = useUserRole();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();

  // Dynamic Chat unread message count for floating Messages button
  const chatUnreadCount = useChatUnreadCount();

  // Tab State
  const [activeTab, setActiveTab] = useState<LoadTabKey>('public');

  // Server-side Search State (Instant input text + Debounced query)
  const [searchInputText, setSearchInputText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Server-side Date Filter State
  const [datePreset, setDatePreset] = useState<DateRangePreset>('all_time');
  const [fromDate, setFromDate] = useState<string | undefined>(undefined);
  const [toDate, setToDate] = useState<string | undefined>(undefined);

  // Server-side Additional Filters State
  const [appliedFilters, setAppliedFilters] = useState<LoadsFilterState>({});

  // Modals Visibility
  const [isDateModalVisible, setIsDateModalVisible] = useState(false);
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  // Pagination State
  const [page, setPage] = useState(1);
  const perPage = 20;
  const [accumulatedLoads, setAccumulatedLoads] = useState<LoadCardViewModel[]>([]);
  const [hasMore, setHasMore] = useState(true);

  // Action Loading State (tracks which load item is performing approve, reject, or approve-payment)
  const [actionLoading, setActionLoading] = useState<{
    id: string;
    action: 'approve' | 'reject' | 'approvePayment' | 'approveLoad';
  } | null>(null);

  // User Profile for Header Initials
  const { data: userProfile } = useUserProfileQuery();
  const userInitials = useMemo(() => {
    if (userProfile?.first_name && userProfile?.last_name) {
      return `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase();
    }
    if (userProfile?.first_name) {
      return userProfile.first_name.slice(0, 2).toUpperCase();
    }
    return persona === 'shipper' ? 'SH' : 'TR';
  }, [userProfile, persona]);

  // Debounce search input by 400ms to prevent redundant API calls
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInputText.trim());
      setPage(1);
    }, 400);

    return () => {
      clearTimeout(handler);
    };
  }, [searchInputText]);

  // Persona-aware TanStack Query hook
  const {
    data: fetchedData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = usePersonaLoads({
    tab: activeTab,
    persona,
    page,
    perPage,
    search: debouncedSearch,
    fromDate,
    toDate,
    filters: appliedFilters,
  });

  // Accumulate loads across pages without appending duplicates
  useEffect(() => {
    if (fetchedData) {
      if (page === 1) {
        setAccumulatedLoads(fetchedData);
        setHasMore(fetchedData.length >= perPage);
      } else {
        setAccumulatedLoads((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const newUnique = fetchedData.filter((item) => !existingIds.has(item.id));
          return [...prev, ...newUnique];
        });
        setHasMore(fetchedData.length >= perPage);
      }
    }
  }, [fetchedData, page, perPage]);

  // Has Active Filters
  const hasActiveFilters = useMemo(() => {
    return Boolean(
      appliedFilters.vehicleType ||
        appliedFilters.material ||
        appliedFilters.status
    );
  }, [appliedFilters]);

  // Is Search or Filters Active
  const isSearchOrFilterActive = useMemo(() => {
    return Boolean(
      debouncedSearch.length > 0 ||
        datePreset !== 'all_time' ||
        fromDate ||
        toDate ||
        hasActiveFilters
    );
  }, [debouncedSearch, datePreset, fromDate, toDate, hasActiveFilters]);

  // Tab change resets pagination and accumulator
  const handleTabChange = useCallback((newTab: LoadTabKey) => {
    setActiveTab(newTab);
    setPage(1);
    setAccumulatedLoads([]);
    setHasMore(true);
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchInputText(text);
  }, []);

  const handleApplyDateRange = useCallback(
    (preset: DateRangePreset, newFrom?: string, newTo?: string) => {
      setDatePreset(preset);
      setFromDate(newFrom);
      setToDate(newTo);
      setPage(1);
      setAccumulatedLoads([]);
      setHasMore(true);
    },
    []
  );

  const handleApplyFilters = useCallback((filters: LoadsFilterState) => {
    setAppliedFilters(filters);
    setPage(1);
    setAccumulatedLoads([]);
    setHasMore(true);
  }, []);

  const handleClearAll = useCallback(() => {
    setSearchInputText('');
    setDebouncedSearch('');
    setDatePreset('all_time');
    setFromDate(undefined);
    setToDate(undefined);
    setAppliedFilters({});
    setPage(1);
    setAccumulatedLoads([]);
    setHasMore(true);
  }, []);

  const handleLoadPress = (item: LoadCardViewModel) => {
    Alert.alert(
      `Load ${item.loadNumber}`,
      `Party: ${item.companyName}\nRoute: ${item.origin} → ${item.destination}\nStatus: ${item.status}\nDistance: ${item.distance}\nMaterial: ${item.material}\nVehicle: ${item.vehicleType}\nPayload: ${item.weight}`
    );
  };

  // Open existing Load Chat
  const handleChatPress = useCallback((item: LoadCardViewModel) => {
    const rawItem = item.raw as any;
    const load_id =
      rawItem?.load_id ||
      item.load_id ||
      item.loadId ||
      rawItem?.loadId ||
      item.loadNumber ||
      rawItem?.load_number ||
      rawItem?._id ||
      item.id;
    const quoteId =
      rawItem?.quote_id ||
      item.quoteId ||
      rawItem?.quoteId ||
      rawItem?.latest_quote?._id ||
      rawItem?.quote?._id ||
      undefined;

    const quoteData =
      rawItem?.quote_data ||
      rawItem?.quote ||
      rawItem?.latest_quote ||
      (item.quotedAmount != null
        ? {
            fleet_rent: item.quotedAmount,
            toll: 0,
            driver: 0,
            taxes: 0,
            total: item.quotedAmount,
            quote_id: quoteId,
            quote_number: rawItem?.quote_number || rawItem?.quoteNumber,
          }
        : undefined);

    // Transporter "Load Requested" items come from GET /loads/quote-requests/received, where the
    // item's own _id is the quote-request id the chat must answer
    // (POST /loads/quote-requests/{request_id}/respond).
    const quoteRequestId =
      item.requestId ||
      rawItem?.quote_request_id ||
      rawItem?.request_id ||
      (persona === 'transporter' && activeTab === 'requested' ? rawItem?._id : undefined) ||
      quoteId;

    navigation.navigate('LoadChat', {
      loadId: String(load_id),
      load_id: String(load_id),
      quoteId: quoteId ? String(quoteId) : undefined,
      quote_id: quoteId ? String(quoteId) : undefined,
      quote_data: quoteData,
      quoteData: quoteData,
      quoteRequestId,
      quote_request_id: quoteRequestId,
      quotedAmount: item.quotedAmount,
      quoteStatus: item.quoteStatus,
      companyName: item.transporter_company_name || item.companyName,
      loadNumber: item.loadNumber,
      origin: item.origin,
      destination: item.destination,
      distance: item.distance,
      originDate: item.originDate,
      destinationDate: item.destinationDate,
      vehicleType: item.vehicleType,
      weight: item.weight,
      status: item.status,
      material: item.material,
      allowChatWithoutQuotes: persona === 'shipper' && activeTab === 'requested',
      shipperCompanyName: persona === 'transporter' ? item.shipperCompanyName : undefined,
      shipperContactName: persona === 'transporter' ? item.shipperContactName : undefined,
    });
  }, [navigation, persona, activeTab]);

  // Send Quote Action (navigates directly to LoadChat with dynamic load_id and quote_id)
  const handleSendQuotePress = useCallback((item: LoadCardViewModel) => {
    handleChatPress(item);
  }, [handleChatPress]);

  const currentUserId = useAppSelector((state) => state.auth.user?.user_id);

  // Transporter Loads Requested, accepted quote: Approve → POST /loads/{load_id}/approve-payment
  const { mutateAsync: approveLoadPayment } = useApproveLoadPayment();
  const handleApproveLoad = useCallback(
    async (item: LoadCardViewModel) => {
      const loadId = String(item.load_id || item.loadId || item.id);
      setActionLoading({ id: item.id, action: 'approveLoad' });
      try {
        await approveLoadPayment(loadId);
        Alert.alert('Approved', 'The load has been approved.');
      } catch (err: any) {
        Alert.alert('Approval Failed', formatErrorMessage(err, 'Could not approve. Please retry.'));
      } finally {
        setActionLoading(null);
      }
    },
    [approveLoadPayment]
  );

  // Approve Quote Action
  const handleApproveQuote = useCallback(async (item: LoadCardViewModel) => {
    const loadId = String(item.load_id || item.loadId || item.id);
    const quoteId = item.quoteId || (item.raw as any)?.quote_id;
    if (!quoteId) {
      Alert.alert('Notice', 'No quote identifier found to approve.');
      return;
    }

    setActionLoading({ id: item.id, action: 'approve' });
    try {
      await loadsApi.respondToQuote(loadId, {
        quote_id: String(quoteId),
        action: 'accept',
      });
      Alert.alert('Quote Approved', 'The quote has been approved.');
      queryClient.invalidateQueries({ queryKey: ['loads'] });
    } catch (err: any) {
      Alert.alert('Approval Failed', formatErrorMessage(err, 'Could not approve quote. Please retry.'));
    } finally {
      setActionLoading(null);
    }
  }, [queryClient]);

  // Reject Quote Action
  const handleRejectQuote = useCallback((item: LoadCardViewModel) => {
    const loadId = String(item.load_id || item.loadId || item.id);
    const quoteId = item.quoteId || (item.raw as any)?.quote_id;
    if (!quoteId) {
      Alert.alert('Notice', 'No quote identifier found to reject.');
      return;
    }

    Alert.alert('Reject Quote', 'Are you sure you want to reject this quote?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          setActionLoading({ id: item.id, action: 'reject' });
          try {
            await loadsApi.respondToQuote(loadId, {
              quote_id: String(quoteId),
              action: 'reject',
            });
            Alert.alert('Quote Rejected', 'The quote has been rejected.');
            queryClient.invalidateQueries({ queryKey: ['loads'] });
          } catch (err: any) {
            Alert.alert('Rejection Failed', formatErrorMessage(err, 'Could not reject quote. Please retry.'));
          } finally {
            setActionLoading(null);
          }
        },
      },
    ]);
  }, [queryClient]);

  // Approve Payment Action: POST /api/loads/{load_id}/approve-payment
  const handleApprovePayment = useCallback(async (item: LoadCardViewModel) => {
    const loadId = String(item.load_id || item.loadId || item.id);
    if (!loadId) {
      Alert.alert('Notice', 'No load ID found for payment approval.');
      return;
    }

    Alert.alert('Approve Payment', 'Are you sure you want to approve payment for this load?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Approve',
        onPress: async () => {
          setActionLoading({ id: item.id, action: 'approvePayment' });
          try {
            await loadsApi.approvePayment(loadId);
            Alert.alert('Payment Approved', 'The payment has been approved successfully.');
            queryClient.invalidateQueries({ queryKey: ['loads'] });
          } catch (err: any) {
            Alert.alert('Payment Approval Failed', formatErrorMessage(err, 'Could not approve payment. Please retry.'));
          } finally {
            setActionLoading(null);
          }
        },
      },
    ]);
  }, [queryClient]);

  const handleEndReached = () => {
    // Request next page when user scrolls to bottom
    if (!isFetching && hasMore && accumulatedLoads.length >= perPage) {
      setPage((prev) => prev + 1);
    }
  };

  // Trip Assignment Action (navigates to TripAssignment screen with dynamic load_id)
  const handleTripAssignmentPress = useCallback(
    (item: LoadCardViewModel) => {
      const rawItem = item.raw as any;
      const loadId =
        rawItem?._id ||
        rawItem?.id ||
        item.load_id ||
        rawItem?.load_id ||
        item.loadId ||
        item.id;

      navigation.navigate('TripAssignment', {
        loadId: String(loadId),
        load: rawItem || item,
      });
    },
    [navigation]
  );

  // Shipper: Pay Now → review & agree to the freight contract → payment flow
  const handlePayNowPress = useCallback(
    (item: LoadCardViewModel) => {
      const rawItem = item.raw as any;
      const loadId =
        rawItem?._id || rawItem?.id || item.load_id || rawItem?.load_id || item.loadId || item.id;
      navigation.navigate('FreightAgreement', {
        loadId: String(loadId),
        load: rawItem || item,
      });
    },
    [navigation]
  );

  const handleCancelTripPress = useCallback((item: LoadCardViewModel) => {
    Alert.alert(
      'Cancel Trip',
      `Are you sure you want to cancel trip assignment for Load #${item.loadNumber}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Trip Cancelled', 'Trip assignment request has been cancelled.');
          },
        },
      ]
    );
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: LoadCardViewModel }) => {
      const isCurrentItemLoading = actionLoading?.id === item.id;
      return (
        <LoadCard
          item={item}
          isLoadRequest={activeTab === 'requested'}
          showShipperDetails={persona === 'transporter' && activeTab === 'requested'}
          onPress={handleLoadPress}
          onChatPress={handleChatPress}
          onSendQuotePress={handleSendQuotePress}
          onApproveQuote={handleApproveQuote}
          onRejectQuote={handleRejectQuote}
          onApprovePayment={handleApprovePayment}
          onApproveLoad={
            persona === 'transporter' && (activeTab === 'requested' || activeTab === 'public')
              ? handleApproveLoad
              : undefined
          }
          showSendMessageOnAccepted={persona === 'transporter' && activeTab === 'accepted'}
          publicQuoteState={
            persona === 'transporter' && activeTab === 'public'
              ? getPublicQuoteState(item, currentUserId)
              : undefined
          }
          isApprovingLoad={isCurrentItemLoading && actionLoading?.action === 'approveLoad'}
          // No Trip Assignment from the Public Listing tab (only on Accepted loads); the shipper's
          // Loads Requested cards get neither Pay Now nor Trip Assignment
          onTripAssignmentPress={
            activeTab === 'public' || (persona === 'shipper' && activeTab === 'requested')
              ? undefined
              : handleTripAssignmentPress
          }
          onPayNowPress={persona === 'shipper' && activeTab !== 'requested' ? handlePayNowPress : undefined}
          onCancelTripPress={handleCancelTripPress}
          isApproving={isCurrentItemLoading && actionLoading?.action === 'approve'}
          isRejecting={isCurrentItemLoading && actionLoading?.action === 'reject'}
          isApprovingPayment={
            isCurrentItemLoading && actionLoading?.action === 'approvePayment'
          }
        />
      );
    },
    [
      activeTab,
      actionLoading,
      handleChatPress,
      handleSendQuotePress,
      handleApproveQuote,
      handleRejectQuote,
      handleApprovePayment,
      handleApproveLoad,
      currentUserId,
      handleTripAssignmentPress,
      handlePayNowPress,
      persona,
      handleCancelTripPress,
    ]
  );

  const keyExtractor = useCallback(
    (item: LoadCardViewModel, index: number) => (item.id ? `${item.id}-${index}` : `load-${index}`),
    []
  );

  // Pagination Footer Loading
  const renderListFooter = () => {
    if (isFetching && page > 1) {
      return (
        <View style={styles.paginationLoadingContainer}>
          <ActivityIndicator size="small" color="#DC2626" />
          <Text style={styles.paginationLoadingText}>Loading more loads...</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* 1. Shared Header */}
      <ScreenHeader
        showMenu={persona === 'transporter'}
        onNotificationPress={() => navigation.navigate('Notifications')}
        onSearchPress={() => navigation.navigate('SearchDrivers')}
        userInitials={userInitials}
      />

      {/* 2. Screen Title: Open Load Requests */}
      <View style={styles.titleContainer}>
        <Text style={styles.screenTitle}>Open Load Requests</Text>
      </View>

      {/* 3. Status Tabs (Public Listing | Loads Requested | Accepted | Rejected) */}
      <LoadsHeaderTabs activeTab={activeTab} onSelectTab={handleTabChange} />

      {/* 4. Professional Search Bar (Debounced server-side query) */}
      <LoadsSearchBar
        value={searchInputText}
        onChangeDebounced={handleSearchChange}
        isSearching={isFetching && !isLoading && page === 1}
      />

      {/* 5. Date Range Selector & Filter Button */}
      <LoadsFilterBar
        fromDate={fromDate}
        toDate={toDate}
        onDatePress={() => setIsDateModalVisible(true)}
        onFilterPress={() => setIsFilterModalVisible(true)}
        hasActiveFilters={hasActiveFilters}
      />

      {/* 6. Dynamic Load Cards List: immediate skeleton loader, never flashes empty screen */}
      {(isLoading || isFetching) && accumulatedLoads.length === 0 && !isError ? (
        <View style={styles.listContent}>
          <LoadCardSkeleton />
          <LoadCardSkeleton />
          <LoadCardSkeleton />
        </View>
      ) : isError && accumulatedLoads.length === 0 ? (
        <LoadsErrorState
          errorMessage={error?.message}
          onRetry={() => {
            setPage(1);
            refetch();
          }}
        />
      ) : (
        <FlatList
          data={accumulatedLoads}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={renderListFooter}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && accumulatedLoads.length > 0 && page === 1}
              onRefresh={async () => {
                setPage(1);
                await refetch();
              }}
              colors={['#DC2626']}
              tintColor="#DC2626"
            />
          }
          ListEmptyComponent={
            !isLoading && !isFetching && accumulatedLoads.length === 0 && !isError ? (
              <LoadsEmptyState
                isFiltered={isSearchOrFilterActive}
                onClearFilters={handleClearAll}
              />
            ) : undefined
          }
        />
      )}

      {/* 7. Floating Bottom Messages Button */}
      <FloatingMessageBot />

      {/* Date Range Modal */}
      <DateRangeModal
        visible={isDateModalVisible}
        onClose={() => setIsDateModalVisible(false)}
        selectedPreset={datePreset}
        fromDate={fromDate}
        toDate={toDate}
        onApply={handleApplyDateRange}
      />

      {/* Filters Modal */}
      <FilterModal
        visible={isFilterModalVisible}
        onClose={() => setIsFilterModalVisible(false)}
        filters={appliedFilters}
        onApply={handleApplyFilters}
      />
    </SafeAreaView>
  );
};

export const TransporterLoadsScreen = LoadsScreen;
export const ShipperLoadsScreen = LoadsScreen;

export default LoadsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  titleContainer: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(14),
    paddingBottom: mvs(8),
    backgroundColor: '#FFFFFF',
  },
  screenTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  listContent: {
    paddingBottom: mvs(80),
  },
  paginationLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(16),
    gap: ms(8),
  },
  paginationLoadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
  },

  /* Floating Bottom Messages Button */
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
  },
  floatingMessagesText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
  floatingMessagesBadge: {
    minWidth: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(4),
    marginLeft: ms(2),
  },
  floatingMessagesBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
  },
});
