import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ImageBackground,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  SidebarLayoutIcon,
  BellIcon,
  CalendarIcon,
  PinIcon,
  TruckIcon,
  ChevronDownIcon,
  RedCrossIcon,
  GlobeIcon,
  formatErrorMessage,
} from '../../helpers';
import { useCities } from '../../hooks/master/useCities';
import { useVehicleTypes } from '../../hooks/master/useVehicleTypes';
import { useMaterialTypes } from '../../hooks/master/useMaterialTypes';
import { useSearchTransporters } from '../../hooks/loads/useSearchTransporters';
import { DriverSearchParams, DriverSearchResultItem } from '../../types/driverSearch';
import SelectionPickerModal, { SelectionPickerItem } from '../../components/common/SelectionPickerModal';
import DatePickerModal from '../../components/common/DatePickerModal';
import LocationAutocompleteModal from '../../components/common/LocationAutocompleteModal';
import TransporterResultCard, {
  QuoteRequestState,
  mapTransporterResult,
} from '../../components/search/TransporterResultCard';
import MakePublicConfirmationModal from '../../components/search/MakePublicConfirmationModal';
import { useCreateLoad } from '../../hooks/loads/useCreateLoad';
import { useCreateQuoteRequest } from '../../hooks/loads/useCreateQuoteRequest';
import { CreateLoadPayload, calculateHaversineDistanceKm } from '../../types/loads/createLoad';
import { fetchPlaceDetails } from '../../services/googlePlacesService';
import loadsApi from '../../api/loadsApi';
import LoadsEmptyState from '../../components/loads/LoadsEmptyState';
import LoadsErrorState from '../../components/loads/LoadsErrorState';
import ProfileBottomSheet from '../../components/common/ProfileBottomSheet';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';
import { useNotificationUnreadCount } from '../../hooks/notifications/useNotificationUnreadCount';
import { useNotificationSocket } from '../../hooks/notifications/useNotificationSocket';

// Standard logistics natures of material
const NATURE_OF_MATERIAL_OPTIONS: SelectionPickerItem[] = [
  { id: 'Break Bulk', label: 'Break Bulk', sublabel: 'Non-containerized packaged goods' },
  { id: 'Dry Bulk', label: 'Dry Bulk', sublabel: 'Grain, coal, cement, sand' },
  { id: 'Liquid Bulk', label: 'Liquid Bulk', sublabel: 'Chemicals, petroleum, liquid cargo' },
  { id: 'Hazardous', label: 'Hazardous', sublabel: 'Flammable or dangerous goods' },
  { id: 'Non-Hazardous', label: 'Non-Hazardous', sublabel: 'Standard safe goods' },
  { id: 'Perishable', label: 'Perishable', sublabel: 'Temperature controlled food/pharma' },
  { id: 'Fragile', label: 'Fragile', sublabel: 'Delicate equipment & glassware' },
  { id: 'General Cargo', label: 'General Cargo', sublabel: 'Standard commercial freight' },
];

// Load Units mapping (consistent with capacityHelper)
const LOAD_UNIT_OPTIONS: SelectionPickerItem[] = [
  { id: '2', label: 'Ton', sublabel: 'Metric Tons (MT)' },
  { id: '1', label: 'KG', sublabel: 'Kilograms' },
  { id: '3', label: 'Quintal', sublabel: '100 Kilograms' },
  { id: '4', label: 'LBS', sublabel: 'Pounds' },
];

/**
 * Formats YYYY-MM-DD into DD/MM/YYYY for input display
 */
function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const SearchTransportersScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();

  // Profile & Notifications
  const { data: profile } = useUserProfileQuery();
  const { logout } = useLogout();
  const { hasUnread } = useNotificationUnreadCount();
  useNotificationSocket();
  const [isProfileSheetVisible, setIsProfileSheetVisible] = useState(false);

  // Form State
  const [sourceCity, setSourceCity] = useState<SelectionPickerItem | null>(null);
  const [sourceAddressText, setSourceAddressText] = useState<string>('');
  const [destCity, setDestCity] = useState<SelectionPickerItem | null>(null);
  const [destAddressText, setDestAddressText] = useState<string>('');
  const [material, setMaterial] = useState<SelectionPickerItem | null>(null);
  const [nature, setNature] = useState<SelectionPickerItem | null>(null);
  const [sourceDate, setSourceDate] = useState<string>(''); // YYYY-MM-DD
  const [maxPayload, setMaxPayload] = useState<string>('');
  const [loadUnit, setLoadUnit] = useState<SelectionPickerItem | null>(LOAD_UNIT_OPTIONS[0]); // Default Ton
  const [truckType, setTruckType] = useState<SelectionPickerItem | null>(null);

  // Additional Location Metadata for Load Creation
  const [sourceLocationMeta, setSourceLocationMeta] = useState<{
    state?: string;
    pincode?: string;
    latitude?: number | null;
    longitude?: number | null;
  }>({});
  const [destLocationMeta, setDestLocationMeta] = useState<{
    state?: string;
    pincode?: string;
    latitude?: number | null;
    longitude?: number | null;
  }>({});

  // Validation Error state
  const [validationError, setValidationError] = useState<string | null>(null);

  // Submitted Search Snapshot (Controls TanStack Query execution; null initially so no API is hit on mount)
  const [submittedFilters, setSubmittedFilters] = useState<DriverSearchParams | null>(null);
  // Pincodes of the submitted search, so quote requests match what was searched
  const [submittedPincodes, setSubmittedPincodes] = useState<{ source?: string; dest?: string }>({});

  // Per-transporter quote request state for the current search results
  const [quoteStates, setQuoteStates] = useState<Record<string, QuoteRequestState>>({});

  // Modals Visibility
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [isDestModalOpen, setIsDestModalOpen] = useState(false);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isNatureModalOpen, setIsNatureModalOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isTruckModalOpen, setIsTruckModalOpen] = useState(false);
  const [isMakePublicModalOpen, setIsMakePublicModalOpen] = useState(false);
  const [makePublicError, setMakePublicError] = useState<string | null>(null);

  // TanStack Query Mutation Hook for Creating Public Load
  const createLoadMutation = useCreateLoad();

  // Master Data Queries
  const { data: cities = [], isLoading: isCitiesLoading } = useCities();
  const { data: vehicleTypes = [], isLoading: isVehiclesLoading } = useVehicleTypes();
  const { data: materialTypes = [], isLoading: isMaterialsLoading } = useMaterialTypes();

  // Search Transporters TanStack Query Hook
  const {
    data: searchData,
    isLoading: isSearching,
    isError,
    error,
    refetch,
  } = useSearchTransporters(submittedFilters);

  // Format cities for SelectionPickerModal
  const cityPickerItems = useMemo<SelectionPickerItem[]>(() => {
    return cities.map((c) => {
      const id = String(c.id || c._id || '');
      const cityName = c.name || c.city_name || c.label || id;
      const stateName = c.state_name || c.state || '';
      return {
        id,
        label: cityName,
        sublabel: stateName ? String(stateName) : undefined,
        raw: c,
      };
    });
  }, [cities]);

  // Format vehicle types for SelectionPickerModal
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

  // Format material types for SelectionPickerModal
  const materialPickerItems = useMemo<SelectionPickerItem[]>(() => {
    return materialTypes.map((m) => {
      const id = String(m.id || (m as any)._id || '');
      return {
        id,
        label: m.name,
        sublabel: m.is_hazardous ? 'Hazardous Cargo' : undefined,
        raw: m,
      };
    });
  }, [materialTypes]);

  // Form Submission Handler
  const handleSearchPress = useCallback(() => {
    setValidationError(null);

    // Validate numeric max payload if entered
    if (maxPayload.trim()) {
      const numPayload = Number(maxPayload.trim());
      if (isNaN(numPayload) || numPayload <= 0) {
        setValidationError('Please enter a valid positive number for Maximum Load.');
        return;
      }
    }

    const effectiveSourceText = sourceAddressText.trim() || sourceCity?.label || '';
    const effectiveDestText = destAddressText.trim() || destCity?.label || '';

    // Build parameter snapshot matching backend contract
    const params: DriverSearchParams = {
      source_city_id: sourceCity?.id || '',
      destination_city_id: destCity?.id || '',
      type_of_material: material?.label || '',
      nature_of_material: nature?.label || '',
      source_datetime_from: sourceDate || '',
      max_payload: maxPayload.trim() ? Number(maxPayload.trim()) : '',
      load_unit: loadUnit?.id || '',
      vehicle_type: truckType?.label || '',
      source_city: sourceCity?.label || '',
      destination_city: destCity?.label || '',
      source_address: effectiveSourceText,
      destination_address: effectiveDestText,
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    };

    console.log('[SearchTransportersScreen] handleSearchPress firing with params:', params);
    setMakePublicError(null);
    setSubmittedFilters(params);
    setSubmittedPincodes({ source: sourceLocationMeta.pincode, dest: destLocationMeta.pincode });
    // A new search is a new load enquiry, so every transporter starts at "Send Quote"
    setQuoteStates({});
    refetch();
  }, [
    sourceLocationMeta.pincode,
    destLocationMeta.pincode,
    sourceCity,
    sourceAddressText,
    destCity,
    destAddressText,
    material,
    nature,
    sourceDate,
    maxPayload,
    loadUnit,
    truckType,
    refetch,
  ]);

  // Reset Form Handler
  const handleResetPress = useCallback(() => {
    setSourceCity(null);
    setSourceAddressText('');
    setDestCity(null);
    setDestAddressText('');
    setSourceLocationMeta({});
    setDestLocationMeta({});
    setMaterial(null);
    setNature(null);
    setSourceDate('');
    setMaxPayload('');
    setLoadUnit(LOAD_UNIT_OPTIONS[0]);
    setTruckType(null);
    setValidationError(null);
    setMakePublicError(null);
    setSubmittedFilters(null);
    setSubmittedPincodes({});
    setQuoteStates({});
  }, []);

  const resultItems: DriverSearchResultItem[] = searchData?.items || [];

  const quoteRequestMutation = useCreateQuoteRequest();

  // Send Quote: POST /api/loads/quote-requests for one transporter using the submitted search
  const handleSendQuote = useCallback(
    async (transporter: DriverSearchResultItem) => {
      const { id: transporterId, name } = mapTransporterResult(transporter);
      if (!submittedFilters || !transporterId) return;

      const f = submittedFilters;
      const payload = {
        transporter_ids: [transporterId],
        source_city: f.source_city || undefined,
        source_city_id: f.source_city_id || undefined,
        source_pincode: submittedPincodes.source,
        source_address: f.source_address || undefined,
        source_datetime: f.source_datetime_from ? `${f.source_datetime_from}T09:00:00` : undefined,
        destination_city: f.destination_city || undefined,
        destination_city_id: f.destination_city_id || undefined,
        destination_pincode: submittedPincodes.dest,
        destination_address: f.destination_address || undefined,
        type_of_material: f.type_of_material || undefined,
        nature_of_material: f.nature_of_material || undefined,
        max_payload: f.max_payload !== '' && f.max_payload !== undefined ? Number(f.max_payload) : undefined,
        load_unit: f.load_unit ? Number(f.load_unit) || 1 : 1,
        vehicle_type: f.vehicle_type || undefined,
        number_of_vehicles: 1,
      };

      setQuoteStates((prev) => ({ ...prev, [transporterId]: 'sending' }));
      try {
        await quoteRequestMutation.mutateAsync(payload);
        setQuoteStates((prev) => ({ ...prev, [transporterId]: 'sent' }));
      } catch (err: any) {
        setQuoteStates((prev) => ({ ...prev, [transporterId]: 'idle' }));
        Alert.alert(
          'Quote Request Failed',
          formatErrorMessage(err, `Unable to send quote request to ${name}. Please try again.`)
        );
      }
    },
    [submittedFilters, submittedPincodes, quoteRequestMutation]
  );

  // Make Public Load Handler (Submits POST /api/loads/ via TanStack Query useCreateLoad mutation)
  const handleConfirmMakePublic = useCallback(
    async (additional: {
      shipperBudgetMax?: number;
      specialInstructions?: string;
    }) => {
      setMakePublicError(null);

      const effectiveSourceAddress =
        sourceAddressText.trim() || sourceCity?.label || '';
      const effectiveSourceCity =
        sourceCity?.label || sourceAddressText.trim() || 'Origin';
      const effectiveDestAddress =
        destAddressText.trim() || destCity?.label || '';
      const effectiveDestCity =
        destCity?.label || destAddressText.trim() || 'Destination';

      if (!effectiveSourceAddress || !effectiveDestAddress) {
        setMakePublicError('Please provide valid pickup and delivery locations before publishing.');
        return;
      }

      // Calculate distance if coordinates are present
      const distKm = calculateHaversineDistanceKm(
        sourceLocationMeta.latitude,
        sourceLocationMeta.longitude,
        destLocationMeta.latitude,
        destLocationMeta.longitude
      );

      const durationHours = distKm
        ? Math.round((distKm / 50) * 10) / 10
        : undefined;

      let arrivalDatetime: string | undefined;
      if (sourceDate && durationHours) {
        try {
          const departureTime = new Date(`${sourceDate}T09:00:00`);
          const arrivalTime = new Date(
            departureTime.getTime() + durationHours * 3600 * 1000
          );
          arrivalDatetime = arrivalTime.toISOString().slice(0, 19);
        } catch {
          // Ignore date calculation errors
        }
      }

      const payload: CreateLoadPayload = {
        source_address: effectiveSourceAddress,
        source_city: effectiveSourceCity,
        source_state: sourceLocationMeta.state || undefined,
        source_pincode: sourceLocationMeta.pincode || undefined,
        source_latitude: sourceLocationMeta.latitude ?? null,
        source_longitude: sourceLocationMeta.longitude ?? null,
        source_city_id: sourceCity?.id || undefined,

        destination_address: effectiveDestAddress,
        destination_city: effectiveDestCity,
        destination_state: destLocationMeta.state || undefined,
        destination_pincode: destLocationMeta.pincode || undefined,
        destination_latitude: destLocationMeta.latitude ?? null,
        destination_longitude: destLocationMeta.longitude ?? null,
        destination_city_id: destCity?.id || undefined,

        type_of_material: material?.label || undefined,
        nature_of_material: nature?.label || undefined,
        max_payload: maxPayload.trim() ? Number(maxPayload.trim()) : undefined,
        load_unit: loadUnit?.id ? Number(loadUnit.id) || 1 : 1,
        vehicle_type: truckType?.label || undefined,
        source_datetime: sourceDate ? `${sourceDate}T09:00:00` : undefined,

        shipper_budget_max: additional.shipperBudgetMax,
        special_instructions: additional.specialInstructions,
        estimated_distance_km: distKm,
        estimated_duration_hours: durationHours,
        estimated_arrival_datetime: arrivalDatetime,
      };

      try {
        console.log('[SearchTransportersScreen] Submitting createLoad payload:', payload);
        const response = await createLoadMutation.mutateAsync(payload);
        console.log('[SearchTransportersScreen] createLoad response:', response);

        setIsMakePublicModalOpen(false);

        const loadRef =
          response.load_number ||
          response.data?.load_number ||
          response.load_id ||
          response.data?.load_id ||
          response.data?._id ||
          response._id ||
          '';

        Alert.alert(
          'Load Published Successfully',
          loadRef
            ? `Your public load (${loadRef}) has been created and is now visible to transporters.`
            : 'Your load has been published publicly and is now visible to transporters.',
          [
            {
              text: 'View My Loads',
              onPress: () => navigation.navigate('Loads'),
            },
            {
              text: 'OK',
              style: 'cancel',
            },
          ]
        );
      } catch (err: any) {
        console.error('[SearchTransportersScreen] Error creating public load:', err);
        const formattedErr = formatErrorMessage(
          err,
          'Unable to make load public. Please check your network and try again.'
        );
        setMakePublicError(formattedErr);
      }
    },
    [
      sourceAddressText,
      sourceCity,
      destAddressText,
      destCity,
      sourceLocationMeta,
      destLocationMeta,
      material,
      nature,
      maxPayload,
      loadUnit,
      truckType,
      sourceDate,
      createLoadMutation,
      navigation,
    ]
  );

  const userInitials = profile
    ? [profile.first_name?.[0], profile.last_name?.[0]].filter(Boolean).join('').toUpperCase() || 'SH'
    : 'SH';

  const userName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              }
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Sidebar menu"
          >
            <SidebarLayoutIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Search Load</Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('Notifications')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <View style={styles.bellWrapper}>
              <BellIcon width={ms(18)} height={mvs(18)} color="#475569" />
              {hasUnread && <View style={styles.notificationDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileAvatarBtn}
            onPress={() => setIsProfileSheetVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="User Profile"
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{userInitials}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section with Aerial Truck Fleet Background */}
          <ImageBackground
            source={require('../../assets/images/search_bg.jpg')}
            style={styles.heroBackground}
            resizeMode="cover"
          >
            {/* Dark Translucent Overlay */}
            <View style={styles.heroOverlay}>
              {/* Centered Heading */}
              <Text style={styles.heroHeading}>We are here to ship your Consignment</Text>

              {/* Translucent Dark Search Panel */}
              <View style={styles.searchPanel}>
                {/* Field 1: Source Location (Google Autocomplete) */}
                <TouchableOpacity
                  style={styles.inputPill}
                  onPress={() => setIsSourceModalOpen(true)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Select source location"
                >
                  <PinIcon width={ms(16)} height={mvs(16)} color="#64748B" />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pillLocationText,
                      !(sourceAddressText || sourceCity) && styles.placeholderText,
                    ]}
                  >
                    {sourceAddressText || sourceCity?.label || 'Source location'}
                  </Text>
                  {Boolean(sourceAddressText || sourceCity) && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setSourceCity(null);
                        setSourceAddressText('');
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel="Clear source location"
                    >
                      <RedCrossIcon width={ms(13)} height={mvs(13)} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>

                {/* Field 2: Destination Location (Google Autocomplete) */}
                <TouchableOpacity
                  style={styles.inputPill}
                  onPress={() => setIsDestModalOpen(true)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Select destination location"
                >
                  <PinIcon width={ms(16)} height={mvs(16)} color="#64748B" />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pillLocationText,
                      !(destAddressText || destCity) && styles.placeholderText,
                    ]}
                  >
                    {destAddressText || destCity?.label || 'Destination location'}
                  </Text>
                  {Boolean(destAddressText || destCity) && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setDestCity(null);
                        setDestAddressText('');
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel="Clear destination location"
                    >
                      <RedCrossIcon width={ms(13)} height={mvs(13)} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>

                {/* 2-Column Responsive Row: Material & Nature */}
                <View style={styles.fieldRow}>
                  {/* Field 3: Material */}
                  <TouchableOpacity
                    style={[styles.inputPill, styles.halfPill]}
                    onPress={() => setIsMaterialModalOpen(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Select material"
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownValueText,
                        !material && styles.placeholderText,
                      ]}
                    >
                      {material ? material.label : 'Material'}
                    </Text>
                    <ChevronDownIcon width={ms(13)} height={mvs(13)} color="#64748B" />
                  </TouchableOpacity>

                  {/* Field 4: Nature */}
                  <TouchableOpacity
                    style={[styles.inputPill, styles.halfPill]}
                    onPress={() => setIsNatureModalOpen(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Select material nature"
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownValueText,
                        !nature && styles.placeholderText,
                      ]}
                    >
                      {nature ? nature.label : 'Nature'}
                    </Text>
                    <ChevronDownIcon width={ms(13)} height={mvs(13)} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {/* 2-Column Responsive Row: Date & Max Load */}
                <View style={styles.fieldRow}>
                  {/* Field 5: Source Date */}
                  <TouchableOpacity
                    style={[styles.inputPill, styles.halfPill]}
                    onPress={() => setIsDateModalOpen(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Select source date"
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownValueText,
                        !sourceDate && styles.placeholderText,
                      ]}
                    >
                      {sourceDate ? formatDisplayDate(sourceDate) : 'dd/mm/yyyy'}
                    </Text>
                    <CalendarIcon width={ms(15)} height={mvs(15)} color="#64748B" />
                  </TouchableOpacity>

                  {/* Field 6: Maximum Load */}
                  <View style={[styles.inputPill, styles.halfPill]}>
                    <TextInput
                      style={styles.pillTextInput}
                      placeholder="Max Load"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={maxPayload}
                      onChangeText={setMaxPayload}
                    />
                  </View>
                </View>

                {/* 2-Column Responsive Row: Load Unit & Truck Type */}
                <View style={styles.fieldRow}>
                  {/* Field 7: Load Unit */}
                  <TouchableOpacity
                    style={[styles.inputPill, styles.halfPill]}
                    onPress={() => setIsUnitModalOpen(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Select load unit"
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownValueText,
                        !loadUnit && styles.placeholderText,
                      ]}
                    >
                      {loadUnit ? loadUnit.label : 'Unit'}
                    </Text>
                    <ChevronDownIcon width={ms(13)} height={mvs(13)} color="#64748B" />
                  </TouchableOpacity>

                  {/* Field 8: Truck Type */}
                  <TouchableOpacity
                    style={[styles.inputPill, styles.halfPill]}
                    onPress={() => setIsTruckModalOpen(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Select truck type"
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.dropdownValueText,
                        !truckType && styles.placeholderText,
                      ]}
                    >
                      {truckType ? truckType.label : 'Truck Type'}
                    </Text>
                    <ChevronDownIcon width={ms(13)} height={mvs(13)} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {/* Validation Error Banner */}
                {validationError && (
                  <View style={styles.validationErrorBanner}>
                    <Text style={styles.validationErrorText}>{validationError}</Text>
                  </View>
                )}

                {/* Action Buttons Row: Reset & Search Transport */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.resetButton}
                    onPress={handleResetPress}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel="Reset filters"
                  >
                    <Text style={styles.resetButtonText}>Reset</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.searchButton, isSearching && styles.searchButtonDisabled]}
                    onPress={handleSearchPress}
                    activeOpacity={0.85}
                    disabled={isSearching}
                    accessibilityRole="button"
                    accessibilityLabel="Search Transport"
                  >
                    {isSearching ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.searchButtonText}>Search Transport</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ImageBackground>

          {/* Results Section */}
          <View style={styles.resultsContainer}>
            {/* 1. Pre-search Initial State (No search API hit on mount/useEffect) */}
            {submittedFilters === null && (
              <View style={styles.initialContainer}>
                <View style={styles.initialIconCircle}>
                  <TruckIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
                </View>
                <Text style={styles.initialTitle}>Ready to Find Verified Transporters</Text>
                <Text style={styles.initialSubtitle}>
                  Select your desired source, destination, or truck type above and tap Search Transport to view real-time available transporters.
                </Text>
              </View>
            )}

            {/* 2. Loading State */}
            {submittedFilters !== null && isSearching && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#DC2626" />
                <Text style={styles.loadingText}>Searching available transporters...</Text>
              </View>
            )}

            {/* 3. Error State */}
            {submittedFilters !== null && !isSearching && isError && (
              <LoadsErrorState
                errorMessage={formatErrorMessage(
                  error,
                  'Failed to fetch transporters matching your search criteria. Please try again.'
                )}
                onRetry={refetch}
              />
            )}

            {/* 4. Empty Results State (Follows Transporter workflow with Make It Public CTA) */}
            {submittedFilters !== null && !isSearching && !isError && resultItems.length === 0 && (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <GlobeIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
                </View>
                <Text style={styles.emptyTitle}>No Transporters Found</Text>
                <Text style={styles.emptySubtitle}>
                  We couldn't find any transporters matching your search. Would you like to make this request public so eligible transporters can discover it?
                </Text>
                <View style={styles.emptyActionsRow}>
                  <TouchableOpacity
                    style={styles.makePublicEmptyBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setMakePublicError(null);
                      setIsMakePublicModalOpen(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Make Public"
                  >
                    <GlobeIcon width={ms(15)} height={mvs(15)} color="#FFFFFF" />
                    <Text style={styles.makePublicEmptyBtnText}>Make Public</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.clearFilterBtn}
                    activeOpacity={0.8}
                    onPress={handleResetPress}
                    accessibilityRole="button"
                    accessibilityLabel="Clear Filters"
                  >
                    <Text style={styles.clearFilterBtnText}>Clear Filters</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 4. Successful Results List */}
            {!isSearching && !isError && resultItems.length > 0 && (
              <View style={styles.resultsList}>
                <View style={styles.resultsHeaderRow}>
                  <Text style={styles.resultsTitle}>
                    Available Transporters ({searchData?.total ?? resultItems.length})
                  </Text>
                </View>

                {resultItems.map((item, index) => (
                  <TransporterResultCard
                    key={item.id || item._id || item.transporter_id || `transporter-${index}`}
                    item={item}
                    quoteState={quoteStates[mapTransporterResult(item).id] ?? 'idle'}
                    onSendQuote={handleSendQuote}
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Places Autocomplete Modals for Source & Destination */}
      <LocationAutocompleteModal
        visible={isSourceModalOpen}
        title="Select Source Location"
        initialQuery={sourceAddressText || sourceCity?.label || ''}
        placeholder="Search pickup city, hub, or address..."
        popularCities={cityPickerItems}
        onSelect={(result) => {
          setSourceAddressText(result.address);
          setSourceCity({
            id: result.cityId || '',
            label: result.cityName,
          });
          const pinMatch = result.address.match(/\b\d{6}\b/);
          const matchedCity = cities.find(
            (c) => String(c.id || c._id) === result.cityId || c.name === result.cityName
          );
          setSourceLocationMeta({
            state: matchedCity?.state_name || matchedCity?.state,
            pincode: pinMatch ? pinMatch[0] : (matchedCity?.pincode ? String(matchedCity.pincode) : undefined),
          });
          if (result.placeId) {
            fetchPlaceDetails(result.placeId).then((details) => {
              if (details) {
                setSourceLocationMeta((prev) => ({
                  ...prev,
                  state: details.state || prev.state,
                  pincode: details.pincode || prev.pincode,
                  latitude: details.latitude,
                  longitude: details.longitude,
                }));
              }
            });
          }
          setIsSourceModalOpen(false);
        }}
        onClose={() => setIsSourceModalOpen(false)}
      />

      <LocationAutocompleteModal
        visible={isDestModalOpen}
        title="Select Destination Location"
        initialQuery={destAddressText || destCity?.label || ''}
        placeholder="Search delivery city, hub, or address..."
        popularCities={cityPickerItems}
        onSelect={(result) => {
          setDestAddressText(result.address);
          setDestCity({
            id: result.cityId || '',
            label: result.cityName,
          });
          const pinMatch = result.address.match(/\b\d{6}\b/);
          const matchedCity = cities.find(
            (c) => String(c.id || c._id) === result.cityId || c.name === result.cityName
          );
          setDestLocationMeta({
            state: matchedCity?.state_name || matchedCity?.state,
            pincode: pinMatch ? pinMatch[0] : (matchedCity?.pincode ? String(matchedCity.pincode) : undefined),
          });
          if (result.placeId) {
            fetchPlaceDetails(result.placeId).then((details) => {
              if (details) {
                setDestLocationMeta((prev) => ({
                  ...prev,
                  state: details.state || prev.state,
                  pincode: details.pincode || prev.pincode,
                  latitude: details.latitude,
                  longitude: details.longitude,
                }));
              }
            });
          }
          setIsDestModalOpen(false);
        }}
        onClose={() => setIsDestModalOpen(false)}
      />

      <SelectionPickerModal
        visible={isMaterialModalOpen}
        title="Select Material"
        items={materialPickerItems}
        selectedId={material?.id}
        isLoading={isMaterialsLoading}
        onSelect={(item) => {
          setMaterial(item);
          setIsMaterialModalOpen(false);
        }}
        onClose={() => setIsMaterialModalOpen(false)}
      />

      <SelectionPickerModal
        visible={isNatureModalOpen}
        title="Select Nature of Material"
        items={NATURE_OF_MATERIAL_OPTIONS}
        selectedId={nature?.id}
        onSelect={(item) => {
          setNature(item);
          setIsNatureModalOpen(false);
        }}
        onClose={() => setIsNatureModalOpen(false)}
      />

      <SelectionPickerModal
        visible={isUnitModalOpen}
        title="Select Load Unit"
        items={LOAD_UNIT_OPTIONS}
        selectedId={loadUnit?.id}
        onSelect={(item) => {
          setLoadUnit(item);
          setIsUnitModalOpen(false);
        }}
        onClose={() => setIsUnitModalOpen(false)}
      />

      <SelectionPickerModal
        visible={isTruckModalOpen}
        title="Select Truck Type"
        items={vehiclePickerItems}
        selectedId={truckType?.id}
        isLoading={isVehiclesLoading}
        onSelect={(item) => {
          setTruckType(item);
          setIsTruckModalOpen(false);
        }}
        onClose={() => setIsTruckModalOpen(false)}
      />

      <DatePickerModal
        visible={isDateModalOpen}
        title="Select Source Date"
        value={sourceDate}
        onSelect={(selected) => {
          setSourceDate(selected);
          setIsDateModalOpen(false);
        }}
        onClose={() => setIsDateModalOpen(false)}
      />

      {/* Make Public Confirmation Modal (Prompting user confirmation before POST /api/loads/) */}
      <MakePublicConfirmationModal
        visible={isMakePublicModalOpen}
        onClose={() => {
          if (!createLoadMutation.isPending) {
            setIsMakePublicModalOpen(false);
            setMakePublicError(null);
          }
        }}
        onConfirm={handleConfirmMakePublic}
        isPending={createLoadMutation.isPending}
        errorMessage={makePublicError}
        loadDetails={{
          sourceAddress: sourceAddressText.trim() || sourceCity?.label || '',
          sourceCity: sourceCity?.label || sourceAddressText.trim() || 'Origin',
          sourceState: sourceLocationMeta.state,
          destinationAddress: destAddressText.trim() || destCity?.label || '',
          destinationCity: destCity?.label || destAddressText.trim() || 'Destination',
          destinationState: destLocationMeta.state,
          materialType: material?.label,
          natureOfMaterial: nature?.label,
          vehicleType: truckType?.label,
          maxPayload: maxPayload.trim(),
          loadUnitLabel: loadUnit?.label,
          sourceDate: sourceDate,
          estimatedDistanceKm: calculateHaversineDistanceKm(
            sourceLocationMeta.latitude,
            sourceLocationMeta.longitude,
            destLocationMeta.latitude,
            destLocationMeta.longitude
          ),
        }}
      />

      <ProfileBottomSheet
        visible={isProfileSheetVisible}
        onClose={() => setIsProfileSheetVisible(false)}
        onViewProfile={() => navigation.navigate('Profile')}
        onLogout={logout}
        userInitials={userInitials}
        userName={userName || undefined}
        userEmail={profile?.email}
        userRole="shipper"
      />
    </SafeAreaView>
  );
};

export default SearchTransportersScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flexOne: {
    flex: 1,
  },
  topHeader: {
    height: mvs(52),
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  iconButton: {
    width: ms(36),
    height: ms(36),
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: mvs(-2),
    right: ms(-2),
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
  },
  profileAvatarBtn: {
    marginLeft: ms(2),
  },
  avatarCircle: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: mvs(32),
  },
  heroBackground: {
    width: '100%',
  },
  heroOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
    paddingHorizontal: ms(14),
    paddingTop: mvs(24),
    paddingBottom: mvs(24),
  },
  heroHeading: {
    fontFamily: FontFamily.bold,
    fontSize: rf(19),
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: mvs(18),
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  searchPanel: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: ms(16),
    padding: ms(14),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: mvs(10),
  },
  fieldRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  inputPill: {
    height: mvs(42),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    paddingHorizontal: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  halfPill: {
    flex: 1,
    justifyContent: 'space-between',
  },
  pillTextInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
    height: '100%',
  },
  pillLocationText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
  },
  dropdownValueText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
  },
  placeholderText: {
    color: '#94A3B8',
  },
  validationErrorBanner: {
    backgroundColor: '#FDE8E8',
    borderRadius: ms(8),
    paddingVertical: mvs(6),
    paddingHorizontal: ms(12),
    borderWidth: 1,
    borderColor: '#F87171',
  },
  validationErrorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#DC2626',
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: ms(10),
    marginTop: mvs(4),
  },
  resetButton: {
    flex: 1,
    height: mvs(42),
    borderRadius: ms(8),
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: 'rgba(30, 41, 59, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  searchButton: {
    flex: 1.4,
    height: mvs(42),
    borderRadius: ms(8),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  searchButtonDisabled: {
    opacity: 0.7,
  },
  searchButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  resultsContainer: {
    paddingTop: mvs(16),
  },
  loadingContainer: {
    paddingVertical: mvs(36),
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#64748B',
  },
  resultsList: {
    paddingBottom: mvs(16),
  },
  resultsHeaderRow: {
    paddingHorizontal: ms(18),
    marginBottom: mvs(12),
  },
  resultsTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  initialContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(24),
    marginHorizontal: ms(16),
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
    marginHorizontal: ms(16),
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
});
