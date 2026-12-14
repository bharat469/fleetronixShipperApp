import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  BackArrowIcon,
  PinIcon,
  TruckIcon,
  CalendarIcon,
  SearchIcon,
  ChevronDownIcon,
  RedCrossIcon,
  formatErrorMessage,
} from '../../helpers';
import { useCities } from '../../hooks/master/useCities';
import { useVehicleTypes } from '../../hooks/master/useVehicleTypes';
import { useDriverSearch } from '../../hooks/transporter/useDriverSearch';
import { useUserRole } from '../../hooks/user/useUserRole';
import loadsApi from '../../api/loadsApi';
import { DriverSearchParams, DriverSearchResultItem } from '../../types/driverSearch';
import SelectionPickerModal, { SelectionPickerItem } from '../../components/common/SelectionPickerModal';
import DatePickerModal from '../../components/common/DatePickerModal';
import LocationAutocompleteModal from '../../components/common/LocationAutocompleteModal';
import DriverResultCard from '../../components/driverSearch/DriverResultCard';
import PublicRequestModal from '../../components/driverSearch/PublicRequestModal';
import {
  useCreatePublicDriverRequest,
  useCreateDirectDriverRequest,
} from '../../hooks/transporter/useDriverRequests';
import { GlobeIcon } from '../../helpers';

/**
 * Formats YYYY-MM-DD into display string e.g. "12 Oct 2026"
 */
function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const mIndex = parseInt(month, 10) - 1;
  const mName = monthNames[mIndex] || month;
  return `${day} ${mName} ${year}`;
}

export const SearchDriversScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();

  // Persona Detection (Shipper vs Transporter)
  const userRole = useUserRole();
  const isShipper = userRole === 'shipper';

  // 1. Form state (Editable by user)
  const [originCity, setOriginCity] = useState<SelectionPickerItem | null>(null);
  const [originAddressText, setOriginAddressText] = useState<string>('');
  const [destCity, setDestCity] = useState<SelectionPickerItem | null>(null);
  const [destAddressText, setDestAddressText] = useState<string>('');
  const [vehicleType, setVehicleType] = useState<SelectionPickerItem | null>(null);
  const [fromDate, setFromDate] = useState<string>(''); // YYYY-MM-DD
  const [toDate, setToDate] = useState<string>(''); // YYYY-MM-DD

  // 2. Submitted snapshot state (Controls the actual driver search TanStack Query)
  const [submittedFilters, setSubmittedFilters] = useState<DriverSearchParams | null>(null);

  // 3. Modal visibility states
  const [isOriginModalOpen, setIsOriginModalOpen] = useState(false);
  const [isDestModalOpen, setIsDestModalOpen] = useState(false);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [isFromDateModalOpen, setIsFromDateModalOpen] = useState(false);
  const [isToDateModalOpen, setIsToDateModalOpen] = useState(false);
  const [isPublicModalOpen, setIsPublicModalOpen] = useState(false);
  const [publicRequestError, setPublicRequestError] = useState<string | null>(null);

  // Track search attempts so we only auto-trigger public modal once per empty search
  const [hasPromptedForSearch, setHasPromptedForSearch] = useState(false);

  // 4. Master Data Queries (Cached with TanStack Query)
  const { data: cities = [], isLoading: isCitiesLoading } = useCities();
  const { data: vehicleTypes = [], isLoading: isVehiclesLoading } = useVehicleTypes();

  // 5. Driver / Transporter Search Query (Executes strictly upon form submission)
  const {
    data: searchData,
    isLoading: isSearching,
    isFetching: isFetchingPage,
    isError,
    error,
    refetch,
  } = useDriverSearch(submittedFilters, { persona: userRole });

  // Track requested driver IDs in active session
  const [requestedDriverIds, setRequestedDriverIds] = useState<Set<string>>(new Set());

  // 6. TanStack Query Mutation for Creating Public Driver Request (Transporter only)
  const createPublicRequestMutation = useCreatePublicDriverRequest({
    onError: (err) => {
      setPublicRequestError(
        formatErrorMessage(err, 'Failed to publish public driver request. Please try again.')
      );
    },
  });

  // 7. TanStack Query Mutation for Creating Direct Driver Request (Connect button)
  const createDirectRequestMutation = useCreateDirectDriverRequest();

  const handleConnectDriver = useCallback(
    async (driver: DriverSearchResultItem) => {
      const driverId = String(driver.id || driver._id || driver.driver_id || '');
      if (!driverId) return;

      const payload = {
        request_type: 'direct' as const,
        driver_id: driverId,
        origin_id: originCity?.id || submittedFilters?.origin_id || undefined,
        destination_id: destCity?.id || submittedFilters?.destination_id || undefined,
        from_date: fromDate || submittedFilters?.from_date || undefined,
        to_date: toDate || submittedFilters?.to_date || undefined,
        vehicle_type_id: vehicleType?.id || submittedFilters?.vehicle_type_id || undefined,
        origin: originCity?.label || undefined,
        destination: destCity?.label || undefined,
        vehicle_type: vehicleType?.label || undefined,
      };

      await createDirectRequestMutation.mutateAsync(payload);

      setRequestedDriverIds((prev) => new Set([...prev, driverId]));
      Alert.alert(
        'Request Sent',
        `Direct driver request sent successfully to ${driver.driver_name || driver.full_name || 'driver'}.`
      );
    },
    [
      originCity,
      destCity,
      fromDate,
      toDate,
      vehicleType,
      submittedFilters,
      createDirectRequestMutation,
    ]
  );

  // Convert raw cities to SelectionPickerItem[]
  const cityPickerItems = useMemo<SelectionPickerItem[]>(() => {
    return cities.map((c) => {
      const id = String(c.id || c._id || '');
      const name = c.name || c.city_name || c.label || id;
      const stateName = c.state_name || c.state;
      return {
        id,
        label: name,
        sublabel: stateName ? String(stateName) : undefined,
        raw: c,
      };
    });
  }, [cities]);

  // Convert raw vehicle types to SelectionPickerItem[]
  const vehiclePickerItems = useMemo<SelectionPickerItem[]>(() => {
    return vehicleTypes.map((v) => {
      const id = String(v.id || (v as any)._id || '');
      const name = v.name || v.description || id;
      return {
        id,
        label: name,
        sublabel: v.description && v.description !== name ? v.description : undefined,
        raw: v,
      };
    });
  }, [vehicleTypes]);

  // Search Submission Handler
  const handleSearchPress = useCallback(() => {
    // Validate date range
    if (fromDate && toDate && fromDate > toDate) {
      Alert.alert('Invalid Date Range', 'From Date cannot be after To Date.');
      return;
    }

    // Reset prompt state for new search
    setHasPromptedForSearch(false);
    setPublicRequestError(null);

    const effectiveOriginText = originAddressText.trim() || originCity?.label || undefined;
    const effectiveDestText = destAddressText.trim() || destCity?.label || undefined;

    // Build query params
    const params: DriverSearchParams = {
      origin_id: originCity?.id || undefined,
      source_city_id: originCity?.id || undefined,
      destination_id: destCity?.id || undefined,
      destination_city_id: destCity?.id || undefined,
      source_city: originCity?.label || undefined,
      destination_city: destCity?.label || undefined,
      source_address: effectiveOriginText,
      destination_address: effectiveDestText,
      vehicle_type_id: vehicleType?.id || undefined,
      vehicle_type: vehicleType?.label || undefined,
      from_date: fromDate || undefined,
      source_datetime_from: fromDate || undefined,
      to_date: toDate || undefined,
      source_datetime_to: toDate || undefined,
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    };

    setSubmittedFilters(params);
    refetch();
  }, [originCity, originAddressText, destCity, destAddressText, vehicleType, fromDate, toDate, refetch]);

  // Reset Form Handler
  const handleResetPress = useCallback(() => {
    setOriginCity(null);
    setOriginAddressText('');
    setDestCity(null);
    setDestAddressText('');
    setVehicleType(null);
    setFromDate('');
    setToDate('');
    setSubmittedFilters(null);
    setHasPromptedForSearch(false);
    setPublicRequestError(null);
  }, []);

  // Pagination page change handler
  const handlePageChange = useCallback(
    (newPage: number) => {
      if (!submittedFilters) return;
      setSubmittedFilters({
        ...submittedFilters,
        page: newPage,
      });
    },
    [submittedFilters]
  );

  // Make Request Public Handler
  const handlePublicRequestSubmit = useCallback(
    async (payload: {
      origin: string;
      origin_id?: string;
      destination: string;
      destination_id?: string;
      vehicle_type?: string;
      vehicle_type_id?: string;
      from_date: string;
      to_date: string;
      notes?: string;
      load_id?: string;
    }) => {
      setPublicRequestError(null);

      // Shipper Persona: Trigger GET /loads/?page=1&per_page=20&sort_by=created_at&sort_order=desc
      if (isShipper) {
        try {
          await loadsApi.getPublicLoads({
            page: 1,
            per_page: 20,
            sort_by: 'created_at',
            sort_order: 'desc',
          });
          await queryClient.invalidateQueries({ queryKey: ['loads'] });
          setIsPublicModalOpen(false);
          Alert.alert(
            'Request Published',
            'Your load request has been published publicly. Navigating to public loads.',
            [
              {
                text: 'View Public Loads',
                onPress: () => navigation.navigate('Loads'),
              },
              {
                text: 'OK',
                style: 'cancel',
              },
            ]
          );
        } catch (err: any) {
          setPublicRequestError(
            formatErrorMessage(
              err,
              'Unable to publish public load request. Please try again.'
            )
          );
        }
        return;
      }

      // Transporter Persona: Create public driver request
      try {
        await createPublicRequestMutation.mutateAsync({
          request_type: 'public',
          origin: payload.origin,
          origin_id: payload.origin_id,
          destination: payload.destination,
          destination_id: payload.destination_id,
          vehicle_type: payload.vehicle_type,
          vehicle_type_id: payload.vehicle_type_id,
          from_date: payload.from_date,
          to_date: payload.to_date,
          notes: payload.notes,
          load_id: payload.load_id,
        });

        setIsPublicModalOpen(false);
        Alert.alert(
          'Request Published',
          'Your public driver request has been published successfully. Eligible drivers will now be able to discover and accept your route.'
        );
      } catch (err: any) {
        setPublicRequestError(
          formatErrorMessage(
            err,
            'Unable to publish public driver request. Please try again.'
          )
        );
      }
    },
    [isShipper, queryClient, navigation, createPublicRequestMutation]
  );

  const driversList = searchData?.items || [];
  const totalResults = searchData?.total || driversList.length;
  const currentPage = searchData?.page || 1;
  const totalPages = searchData?.pages || 1;

  // Automatically trigger public request modal on successful empty search
  useEffect(() => {
    if (
      submittedFilters !== null &&
      !isSearching &&
      !isError &&
      searchData !== undefined &&
      driversList.length === 0 &&
      !hasPromptedForSearch
    ) {
      setIsPublicModalOpen(true);
      setHasPromptedForSearch(true);
    }
  }, [
    submittedFilters,
    isSearching,
    isError,
    searchData,
    driversList.length,
    hasPromptedForSearch,
  ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Screen Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Go back"
        >
          <BackArrowIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.screenTitle}>{isShipper ? 'Search Transporters' : 'Search Drivers'}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Form Card (Mobile conversion of screenshot hero form) */}
          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <Text style={styles.heroTitle}>
                {isShipper ? 'Search transporters across your region' : 'Search drivers across your region'}
              </Text>
              <Text style={styles.heroSubtitle}>
                {isShipper
                  ? 'Find verified commercial transporters matching your route & vehicle requirements.'
                  : 'Find verified commercial drivers matching your route & vehicle requirements.'}
              </Text>
            </View>

            {/* Form Fields Stack */}
            <View style={styles.formContainer}>
              {/* Field 1: Origin City / Location */}
              <View style={styles.fieldWrapper}>
                <Text style={styles.fieldLabel}>Origin Location</Text>
                <TouchableOpacity
                  style={styles.selectInput}
                  activeOpacity={0.7}
                  onPress={() => setIsOriginModalOpen(true)}
                >
                  <View style={styles.inputLeftContent}>
                    <PinIcon width={ms(16)} height={mvs(16)} color="#DC2626" />
                    <Text
                      style={[
                        styles.inputText,
                        !(originAddressText || originCity) && styles.inputPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {originAddressText || originCity?.label || 'Select Origin Location'}
                    </Text>
                  </View>
                  {originAddressText || originCity ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setOriginCity(null);
                        setOriginAddressText('');
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                    </TouchableOpacity>
                  ) : (
                    <ChevronDownIcon width={ms(14)} height={mvs(14)} color="#94A3B8" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Field 2: Destination City / Location */}
              <View style={styles.fieldWrapper}>
                <Text style={styles.fieldLabel}>Destination Location</Text>
                <TouchableOpacity
                  style={styles.selectInput}
                  activeOpacity={0.7}
                  onPress={() => setIsDestModalOpen(true)}
                >
                  <View style={styles.inputLeftContent}>
                    <PinIcon width={ms(16)} height={mvs(16)} color="#0284C7" />
                    <Text
                      style={[
                        styles.inputText,
                        !(destAddressText || destCity) && styles.inputPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {destAddressText || destCity?.label || 'Select Destination Location'}
                    </Text>
                  </View>
                  {destAddressText || destCity ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setDestCity(null);
                        setDestAddressText('');
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                    </TouchableOpacity>
                  ) : (
                    <ChevronDownIcon width={ms(14)} height={mvs(14)} color="#94A3B8" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Field 3: Vehicle Type */}
              <View style={styles.fieldWrapper}>
                <Text style={styles.fieldLabel}>Vehicle Type</Text>
                <TouchableOpacity
                  style={styles.selectInput}
                  activeOpacity={0.7}
                  onPress={() => setIsVehicleModalOpen(true)}
                >
                  <View style={styles.inputLeftContent}>
                    <TruckIcon width={ms(16)} height={mvs(16)} color="#475569" />
                    <Text
                      style={[
                        styles.inputText,
                        !vehicleType && styles.inputPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {vehicleType ? vehicleType.label : 'Select Vehicle Type'}
                    </Text>
                  </View>
                  {vehicleType ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setVehicleType(null);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                    </TouchableOpacity>
                  ) : (
                    <ChevronDownIcon width={ms(14)} height={mvs(14)} color="#94A3B8" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Date Pickers Row (From Date & To Date) */}
              <View style={styles.datesRow}>
                {/* Field 4: From Date */}
                <View style={[styles.fieldWrapper, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>From Date</Text>
                  <TouchableOpacity
                    style={styles.selectInput}
                    activeOpacity={0.7}
                    onPress={() => setIsFromDateModalOpen(true)}
                  >
                    <View style={styles.inputLeftContent}>
                      <CalendarIcon width={ms(15)} height={mvs(15)} color="#475569" />
                      <Text
                        style={[
                          styles.inputText,
                          !fromDate && styles.inputPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {fromDate ? formatDisplayDate(fromDate) : 'Select date'}
                      </Text>
                    </View>
                    {fromDate ? (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setFromDate('');
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>
                </View>

                {/* Field 5: To Date */}
                <View style={[styles.fieldWrapper, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>To Date</Text>
                  <TouchableOpacity
                    style={styles.selectInput}
                    activeOpacity={0.7}
                    onPress={() => setIsToDateModalOpen(true)}
                  >
                    <View style={styles.inputLeftContent}>
                      <CalendarIcon width={ms(15)} height={mvs(15)} color="#475569" />
                      <Text
                        style={[
                          styles.inputText,
                          !toDate && styles.inputPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {toDate ? formatDisplayDate(toDate) : 'Select date'}
                      </Text>
                    </View>
                    {toDate ? (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setToDate('');
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Action Buttons Row: Reset & Search Driver */}
              <View style={styles.buttonsRow}>
                <TouchableOpacity
                  style={styles.resetButton}
                  activeOpacity={0.8}
                  onPress={handleResetPress}
                >
                  <Text style={styles.resetButtonText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.searchButton}
                  activeOpacity={0.8}
                  onPress={handleSearchPress}
                >
                  <SearchIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
                  <Text style={styles.searchButtonText}>Search Driver</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Search Results Section */}
          <View style={styles.resultsSection}>
            {isSearching ? (
              /* Loading State */
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#DC2626" />
                <Text style={styles.loadingTitle}>Searching Available Drivers...</Text>
                <Text style={styles.loadingSubtitle}>
                  Matching fleet availability, routes, and verified credentials.
                </Text>
              </View>
            ) : isError ? (
              /* Error State */
              <View style={styles.errorBox}>
                <Text style={styles.errorTitle}>Unable to fetch drivers</Text>
                <Text style={styles.errorSubtitle}>
                  {formatErrorMessage(error, 'Please check your connection and try again.')}
                </Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  activeOpacity={0.8}
                  onPress={() => refetch()}
                >
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            ) : submittedFilters === null ? (
              /* Pre-search Initial Prompt */
              <View style={styles.initialContainer}>
                <View style={styles.initialIconCircle}>
                  <TruckIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
                </View>
                <Text style={styles.initialTitle}>Ready to Find Verified Drivers</Text>
                <Text style={styles.initialSubtitle}>
                  Select your desired origin, destination, or vehicle type above and tap Search Driver to view real-time available drivers.
                </Text>
              </View>
            ) : driversList.length === 0 ? (
              /* Empty State */
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <GlobeIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
                </View>
                <Text style={styles.emptyTitle}>No Drivers Found</Text>
                <Text style={styles.emptySubtitle}>
                  We couldn't find any drivers matching your search. Would you like to make this request public so eligible drivers can discover it?
                </Text>
                <View style={styles.emptyActionsRow}>
                  <TouchableOpacity
                    style={styles.makePublicEmptyBtn}
                    activeOpacity={0.8}
                    onPress={() => setIsPublicModalOpen(true)}
                  >
                    <GlobeIcon width={ms(15)} height={mvs(15)} color="#FFFFFF" />
                    <Text style={styles.makePublicEmptyBtnText}>Make It Public</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.clearFilterBtn}
                    activeOpacity={0.8}
                    onPress={handleResetPress}
                  >
                    <Text style={styles.clearFilterBtnText}>Clear Filters</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Results List */
              <View>
                <View style={styles.resultsHeaderRow}>
                  <Text style={styles.resultsCountTitle}>
                    Available Drivers ({totalResults})
                  </Text>
                  {isFetchingPage && <ActivityIndicator size="small" color="#DC2626" />}
                </View>

                {driversList.map((driver, index) => {
                  const driverId = String(driver.id || driver._id || driver.driver_id || `driver-${index}`);
                  return (
                    <DriverResultCard
                      key={driverId}
                      driver={driver}
                      isRequested={requestedDriverIds.has(driverId)}
                      onConnect={handleConnectDriver}
                      searchParams={{
                        origin_id: originCity?.id || submittedFilters?.origin_id,
                        destination_id: destCity?.id || submittedFilters?.destination_id,
                        from_date: fromDate || submittedFilters?.from_date,
                        to_date: toDate || submittedFilters?.to_date,
                        vehicle_type_id: vehicleType?.id || submittedFilters?.vehicle_type_id,
                        origin_name: originCity?.label,
                        destination_name: destCity?.label,
                        vehicle_type_name: vehicleType?.label,
                      }}
                    />
                  );
                })}

                {/* Pagination Controls */}
                {totalPages > 1 ? (
                  <View style={styles.paginationRow}>
                    <TouchableOpacity
                      style={[styles.pageBtn, currentPage <= 1 && styles.pageBtnDisabled]}
                      disabled={currentPage <= 1}
                      onPress={() => handlePageChange(currentPage - 1)}
                    >
                      <Text style={[styles.pageBtnText, currentPage <= 1 && styles.pageBtnTextDisabled]}>
                        Previous
                      </Text>
                    </TouchableOpacity>

                    <Text style={styles.pageIndicatorText}>
                      Page {currentPage} of {totalPages}
                    </Text>

                    <TouchableOpacity
                      style={[styles.pageBtn, currentPage >= totalPages && styles.pageBtnDisabled]}
                      disabled={currentPage >= totalPages}
                      onPress={() => handlePageChange(currentPage + 1)}
                    >
                      <Text style={[styles.pageBtnText, currentPage >= totalPages && styles.pageBtnTextDisabled]}>
                        Next
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Origin City / Location Modal (Google Places Autocomplete) */}
      <LocationAutocompleteModal
        visible={isOriginModalOpen}
        title="Select Origin Location"
        initialQuery={originAddressText || originCity?.label || ''}
        placeholder="Search origin city, town, or address..."
        popularCities={cityPickerItems}
        onSelect={(result) => {
          setOriginAddressText(result.address);
          setOriginCity({
            id: result.cityId || '',
            label: result.cityName,
          });
          setIsOriginModalOpen(false);
        }}
        onClose={() => setIsOriginModalOpen(false)}
      />

      {/* Destination City / Location Modal (Google Places Autocomplete) */}
      <LocationAutocompleteModal
        visible={isDestModalOpen}
        title="Select Destination Location"
        initialQuery={destAddressText || destCity?.label || ''}
        placeholder="Search destination city, town, or address..."
        popularCities={cityPickerItems}
        onSelect={(result) => {
          setDestAddressText(result.address);
          setDestCity({
            id: result.cityId || '',
            label: result.cityName,
          });
          setIsDestModalOpen(false);
        }}
        onClose={() => setIsDestModalOpen(false)}
      />

      {/* Vehicle Type Modal */}
      <SelectionPickerModal
        visible={isVehicleModalOpen}
        title="Select Vehicle Type"
        items={vehiclePickerItems}
        selectedId={vehicleType?.id}
        isLoading={isVehiclesLoading}
        searchPlaceholder="Search vehicle type..."
        onSelect={(item) => {
          setVehicleType(item);
          setIsVehicleModalOpen(false);
        }}
        onClose={() => setIsVehicleModalOpen(false)}
      />

      {/* From Date Modal */}
      <DatePickerModal
        visible={isFromDateModalOpen}
        title="Select From Date"
        value={fromDate}
        maxDate={toDate || undefined}
        onSelect={(date) => {
          setFromDate(date);
          setIsFromDateModalOpen(false);
        }}
        onClose={() => setIsFromDateModalOpen(false)}
      />

      {/* To Date Modal */}
      <DatePickerModal
        visible={isToDateModalOpen}
        title="Select To Date"
        value={toDate}
        minDate={fromDate || undefined}
        onSelect={(date) => {
          setToDate(date);
          setIsToDateModalOpen(false);
        }}
        onClose={() => setIsToDateModalOpen(false)}
      />

      {/* Public Request Modal */}
      <PublicRequestModal
        visible={isPublicModalOpen}
        persona={userRole}
        onClose={() => setIsPublicModalOpen(false)}
        onSubmit={handlePublicRequestSubmit}
        isSubmitting={createPublicRequestMutation.isPending}
        errorMessage={publicRequestError}
        initialOrigin={originCity}
        initialDestination={destCity}
        initialVehicleType={vehicleType}
        initialFromDate={fromDate}
        initialToDate={toDate}
        onOpenOriginPicker={() => {
          setIsOriginModalOpen(true);
        }}
        onOpenDestPicker={() => {
          setIsDestModalOpen(true);
        }}
        onOpenVehiclePicker={() => {
          setIsVehicleModalOpen(true);
        }}
        onOpenFromDatePicker={() => {
          setIsFromDateModalOpen(true);
        }}
        onOpenToDatePicker={() => {
          setIsToDateModalOpen(true);
        }}
      />
    </SafeAreaView>
  );
};

export default SearchDriversScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  headerRightSpacer: {
    width: ms(36),
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: ms(16),
    paddingBottom: mvs(40),
  },
  heroCard: {
    backgroundColor: '#1E293B',
    borderRadius: ms(16),
    padding: ms(18),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  heroHeader: {
    marginBottom: mvs(14),
  },
  heroTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16.5),
    color: '#FFFFFF',
    marginBottom: mvs(4),
  },
  heroSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#94A3B8',
    lineHeight: mvs(18),
  },
  formContainer: {
    gap: mvs(12),
  },
  fieldWrapper: {
    gap: mvs(4),
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#CBD5E1',
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    height: mvs(44),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: ms(8),
    marginRight: ms(8),
  },
  inputText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
  },
  inputPlaceholder: {
    color: '#94A3B8',
    fontFamily: FontFamily.regular,
  },
  datesRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    marginTop: mvs(6),
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#334155',
    height: mvs(44),
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#475569',
  },
  resetButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  searchButton: {
    flex: 1.5,
    flexDirection: 'row',
    backgroundColor: '#DC2626',
    height: mvs(44),
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(6),
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  searchButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  resultsSection: {
    marginTop: mvs(20),
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  resultsCountTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  centerContainer: {
    paddingVertical: mvs(40),
    alignItems: 'center',
  },
  loadingTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginTop: mvs(12),
  },
  loadingSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(4),
    textAlign: 'center',
    paddingHorizontal: ms(20),
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: ms(12),
    padding: ms(20),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#991B1B',
  },
  errorSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#B91C1C',
    textAlign: 'center',
    marginTop: mvs(4),
    marginBottom: mvs(12),
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(18),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
  },
  retryButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  initialContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(24),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  initialIconCircle: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  initialTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginBottom: mvs(6),
  },
  initialSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(24),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    marginBottom: mvs(6),
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    marginBottom: mvs(16),
  },
  emptyActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  makePublicEmptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(9),
    borderRadius: ms(8),
    gap: ms(6),
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  makePublicEmptyBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  clearFilterBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(9),
    borderRadius: ms(8),
  },
  clearFilterBtnText: {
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
    borderColor: '#E2E8F0',
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
  },
  pageBtnTextDisabled: {
    color: '#94A3B8',
  },
  pageIndicatorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#64748B',
  },
});

