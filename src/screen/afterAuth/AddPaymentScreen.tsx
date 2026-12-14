import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  FlatList,
  Platform,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  ChevronDownIcon,
  RedCrossIcon,
  RightArrowIcon,
  SearchIcon,
  DocumentIcon,
  PdfIcon,
  EyeIcon,
  getCapacityUnitLabel,
  formatErrorMessage,
} from '../../helpers';
import ShipmentsHeader from '../../components/shipments/ShipmentsHeader';
import ImagePickerBottomSheet from '../../components/ImagePickerBottomSheet';
import DocumentPreviewModal from '../../components/shipments/DocumentPreviewModal';
import {
  openCamera,
  openGallery,
  openDocumentPicker,
  ImagePickerResult,
} from '../../helpers/imagePickerHelper';
import { fileToBlob, PickedFileInfo } from '../../helpers/blobHelper';
import {
  useLoadIdList,
  useSelectedLoadDetails,
  useInitiatePaymentMutation,
  useUpdateDetentionChargeMutation,
} from '../../hooks/payments/useAddPayment';
import { usePaymentHistory } from '../../hooks/payments/usePaymentHistory';
import { LoadIdListItem } from '../../api/types/payments';
import { AfterAuthParamList } from '../../navigation/types';

type AddPaymentRouteProp = RouteProp<AfterAuthParamList, any>;

const PAYMENT_MODES = [
  { id: 'upi', label: 'UPI' },
  { id: 'bank_transfer', label: 'Bank Transfer (NEFT/RTGS)' },
  { id: 'cash', label: 'Cash' },
  { id: 'cheque', label: 'Cheque' },
];

const DETENTION_TYPES = [
  { id: 'per_day', label: 'Per Day' },
  { id: 'fixed', label: 'Fixed' },
  { id: 'per_hour', label: 'Per Hour' },
];

export const AddPaymentScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<AddPaymentRouteProp>();
  const insets = useSafeAreaInsets();

  const routeLoadId = route.params?.loadId;
  const routeLoadNumber = route.params?.loadNumber;

  // Selected Load State
  const [selectedLoadItem, setSelectedLoadItem] = useState<LoadIdListItem | null>(null);
  const [isLoadPickerVisible, setIsLoadPickerVisible] = useState(false);
  const [loadSearchQuery, setLoadSearchQuery] = useState('');

  // Form State: Detention Charge
  const [detentionAmount, setDetentionAmount] = useState('');
  const [selectedDetentionType, setSelectedDetentionType] = useState('per_day');
  const [isDetentionPickerVisible, setIsDetentionPickerVisible] = useState(false);

  // Form State: Record Payment
  const [selectedPaymentMode, setSelectedPaymentMode] = useState('upi');
  const [isPaymentModePickerVisible, setIsPaymentModePickerVisible] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [attachedScreenshot, setAttachedScreenshot] = useState<PickedFileInfo | null>(null);
  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PickedFileInfo | null>(null);

  // 1. TanStack Query: Fetch Load ID List
  const {
    data: loadIdList = [],
    isLoading: isLoadListLoading,
    isError: isLoadListError,
    refetch: refetchLoadList,
  } = useLoadIdList();

  // Auto-select load if passed via route params or if list loads
  useEffect(() => {
    if (loadIdList && loadIdList.length > 0 && !selectedLoadItem) {
      if (routeLoadId) {
        const found = loadIdList.find(
          (item) =>
            item._id === routeLoadId ||
            item.load_id === routeLoadId ||
            item.id === routeLoadId ||
            item.load_number === routeLoadNumber
        );
        if (found) {
          setSelectedLoadItem(found);
          return;
        }
      }
      // If no route param, select the first load by default to populate details
      setSelectedLoadItem(loadIdList[0]);
    }
  }, [loadIdList, routeLoadId, routeLoadNumber, selectedLoadItem]);

  // Derived selected Load ID string
  const activeLoadId = useMemo(() => {
    if (!selectedLoadItem) return '';
    return (
      selectedLoadItem._id ||
      selectedLoadItem.load_id ||
      selectedLoadItem.id ||
      selectedLoadItem.load_number ||
      ''
    );
  }, [selectedLoadItem]);

  // 2. TanStack Query: Fetch Details only when a load is selected
  const {
    data: loadDetails,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    refetch: refetchDetails,
  } = useSelectedLoadDetails(activeLoadId);

  // 3. TanStack Query: Fetch Payment History from API
  const {
    data: paymentHistoryData,
    isLoading: isHistoryLoading,
    refetch: refetchPaymentHistory,
  } = usePaymentHistory({
    per_page: 50,
  });

  // 4. TanStack Mutations
  const initiatePaymentMutation = useInitiatePaymentMutation();
  const detentionMutation = useUpdateDetentionChargeMutation();

  // Filtered load list for picker modal
  const filteredLoads = useMemo(() => {
    if (!loadSearchQuery.trim()) return loadIdList;
    const q = loadSearchQuery.toLowerCase().trim();
    return loadIdList.filter((item) => {
      const num = (item.load_number || item.load_no || item.reference_number || '').toLowerCase();
      const id = (item._id || item.load_id || item.id || '').toLowerCase();
      const comp = (item.company_name || item.shipper_name || '').toLowerCase();
      return num.includes(q) || id.includes(q) || comp.includes(q);
    });
  }, [loadIdList, loadSearchQuery]);

  // Parse dynamic data from loaded load details response and payment history API
  // Parse dynamic data from loaded load details response and payment history API
  const detailsData = useMemo(() => {
    const raw: any = loadDetails || {};
    const nestedData: any = (raw && typeof raw === 'object' && raw.data) ? raw.data : {};
    const nestedLoad: any = (raw && raw.load) || (nestedData && nestedData.load) || {};
    const nestedQuote: any = (raw && raw.quote) || (nestedData && nestedData.quote) || (raw && raw.quotes && raw.quotes[0]) || (nestedData && nestedData.quotes && nestedData.quotes[0]) || {};
    const nestedTrip: any = (raw && raw.trip) || (nestedData && nestedData.trip) || {};
    const selected: any = selectedLoadItem || {};

    const findField = (keys: string[]): any => {
      const candidates = [raw, nestedData, nestedLoad, nestedQuote, nestedTrip, selected];
      for (const candidate of candidates) {
        if (!candidate || typeof candidate !== 'object') continue;
        for (const k of keys) {
          if (candidate[k] !== undefined && candidate[k] !== null && candidate[k] !== '') {
            return candidate[k];
          }
        }
      }
      return undefined;
    };

    const org =
      findField([
        'shipper_company_name',
        'company_name',
        'organization_name',
        'org_name',
        'shipper_name',
        'company',
      ]) || 'Maersk Pvt Ltd';

    const loadNum =
      findField([
        'load_number',
        'load_no',
        'reference_number',
        'load_id',
        '_id',
        'id',
      ]) || '';

    const sourceCity = findField(['source_city', 'source', 'origin_city', 'origin', 'from_city']);
    const sourceState = findField(['source_state', 'origin_state', 'from_state']);
    const origin = [sourceCity, sourceState].filter(Boolean).join(', ') || 'Kanpur, Uttar Pradesh';

    const destCity = findField(['destination_city', 'destination', 'to_city', 'dest_city']);
    const destState = findField(['destination_state', 'to_state', 'dest_state']);
    const destination = [destCity, destState].filter(Boolean).join(', ') || 'Aligarh, Uttar Pradesh';

    const rawDate = findField(['created_at', 'date', 'pickup_date', 'source_datetime', 'pickup_datetime']);
    const dateFormatted = rawDate
      ? new Date(rawDate).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      : '27 Jul 2026, 05:30 AM';

    const kms = findField(['distance_km', 'kms_driven', 'total_distance_km', 'distance']) || 301.14;

    const rawUnit = findField(['weight_unit', 'unit', 'load_unit', 'capacity_unit']) ?? 'KG';
    const unit = getCapacityUnitLabel(rawUnit);
    const loadWeight = findField(['weight', 'max_payload', 'total_load_quantity', 'total_load', 'quantity']) || 100;
    const loadText = `${loadWeight} ${unit}`;

    const material =
      findField([
        'type_of_material',
        'material_type_name',
        'material_type',
        'material',
        'goods_type',
      ]) || 'Automobiles';

    const vehicle =
      findField([
        'vehicle_type_name',
        'vehicle_type',
        'vehicle_category',
        'fleet_type',
        'truck_type',
      ]) || 'Bulker';

    // 1. Local payment history from load details response
    const localHistory = Array.isArray(raw.payment_history)
      ? raw.payment_history
      : Array.isArray(nestedData.payment_history)
      ? nestedData.payment_history
      : Array.isArray(raw.payments)
      ? raw.payments
      : Array.isArray(nestedData.payments)
      ? nestedData.payments
      : [];

    // 2. Matched payment items from Payment History API
    const matchedFromGlobalHistory = (paymentHistoryData?.payments || [])
      .filter((p) => {
        const pLoadId = p.loadId || p.raw?.load_id || p.raw?._id || '';
        const pLoadNum = p.loadNumber || p.raw?.load_number || p.raw?.load_no || p.raw?.reference_number || '';
        return (
          (activeLoadId && (pLoadId === activeLoadId || pLoadNum === activeLoadId)) ||
          (loadNum && (pLoadNum === loadNum || pLoadId === loadNum))
        );
      })
      .map((p) => ({
        _id: p.id,
        amount: p.amount,
        paid_amount: p.amount,
        payment_mode: p.paymentMode,
        mode: p.paymentMode,
        created_at: p.date || p.raw?.created_at || p.raw?.paid_at || p.raw?.date,
        paid_at: p.raw?.paid_at || p.raw?.created_at || p.date,
        date: p.date,
        status: p.status,
      }));

    // Merge and deduplicate by _id or transaction id
    const historyMap = new Map<string, any>();
    localHistory.forEach((item: any, idx: number) => {
      const key = item._id || item.id || item.transaction_id || `local-${idx}`;
      historyMap.set(key, item);
    });
    matchedFromGlobalHistory.forEach((item: any, idx: number) => {
      const key = item._id || item.id || `global-${idx}`;
      if (!historyMap.has(key)) {
        historyMap.set(key, item);
      }
    });

    const combinedHistoryItems = Array.from(historyMap.values());

    // 3. Payment breakdown. GET /loads/{id} returns the authoritative figures in payment_details
    // (Quoated_amount [sic], total_detention_charge, total_received_amount, remaining_amount).
    // The generic search below is only a fallback: it would otherwise hit quotes[0], the first
    // (not the accepted) quote, and its balance_amount (after-advance balance, not what is due).
    const paymentDetails: any = raw.payment_details || nestedData.payment_details || null;
    const pdValue = (keys: string[]): any => {
      if (!paymentDetails) return undefined;
      for (const k of keys) {
        const v = paymentDetails[k];
        if (v !== undefined && v !== null && v !== '') return v;
      }
      return undefined;
    };

    const rawQuoted = pdValue(['Quoated_amount', 'quoted_amount', 'quote_amount']) ?? findField([
      'total_amount',
      'quoted_amount',
      'quote_amount',
      'total_price',
      'total_cost',
      'price',
      'amount',
      'total_load_amount',
    ]);
    const quoted = rawQuoted !== undefined ? Number(String(rawQuoted).replace(/[^0-9.]/g, '')) || 0 : 0;

    const rawDetention = pdValue(['total_detention_charge', 'detention_charge']) ?? findField([
      'total_detention_charge',
      'detention_charge',
      'total_extra_charge',
      'detention_amount',
      'extra_charge',
      'detention',
    ]);
    const detention = rawDetention !== undefined ? Number(String(rawDetention).replace(/[^0-9.]/g, '')) || 0 : 0;

    const historyPaidSum = combinedHistoryItems.reduce((acc, item) => {
      const amt = Number(item.amount || item.paid_amount || item.amount_paid || 0);
      return acc + (isNaN(amt) ? 0 : amt);
    }, 0);

    const rawPaid = pdValue(['total_received_amount', 'amount_paid', 'paid_amount']) ?? findField([
      'total_received_amount',
      'amount_paid',
      'paid_amount',
      'total_paid',
      'total_paid_amount',
      'received_amount',
      'advance_paid',
    ]);
    const paidFromDetails = rawPaid !== undefined ? Number(String(rawPaid).replace(/[^0-9.]/g, '')) || 0 : 0;
    const paid = Math.max(paidFromDetails, historyPaidSum);

    const rawRemaining = pdValue(['remaining_amount']) ?? (paymentDetails ? undefined : findField([
      'remaining_amount',
      'pending_amount',
      'balance_amount',
      'remaining_balance',
      'due_amount',
      'unpaid_amount',
    ]));
    const remaining = rawRemaining !== undefined
      ? Number(String(rawRemaining).replace(/[^0-9.]/g, '')) || 0
      : Math.max(0, quoted + detention - paid);

    const upiId =
      findField([
        'upi_id',
        'transporter_upi',
        'payment_upi',
        'upi',
      ]) ||
      raw?.transporter?.upi_id ||
      nestedData?.transporter?.upi_id ||
      '9315151685@ptyes';

    return {
      org,
      loadNum: loadNum || 'LD20260724002',
      origin,
      destination,
      dateFormatted,
      kms: typeof kms === 'number' ? `${kms.toFixed(2)} km` : String(kms),
      loadText,
      material,
      vehicle,
      quoted,
      detention,
      paid,
      remaining,
      upiId,
      historyItems: combinedHistoryItems,
    };
  }, [loadDetails, selectedLoadItem, activeLoadId, paymentHistoryData]);

  // File picker handler
  const handleAddScreenshot = (result: ImagePickerResult) => {
    if (!result.success || !result.uri) {
      if (result.error && !result.isCancelled) {
        Alert.alert('File Selection Failed', result.error);
      }
      return;
    }

    const newFile: PickedFileInfo = {
      uri: result.uri,
      name: result.name || `payment_screenshot_${Date.now()}.jpg`,
      type: result.type || 'image/jpeg',
      size: result.size,
    };
    setAttachedScreenshot(newFile);
  };

  // Submit Detention Charge Mutation
  const handleAddDetentionCharge = async () => {
    if (!activeLoadId) {
      Alert.alert('Selection Error', 'Please select a load before adding a detention charge.');
      return;
    }

    const amountNum = Number(detentionAmount.trim());
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive numeric amount for detention charge.');
      return;
    }

    try {
      await detentionMutation.mutateAsync({
        load_id: activeLoadId,
        charge_type: selectedDetentionType,
        total_extra_charge: String(amountNum),
      });

      Alert.alert(
        'Detention Charge Added',
        `₹${amountNum} (${selectedDetentionType.replace('_', ' ')}) has been successfully updated.`
      );
      setDetentionAmount('');
      refetchDetails();
      refetchPaymentHistory();
    } catch (err: any) {
      const msg = formatErrorMessage(
        err,
        'Failed to update detention charge. Please try again.'
      );
      Alert.alert('Update Failed', msg);
    }
  };

  // Submit Record Payment (Add Pay) Mutation
  const handleAddPayment = async () => {
    if (!activeLoadId) {
      Alert.alert('Selection Error', 'Please select a load before initiating payment.');
      return;
    }

    const amountNum = Number(paymentAmount.trim());
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive numeric amount to record payment.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('amount', String(amountNum));
      formData.append('payment_type', 'advance');
      formData.append('payment_method', selectedPaymentMode);

      if (attachedScreenshot) {
        const multipartFile = await fileToBlob(attachedScreenshot);
        formData.append('screenshot', multipartFile as any);
        formData.append('document', multipartFile as any);
      }

      await initiatePaymentMutation.mutateAsync({
        loadId: activeLoadId,
        payload: formData,
      });

      Alert.alert(
        'Payment Recorded',
        `Payment of ₹${amountNum.toLocaleString('en-IN')} via ${selectedPaymentMode.toUpperCase()} has been initiated successfully.`
      );
      setPaymentAmount('');
      setAttachedScreenshot(null);
      refetchDetails();
      refetchPaymentHistory();
    } catch (err: any) {
      const msg = formatErrorMessage(
        err,
        'Failed to record payment. Please check details and try again.'
      );
      Alert.alert('Payment Error', msg);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 1. Top App Header */}
        <ShipmentsHeader
          onNotificationPress={() => navigation.navigate('Notifications')}
          onSearchPress={() => navigation.navigate('SearchDrivers')}
        />

        {/* 2. Subheader Bar: Back button + "Add Payment" */}
        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            accessibilityLabel="Go back"
          >
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <RightArrowIcon width={ms(18)} height={mvs(18)} color="#0F172A" />
            </View>
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Add Payment</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 3. Select Load Dropdown */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>Select Load</Text>
            <TouchableOpacity
              style={styles.dropdownBtn}
              activeOpacity={0.8}
              onPress={() => setIsLoadPickerVisible(true)}
            >
              <Text
                style={[
                  styles.dropdownBtnText,
                  !selectedLoadItem && styles.dropdownPlaceholder,
                ]}
                numberOfLines={1}
              >
                {selectedLoadItem
                  ? selectedLoadItem.load_number ||
                    selectedLoadItem.load_no ||
                    selectedLoadItem.reference_number ||
                    selectedLoadItem._id ||
                    'Selected Load'
                  : isLoadListLoading
                  ? 'Loading loads...'
                  : 'Select load from list...'}
              </Text>
              <ChevronDownIcon width={ms(18)} height={mvs(18)} color="#64748B" />
            </TouchableOpacity>
          </View>

          {isDetailsLoading && !loadDetails ? (
            <View style={styles.loadingCenterBox}>
              <ActivityIndicator size="small" color="#DC2626" />
              <Text style={styles.loadingCenterText}>Fetching load details...</Text>
            </View>
          ) : (
            <>
              {/* 4. Card 1: Fetched Details */}
              <View style={styles.cardContainer}>
                <Text style={styles.cardTitle}>Fetched Details</Text>

                <View style={styles.detailsGrid}>
                  {/* Row 1 */}
                  <View style={styles.gridRow}>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Organization</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.org}
                      </Text>
                    </View>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Load Number</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.loadNum}
                      </Text>
                    </View>
                  </View>

                  {/* Row 2 */}
                  <View style={styles.gridRow}>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Origin</Text>
                      <Text style={styles.gridValue} numberOfLines={2}>
                        {detailsData.origin}
                      </Text>
                    </View>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Destination</Text>
                      <Text style={styles.gridValue} numberOfLines={2}>
                        {detailsData.destination}
                      </Text>
                    </View>
                  </View>

                  {/* Row 3 */}
                  <View style={styles.gridRow}>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Date</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.dateFormatted}
                      </Text>
                    </View>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Kms Driven</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.kms}
                      </Text>
                    </View>
                  </View>

                  {/* Row 4 */}
                  <View style={styles.gridRow}>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Load</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.loadText}
                      </Text>
                    </View>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Material Type</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.material}
                      </Text>
                    </View>
                  </View>

                  {/* Row 5 */}
                  <View style={styles.gridRow}>
                    <View style={styles.gridCol}>
                      <Text style={styles.gridLabel}>Vehicle Type</Text>
                      <Text style={styles.gridValue} numberOfLines={1}>
                        {detailsData.vehicle}
                      </Text>
                    </View>
                    <View style={styles.gridCol} />
                  </View>
                </View>
              </View>

              {/* 5. Card 2: Payments Breakdown */}
              <View style={styles.cardContainer}>
                <Text style={styles.cardTitle}>Payments Breakdown</Text>

                <View style={styles.breakdownGrid}>
                  {/* Quoted Amount Box (Mint Green) */}
                  <View style={[styles.breakdownBox, styles.boxMint]}>
                    <Text style={[styles.breakdownLabel, styles.labelMint]}>Quoted Amount</Text>
                    <Text style={[styles.breakdownValue, styles.valueMint]}>
                      Rs. {detailsData.quoted.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  {/* Detention Amount Box (Light Pink) */}
                  <View style={[styles.breakdownBox, styles.boxPink]}>
                    <Text style={[styles.breakdownLabel, styles.labelPink]}>Detention Amount</Text>
                    <Text style={[styles.breakdownValue, styles.valuePink]}>
                      Rs. {detailsData.detention.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  {/* Amount Paid Box (Light Red) */}
                  <View style={[styles.breakdownBox, styles.boxRed]}>
                    <Text style={[styles.breakdownLabel, styles.labelRed]}>Amount Paid</Text>
                    <Text style={[styles.breakdownValue, styles.valueRed]}>
                      Rs. {detailsData.paid.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  {/* Remaining Amount Box (Light Yellow) */}
                  <View style={[styles.breakdownBox, styles.boxYellow]}>
                    <Text style={[styles.breakdownLabel, styles.labelYellow]}>Remaining Amount</Text>
                    <Text style={[styles.breakdownValue, styles.valueYellow]}>
                      Rs. {detailsData.remaining.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              </View>

              {/* 6. Detention Charge Section (Screenshot 2) */}
              <View style={styles.cardContainer}>
                <Text style={styles.cardTitle}>Detention Charge</Text>

                <View style={styles.detentionRow}>
                  {/* Amount Input */}
                  <TextInput
                    style={styles.detentionInput}
                    placeholder="Enter Amount"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={detentionAmount}
                    onChangeText={setDetentionAmount}
                  />

                  {/* Per Day / Charge Type Dropdown */}
                  <TouchableOpacity
                    style={styles.detentionDropdown}
                    activeOpacity={0.8}
                    onPress={() => setIsDetentionPickerVisible(true)}
                  >
                    <Text style={styles.detentionDropdownText} numberOfLines={1}>
                      {DETENTION_TYPES.find((t) => t.id === selectedDetentionType)?.label ||
                        'Per Day'}
                    </Text>
                    <ChevronDownIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                  </TouchableOpacity>

                  {/* Add Action Button */}
                  <TouchableOpacity
                    style={[
                      styles.detentionAddBtn,
                      detentionMutation.isPending && styles.btnDisabled,
                    ]}
                    activeOpacity={0.75}
                    onPress={handleAddDetentionCharge}
                    disabled={detentionMutation.isPending}
                  >
                    {detentionMutation.isPending ? (
                      <ActivityIndicator size="small" color="#0F172A" />
                    ) : (
                      <View style={styles.addBtnInner}>
                        <Text style={styles.detentionAddText}>Add</Text>
                        <RightArrowIcon width={ms(14)} height={mvs(14)} color="#0F172A" />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* 7. Card 3: Transporter Payment Details */}
              <View style={styles.cardContainer}>
                <Text style={styles.cardTitle}>Transporter Payment Details</Text>

                {/* Pink Card with UPI ID */}
                <View style={styles.upiCard}>
                  <Text style={styles.upiIcon}>📱</Text>
                  <View style={styles.upiTextCol}>
                    <Text style={styles.upiLabel}>UPI ID</Text>
                    <Text style={styles.upiValue}>{detailsData.upiId}</Text>
                  </View>
                </View>

                {/* Payment Mode Selection */}
                <Text style={[styles.fieldLabel, { marginTop: mvs(12) }]}>Payment Mode</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  activeOpacity={0.8}
                  onPress={() => setIsPaymentModePickerVisible(true)}
                >
                  <Text style={styles.dropdownBtnText}>
                    {PAYMENT_MODES.find((m) => m.id === selectedPaymentMode)?.label || 'UPI'}
                  </Text>
                  <ChevronDownIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* 8. Card 4: Record Payment */}
              <View style={styles.cardContainer}>
                <Text style={styles.cardTitle}>Record Payment</Text>

                {/* Attach Screenshot */}
                <Text style={styles.fieldLabel}>Attach Screenshot</Text>
                <TouchableOpacity
                  style={styles.attachBtn}
                  activeOpacity={0.8}
                  onPress={() => setIsImagePickerVisible(true)}
                >
                  <Text style={styles.attachPlaceholder}>
                    {attachedScreenshot ? attachedScreenshot.name : 'Attach Screenshot'}
                  </Text>
                  <Text style={styles.attachIcon}>📎</Text>
                </TouchableOpacity>

                {/* Attached Screenshot Chip */}
                {attachedScreenshot && (
                  <View style={styles.attachedFileCard}>
                    <View style={styles.attachedFileLeft}>
                      {attachedScreenshot.type?.includes('image') ||
                      attachedScreenshot.name?.match(/\.(jpg|jpeg|png)$/i) ? (
                        <Image
                          source={{ uri: attachedScreenshot.uri }}
                          style={styles.attachedThumbnail}
                        />
                      ) : (
                        <DocumentIcon width={ms(24)} height={mvs(24)} color="#DC2626" />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.attachedFileName} numberOfLines={1}>
                          {attachedScreenshot.name}
                        </Text>
                        <Text style={styles.attachedFileMeta}>
                          {attachedScreenshot.size
                            ? `${(attachedScreenshot.size / (1024 * 1024)).toFixed(2)} MB`
                            : 'Screenshot attached'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.attachedActions}>
                      <TouchableOpacity
                        style={styles.previewBadge}
                        onPress={() => setPreviewDoc(attachedScreenshot)}
                      >
                        <EyeIcon width={ms(14)} height={mvs(14)} color="#2563EB" />
                        <Text style={styles.previewBadgeText}>Preview</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.removeFileBtn}
                        onPress={() => setAttachedScreenshot(null)}
                      >
                        <RedCrossIcon width={ms(12)} height={mvs(12)} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Enter Price */}
                <Text style={[styles.fieldLabel, { marginTop: mvs(12) }]}>Enter Price</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="Enter Price"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                />

                {/* Submit Add Pay Button */}
                <TouchableOpacity
                  style={[
                    styles.addPayBtn,
                    initiatePaymentMutation.isPending && styles.btnDisabled,
                  ]}
                  activeOpacity={0.85}
                  onPress={handleAddPayment}
                  disabled={initiatePaymentMutation.isPending}
                >
                  {initiatePaymentMutation.isPending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View style={styles.addPayInner}>
                      <Text style={styles.addPayBtnText}>Add Pay</Text>
                      <RightArrowIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* 9. Card 5: Payment History */}
              <View style={[styles.cardContainer, { marginBottom: mvs(40) }]}>
                <View style={styles.historyHeaderRow}>
                  <Text style={styles.cardTitle}>Payment History</Text>
                  {detailsData.historyItems.length > 0 && (
                    <View style={styles.historyCountBadge}>
                      <Text style={styles.historyCountText}>{detailsData.historyItems.length} records</Text>
                    </View>
                  )}
                </View>

                {detailsData.historyItems.length > 0 ? (
                  <View style={styles.historyList}>
                    {detailsData.historyItems.map((item: any, idx: number) => {
                      const itemAmt = Number(item.amount || item.paid_amount || item.amount_paid || 0);
                      const itemMode = (item.payment_mode || item.mode || 'UPI').toUpperCase();
                      const rawDate = item.created_at || item.paid_at || item.date;
                      let formattedDate = 'Recent';
                      if (rawDate) {
                        try {
                          const d = new Date(rawDate);
                          if (!isNaN(d.getTime())) {
                            formattedDate = d.toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true,
                            });
                          } else {
                            formattedDate = String(rawDate);
                          }
                        } catch {
                          formattedDate = String(rawDate);
                        }
                      }
                      const status = item.status || 'Completed';

                      return (
                        <View key={idx} style={styles.historyRow}>
                          <View style={styles.historyLeftCol}>
                            <View style={styles.historyModeRow}>
                              <Text style={styles.historyMode}>{itemMode}</Text>
                              <View style={styles.historyStatusPill}>
                                <Text style={styles.historyStatusText}>{status}</Text>
                              </View>
                            </View>
                            <Text style={styles.historyDate}>{formattedDate}</Text>
                          </View>
                          <Text style={styles.historyAmount}>
                            ₹{itemAmt.toLocaleString('en-IN')}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ) : isHistoryLoading ? (
                  <View style={styles.emptyHistoryBox}>
                    <ActivityIndicator size="small" color="#CA1C24" />
                    <Text style={[styles.emptyHistoryText, { marginTop: mvs(6) }]}>Loading payment history...</Text>
                  </View>
                ) : (
                  <View style={styles.emptyHistoryBox}>
                    <Text style={styles.emptyHistoryText}>No payment records found for this load.</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Load Selection Modal */}
      <Modal
        visible={isLoadPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsLoadPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Load</Text>
              <TouchableOpacity onPress={() => setIsLoadPickerVisible(false)}>
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#334155" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBar}>
              <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search load number, shipper..."
                placeholderTextColor="#94A3B8"
                value={loadSearchQuery}
                onChangeText={setLoadSearchQuery}
              />
            </View>

            {isLoadListLoading ? (
              <ActivityIndicator style={{ paddingVertical: mvs(32) }} size="small" color="#DC2626" />
            ) : (
              <FlatList
                data={filteredLoads}
                keyExtractor={(item, index) => item._id || item.load_id || String(index)}
                renderItem={({ item }) => {
                  const num =
                    item.load_number ||
                    item.load_no ||
                    item.reference_number ||
                    item._id ||
                    'Load';
                  const comp = item.company_name || item.shipper_name || '';

                  return (
                    <TouchableOpacity
                      style={styles.pickerItemRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        setSelectedLoadItem(item);
                        setIsLoadPickerVisible(false);
                      }}
                    >
                      <View>
                        <Text style={styles.pickerItemTitle}>{num}</Text>
                        {comp ? <Text style={styles.pickerItemSubtitle}>{comp}</Text> : null}
                      </View>
                      <Text style={styles.selectBadgeText}>Select</Text>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.modalEmptyBox}>
                    <Text style={styles.modalEmptyText}>No loads found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Detention Type Modal */}
      <Modal
        visible={isDetentionPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDetentionPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.subModalOverlay}
          activeOpacity={1}
          onPress={() => setIsDetentionPickerVisible(false)}
        >
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Select Charge Type</Text>
            {DETENTION_TYPES.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={styles.subModalRow}
                onPress={() => {
                  setSelectedDetentionType(t.id);
                  setIsDetentionPickerVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.subModalRowText,
                    selectedDetentionType === t.id && styles.subModalRowTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Payment Mode Modal */}
      <Modal
        visible={isPaymentModePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPaymentModePickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.subModalOverlay}
          activeOpacity={1}
          onPress={() => setIsPaymentModePickerVisible(false)}
        >
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Select Payment Mode</Text>
            {PAYMENT_MODES.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={styles.subModalRow}
                onPress={() => {
                  setSelectedPaymentMode(m.id);
                  setIsPaymentModePickerVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.subModalRowText,
                    selectedPaymentMode === m.id && styles.subModalRowTextActive,
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Screenshot / Image Picker Sheet */}
      <ImagePickerBottomSheet
        visible={isImagePickerVisible}
        onClose={() => setIsImagePickerVisible(false)}
        onSelectCamera={async () => {
          const res = await openCamera();
          handleAddScreenshot(res);
        }}
        onSelectGallery={async () => {
          const res = await openGallery();
          handleAddScreenshot(res);
        }}
        onSelectDocument={async () => {
          const res = await openDocumentPicker();
          handleAddScreenshot(res);
        }}
      />

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        visible={Boolean(previewDoc)}
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </SafeAreaView>
  );
};

export default AddPaymentScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    gap: ms(12),
  },
  backBtn: {
    padding: ms(4),
  },
  subHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: ms(16),
    gap: mvs(14),
  },
  formGroup: {
    marginBottom: mvs(2),
  },
  fieldLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#334155',
    marginBottom: mvs(6),
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: mvs(46),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(14),
  },
  dropdownBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
  },
  dropdownPlaceholder: {
    color: '#94A3B8',
  },
  loadingCenterBox: {
    paddingVertical: mvs(40),
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(8),
  },
  loadingCenterText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginBottom: mvs(12),
  },
  detailsGrid: {
    gap: mvs(10),
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: ms(12),
  },
  gridCol: {
    flex: 1,
  },
  gridLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginBottom: mvs(1),
  },
  gridValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  breakdownBox: {
    width: '48.5%',
    borderRadius: ms(10),
    borderWidth: 1,
    paddingVertical: mvs(12),
    paddingHorizontal: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    marginBottom: mvs(4),
    textAlign: 'center',
  },
  breakdownValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    textAlign: 'center',
  },
  boxMint: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  labelMint: {
    color: '#065F46',
  },
  valueMint: {
    color: '#047857',
  },
  boxPink: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  labelPink: {
    color: '#9F1239',
  },
  valuePink: {
    color: '#BE123C',
  },
  boxRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  labelRed: {
    color: '#991B1B',
  },
  valueRed: {
    color: '#B91C1C',
  },
  boxYellow: {
    backgroundColor: '#FEFCE8',
    borderColor: '#FEF08A',
  },
  labelYellow: {
    color: '#854D0E',
  },
  valueYellow: {
    color: '#A16207',
  },

  /* Detention Row */
  detentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  detentionInput: {
    flex: 1.2,
    height: mvs(40),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: ms(14),
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#0F172A',
  },
  detentionDropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: mvs(40),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: ms(12),
  },
  detentionDropdownText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
  },
  detentionAddBtn: {
    paddingVertical: mvs(6),
    paddingHorizontal: ms(8),
  },
  addBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  detentionAddText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    textDecorationLine: 'underline',
  },

  /* UPI Card */
  upiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#FECDD3',
    padding: ms(12),
    gap: ms(10),
  },
  upiIcon: {
    fontSize: rf(20),
  },
  upiTextCol: {
    flex: 1,
  },
  upiLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#9F1239',
  },
  upiValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },

  /* Attach & Price */
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: mvs(44),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(14),
  },
  attachPlaceholder: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#94A3B8',
    flex: 1,
  },
  attachIcon: {
    fontSize: rf(16),
  },
  attachedFileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5F5',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    padding: ms(8),
    marginTop: mvs(6),
  },
  attachedFileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    flex: 1,
  },
  attachedThumbnail: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(4),
  },
  attachedFileName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  attachedFileMeta: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#64748B',
  },
  attachedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(3),
    backgroundColor: '#EFF6FF',
    paddingHorizontal: ms(6),
    paddingVertical: mvs(3),
    borderRadius: ms(4),
  },
  previewBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#2563EB',
  },
  removeFileBtn: {
    padding: ms(4),
  },
  priceInput: {
    height: mvs(44),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(14),
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
  },
  addPayBtn: {
    height: mvs(46),
    backgroundColor: '#0F172A',
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(14),
  },
  addPayInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  addPayBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.6,
  },

  /* Payment History */
  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  historyCountBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(10),
  },
  historyCountText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#64748B',
  },
  historyList: {
    gap: mvs(8),
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(8),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyLeftCol: {
    flex: 1,
  },
  historyModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  historyMode: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  historyStatusPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: ms(6),
    paddingVertical: mvs(1),
    borderRadius: ms(4),
  },
  historyStatusText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#16A34A',
  },
  historyDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(2),
  },
  historyAmount: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#16A34A',
  },
  emptyHistoryBox: {
    paddingVertical: mvs(24),
    alignItems: 'center',
  },
  emptyHistoryText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },

  /* Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    maxHeight: '75%',
    paddingHorizontal: ms(18),
    paddingTop: mvs(16),
    paddingBottom: mvs(32),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    height: mvs(42),
    marginBottom: mvs(12),
    gap: ms(8),
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  pickerItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerItemTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  pickerItemSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  selectBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#CA1C24',
  },
  modalEmptyBox: {
    paddingVertical: mvs(32),
    alignItems: 'center',
  },
  modalEmptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#94A3B8',
  },

  /* Sub Modal Dropdown */
  subModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(24),
  },
  subModalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(18),
  },
  subModalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginBottom: mvs(14),
  },
  subModalRow: {
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  subModalRowText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#334155',
  },
  subModalRowTextActive: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
});
