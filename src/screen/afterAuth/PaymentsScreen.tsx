import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  formatErrorMessage,
} from '../../helpers';
import ShipmentsHeader from '../../components/shipments/ShipmentsHeader';
import ShipmentsToolbar from '../../components/shipments/ShipmentsToolbar';
import PaymentCard from '../../components/payments/PaymentCard';
import PaymentCardSkeleton from '../../components/payments/PaymentCardSkeleton';
import PaymentsEmptyState from '../../components/payments/PaymentsEmptyState';
import PaymentsErrorState from '../../components/payments/PaymentsErrorState';
import PaymentsFilterModal, {
  PaymentsFilterState,
} from '../../components/payments/PaymentsFilterModal';
import { usePaymentHistory, PAYMENT_HISTORY_QUERY_KEY } from '../../hooks/payments/usePaymentHistory';
import { useQueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { useUserRole } from '../../hooks/user/useUserRole';
import { PaymentCardViewModel } from '../../api/types/payments';

export const PaymentsScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  // State
  const [searchText, setSearchText] = useState<string>('');
  const [filterModalVisible, setFilterModalVisible] = useState<boolean>(false);
  const [filters, setFilters] = useState<PaymentsFilterState>({
    status: undefined,
    paymentMode: undefined,
    sortOrder: 'desc',
    sortBy: 'date',
  });

  // Query Hook
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = usePaymentHistory({
    page: 1,
    per_page: 10,
    search: searchText.trim() || undefined,
    status: filters.status,
    payment_mode: filters.paymentMode,
    sort_order: filters.sortOrder,
    sort_by: filters.sortBy,
  });

  const rawPayments = data?.payments || [];

  // Filtered & Sorted Payments (Client-side refinement + Server-side integration)
  const displayedPayments = useMemo(() => {
    let list = [...rawPayments];

    // Client-side search matching load number, shipper, organization, mode
    if (searchText.trim().length > 0) {
      const q = searchText.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.loadNumber.toLowerCase().includes(q) ||
          p.shipperName.toLowerCase().includes(q) ||
          p.organizationName.toLowerCase().includes(q) ||
          p.paymentMode.toLowerCase().includes(q) ||
          p.formattedAmount.toLowerCase().includes(q)
      );
    }

    // Client-side status filter if specified
    if (filters.status) {
      const st = filters.status.toLowerCase();
      list = list.filter((p) => p.status.toLowerCase() === st || p.statusType === st);
    }

    // Client-side mode filter if specified
    if (filters.paymentMode) {
      const pm = filters.paymentMode.toLowerCase();
      list = list.filter((p) => p.paymentMode.toLowerCase() === pm);
    }

    // Sorting
    if (filters.sortBy === 'amount') {
      list.sort((a, b) => (filters.sortOrder === 'asc' ? a.amount - b.amount : b.amount - a.amount));
    }

    return list;
  }, [rawPayments, searchText, filters]);

  const isFilterActive = Boolean(
    filters.status ||
    filters.paymentMode ||
    filters.sortOrder === 'asc' ||
    filters.sortBy === 'amount'
  );

  const handleAddNewPayment = useCallback(() => {
    navigation.navigate('AddPayment');
  }, [navigation]);

  // Transporter approves a payment the shipper initiated: POST /loads/{load_id}/approve-payment
  const role = useUserRole();
  const queryClient = useQueryClient();
  const [approvingPaymentId, setApprovingPaymentId] = useState<string | null>(null);

  const handleApprovePayment = useCallback(
    (payment: PaymentCardViewModel) => {
      const loadId = payment.loadId || payment.raw?.load_id;
      const paymentId = payment.raw?.payment_id || payment.raw?._id;
      if (!loadId || !paymentId) {
        Alert.alert('Approve Payment', 'This payment is missing its load or payment reference.');
        return;
      }
      Alert.alert(
        'Approve Payment',
        `Approve ${payment.formattedAmount} from ${payment.shipperName} for load ${payment.loadNumber}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Approve',
            onPress: async () => {
              setApprovingPaymentId(payment.id);
              try {
                // POST /loads/{load_id}/confirm-payment { payment_id, status: "success" }
                await loadsApi.confirmPayment(String(loadId), String(paymentId), 'success');
                // Reload GET /loads/payment_history?page=1&per_page=10 so the status updates
                await refetch();
                queryClient.invalidateQueries({ queryKey: [PAYMENT_HISTORY_QUERY_KEY] });
                queryClient.invalidateQueries({ queryKey: ['loads'] });
                Alert.alert('Payment Approved', 'The payment has been approved.');
              } catch (err: any) {
                Alert.alert('Approval Failed', formatErrorMessage(err, 'Could not approve the payment. Please retry.'));
              } finally {
                setApprovingPaymentId(null);
              }
            },
          },
        ]
      );
    },
    [queryClient, refetch]
  );

  const handlePaymentCardPress = useCallback(
    (payment: PaymentCardViewModel) => {
      // If load exists, navigate to AddPayment pre-filled with this load
      if (payment.loadId || payment.loadNumber) {
        navigation.navigate('AddPayment', {
          loadId: payment.loadId,
          loadNumber: payment.loadNumber,
        });
      }
    },
    [navigation]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ShipmentsHeader
          onNotificationPress={() => navigation.navigate('Notifications')}
          onSearchPress={() => navigation.navigate('SearchDrivers')}
        />

        {/* 2. Title Row: Payments on Left + Add New Button on Right */}
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Payments</Text>

          <TouchableOpacity
            style={styles.addNewButton}
            activeOpacity={0.85}
            onPress={handleAddNewPayment}
            accessibilityLabel="Add New Payment"
          >
            <Text style={styles.addNewButtonText}>+ Add New</Text>
          </TouchableOpacity>
        </View>

        {/* 3. Search and Filter Toolbar */}
        <ShipmentsToolbar
          searchText={searchText}
          onSearchChange={setSearchText}
          onFilterPress={() => setFilterModalVisible(true)}
          onSortPress={() => setFilterModalVisible(true)}
          isFilterActive={isFilterActive}
        />

        {/* 4. Payment History List */}
        <View style={styles.contentContainer}>
          {isLoading && !isFetching ? (
            <View style={styles.skeletonContainer}>
              <PaymentCardSkeleton />
              <PaymentCardSkeleton />
              <PaymentCardSkeleton />
              <PaymentCardSkeleton />
            </View>
          ) : isError ? (
            <PaymentsErrorState
              errorMessage={
                error?.message || 'Unable to connect to payment history service.'
              }
              onRetry={() => refetch()}
            />
          ) : (
            <FlatList
              data={displayedPayments}
              keyExtractor={(item, index) => `${item.id}-${index}`}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl
                  refreshing={isFetching && !isLoading}
                  onRefresh={() => {
                    void refetch();
                  }}
                  colors={['#DC2626']}
                  tintColor="#DC2626"
                />
              }
              renderItem={({ item }) => (
                <PaymentCard
                  payment={item}
                  onPress={handlePaymentCardPress}
                  onApprove={role === 'transporter' ? handleApprovePayment : undefined}
                  isApproving={approvingPaymentId === item.id}
                />
              )}
              ListEmptyComponent={
                <PaymentsEmptyState
                  onRefresh={() => refetch()}
                  message={
                    searchText.trim().length > 0 || isFilterActive
                      ? 'No matching payment records found'
                      : 'No payment records available'
                  }
                />
              }
            />
          )}
        </View>

        {/* 5. Filter & Sort Modal */}
        <PaymentsFilterModal
          visible={filterModalVisible}
          filters={filters}
          onClose={() => setFilterModalVisible(false)}
          onApply={setFilters}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default PaymentsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingTop: mvs(14),
    paddingBottom: mvs(8),
    backgroundColor: '#FFFFFF',
  },
  screenTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(21),
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  addNewButton: {
    backgroundColor: '#CA1C24', // Brand red matching screenshot
    paddingHorizontal: ms(16),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 3,
  },
  addNewButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  contentContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  skeletonContainer: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(12),
  },
  listContent: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(12),
    paddingBottom: mvs(100), // clearance for bottom tab navigation pill
  },
});
