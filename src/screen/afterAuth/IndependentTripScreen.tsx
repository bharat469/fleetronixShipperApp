import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path, Circle } from 'react-native-svg';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import { formatErrorMessage } from '../../helpers/errorHelper';
import { formatShortDate, getDeviceLocalDate } from '../../helpers/dateUtils';
import ProfileBottomSheet from '../../components/common/ProfileBottomSheet';
import { SidebarLayoutIcon, BellIcon, PinIcon, CalendarIcon } from '../../helpers/svgs';
import SelectionPickerModal, { SelectionPickerItem } from '../../components/common/SelectionPickerModal';
import CalendarPicker from '../../components/common/CalendarPicker';
import { useTransporterDrawer } from '../../components/navigation/TransporterDrawerContext';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';
import { useNotificationUnreadCount } from '../../hooks/notifications/useNotificationUnreadCount';
import { useMaterialTypes } from '../../hooks/master/useMaterialTypes';
import { useCities } from '../../hooks/master/useCities';
import { useNatureOfMaterials } from '../../hooks/master/useCompanyMasters';
import {
  useIndependentShippers,
  useCreateIndependentTrip,
  SHIPPER_SEARCH_MIN_CHARS,
} from '../../hooks/independent/useIndependentTrip';
import { CreateIndependentTripPayload, IndependentShipper } from '../../types/independentTrip';

/** Load unit codes used across the app (1 KG, 2 Ton, 3 Quintal, 4 LBS) */
const LOAD_UNIT_OPTIONS: SelectionPickerItem[] = [
  { id: '1', label: 'KG' },
  { id: '2', label: 'Ton' },
  { id: '3', label: 'Quintal' },
  { id: '4', label: 'LBS' },
];

// Same pickup time the app already sends for loads (Search Transporters / Make Public)
const SOURCE_TIME = '09:00:00';
const SHIPPER_SEARCH_DEBOUNCE_MS = 350;

export interface IndependentTripForm {
  shipper: IndependentShipper | null;
  shipperCompanyName: string;
  shipperContactPerson: string;
  shipperMobile: string;
  fromCity: SelectionPickerItem | null;
  toCity: SelectionPickerItem | null;
  sourceAddress: string;
  destinationAddress: string;
  materialType: SelectionPickerItem | null;
  fromDate: string; // YYYY-MM-DD
  natureOfMaterial: SelectionPickerItem | null;
  maxLoad: string;
  loadUnit: SelectionPickerItem | null;
  fleetRent: string;
  toll: string;
  driver: string;
  taxes: string;
}

export const EMPTY_FORM: IndependentTripForm = {
  shipper: null,
  shipperCompanyName: '',
  shipperContactPerson: '',
  shipperMobile: '',
  fromCity: null,
  toCity: null,
  sourceAddress: '',
  destinationAddress: '',
  materialType: null,
  fromDate: '',
  natureOfMaterial: null,
  maxLoad: '',
  loadUnit: null,
  fleetRent: '',
  toll: '',
  driver: '',
  taxes: '',
};

const amount = (v: string) => {
  const n = parseFloat(String(v).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
};

/** Fleet rent + toll + driver + taxes (other charges are not on the form, so 0) */
export const calculateTotalAgreed = (form: IndependentTripForm) =>
  amount(form.fleetRent) + amount(form.toll) + amount(form.driver) + amount(form.taxes);

export type FormErrors = Partial<Record<keyof IndependentTripForm, string>>;

/** Required-field validation (fields marked * on the screen) */
export const validateIndependentTrip = (form: IndependentTripForm): FormErrors => {
  const errors: FormErrors = {};
  if (!form.shipperCompanyName.trim()) errors.shipperCompanyName = 'Shipper company name is required';
  if (!form.shipperContactPerson.trim()) errors.shipperContactPerson = 'Contact person is required';
  const mobileDigits = form.shipperMobile.replace(/\D/g, '');
  if (!mobileDigits) errors.shipperMobile = 'Mobile number is required';
  else if (mobileDigits.length !== 10) errors.shipperMobile = 'Enter a valid 10-digit mobile number';
  if (!form.fromCity) errors.fromCity = 'Select the From city';
  if (!form.toCity) errors.toCity = 'Select the To city';
  if (!form.sourceAddress.trim()) errors.sourceAddress = 'Source address is required';
  if (!form.destinationAddress.trim()) errors.destinationAddress = 'Destination address is required';
  if (!form.materialType) errors.materialType = 'Select a material type';
  if (!form.fromDate) errors.fromDate = 'Select the from date';
  if (!form.natureOfMaterial) errors.natureOfMaterial = 'Select the nature of material';
  if (!form.maxLoad.trim()) errors.maxLoad = 'Max load is required';
  else if (!(amount(form.maxLoad) > 0)) errors.maxLoad = 'Max load must be greater than 0';
  if (!form.loadUnit) errors.loadUnit = 'Select a load unit';
  return errors;
};

/** POST /api/independent/trips body from the form (no placeholder or sample values) */
export const buildIndependentTripPayload = (form: IndependentTripForm): CreateIndependentTripPayload => {
  const payload: CreateIndependentTripPayload = {
    shipper_company_name: form.shipperCompanyName.trim(),
    shipper_contact_person: form.shipperContactPerson.trim(),
    shipper_mobile: form.shipperMobile.replace(/\D/g, ''),
    source_city_id: form.fromCity!.id,
    destination_city_id: form.toCity!.id,
    source_address: form.sourceAddress.trim(),
    destination_address: form.destinationAddress.trim(),
    source_pincode: '',
    destination_pincode: '',
    type_of_material: form.materialType!.label,
    nature_of_material: form.natureOfMaterial!.label,
    max_payload: amount(form.maxLoad),
    load_unit: Number(form.loadUnit!.id),
    source_datetime: `${form.fromDate}T${SOURCE_TIME}`,
    fleet_rent: amount(form.fleetRent),
    toll: amount(form.toll),
    driver: amount(form.driver),
    taxes: amount(form.taxes),
    other_charges: 0,
    gst_percentage: 0,
    advance_percentage: 0,
    total_amount_agreed: calculateTotalAgreed(form),
  };
  if (form.shipper?.shipper_id) payload.shipper_id = form.shipper.shipper_id;
  if (form.shipper?.email) payload.shipper_email = form.shipper.email;
  return payload;
};

/* ------------------------------------------------------------------ */

const BORDER = '#9CA3AF';
const LABEL = '#6B7280';

const ProfileCircleIcon: React.FC = () => (
  <Svg width={ms(22)} height={ms(22)} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#111827" strokeWidth={1.8} />
    <Circle cx="12" cy="10" r="3.2" stroke="#111827" strokeWidth={1.8} />
    <Path d="M6.5 18.2c1.3-2.1 3.2-3.2 5.5-3.2s4.2 1.1 5.5 3.2" stroke="#111827" strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const Caret: React.FC = () => (
  <Svg width={ms(12)} height={ms(12)} viewBox="0 0 24 24">
    <Path d="M6 9l6 6 6-6z" fill="#4B5563" />
  </Svg>
);

/** Section heading outside its white card, as in the design */
const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionCard}>{children}</View>
  </View>
);

/**
 * Outlined field: the label sits inside the box ("From City*") and floats onto the
 * border once focused or filled. Pass onPress for dropdown/date fields.
 */
const OutlinedField: React.FC<{
  label: string;
  required?: boolean;
  value: string;
  onChangeText?: (v: string) => void;
  onPress?: () => void;
  placeholder?: string; // shown with a floated label, e.g. "-- Select --"
  alwaysFloat?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
  editable?: boolean;
  maxLength?: number;
  onFocus?: () => void;
  rightAccessory?: React.ReactNode;
  testID?: string;
}> = ({
  label,
  required,
  value,
  onChangeText,
  onPress,
  placeholder,
  alwaysFloat,
  leftIcon,
  rightIcon,
  error,
  keyboardType,
  editable = true,
  maxLength,
  onFocus,
  rightAccessory,
  testID,
}) => {
  const [focused, setFocused] = useState(false);
  const floated = alwaysFloat || focused || value.length > 0;
  const labelText = `${label}${required ? '*' : ''}`;

  const box = (
    <View
      style={[
        styles.fieldBox,
        focused && styles.fieldBoxFocused,
        error ? styles.fieldBoxError : null,
        !editable && styles.fieldBoxReadOnly,
      ]}
    >
      {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
      {onPress ? (
        <Text style={[styles.fieldText, !value && styles.fieldPlaceholder]} numberOfLines={1}>
          {value || (floated ? placeholder || '' : '')}
        </Text>
      ) : (
        <TextInput
          style={styles.fieldText}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => setFocused(false)}
          placeholder={floated ? placeholder : undefined}
          placeholderTextColor={LABEL}
          keyboardType={keyboardType}
          editable={editable}
          maxLength={maxLength}
          testID={testID}
        />
      )}
      {rightAccessory}
      {rightIcon ? <View style={styles.rightIcon}>{rightIcon}</View> : null}

      {/* Label: inside the box when empty, notched on the border when floated */}
      <Text
        pointerEvents="none"
        style={[
          floated ? styles.labelFloated : styles.labelInside,
          !floated && leftIcon ? styles.labelInsideWithIcon : null,
          error ? styles.labelError : null,
        ]}
        numberOfLines={1}
      >
        {labelText}
      </Text>
    </View>
  );

  return (
    <View style={styles.fieldGroup}>
      {onPress ? (
        <TouchableOpacity activeOpacity={0.7} onPress={onPress} testID={testID}>
          {box}
        </TouchableOpacity>
      ) : (
        box
      )}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

/** Quotation row: label on the left, ₹ amount input on the right */
const AmountRow: React.FC<{ label: string; value: string; onChangeText: (v: string) => void; testID: string }> = ({
  label,
  value,
  onChangeText,
  testID,
}) => (
  <View style={styles.amountRow}>
    <Text style={styles.amountLabel}>{label}</Text>
    <View style={styles.amountBox}>
      <Text style={styles.rupee}>₹</Text>
      <TextInput
        style={styles.amountInput}
        value={value}
        onChangeText={onChangeText}
        placeholder="Enter amount"
        placeholderTextColor={LABEL}
        keyboardType="decimal-pad"
        testID={testID}
      />
    </View>
  </View>
);

type PickerKey = 'fromCity' | 'toCity' | 'materialType' | 'natureOfMaterial' | 'loadUnit' | null;

export const IndependentTripScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { openDrawer } = useTransporterDrawer();
  const { data: profile } = useUserProfileQuery();
  const { logout } = useLogout();
  const { hasUnread } = useNotificationUnreadCount();
  const [isProfileSheetVisible, setIsProfileSheetVisible] = useState(false);

  const [form, setForm] = useState<IndependentTripForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [openPicker, setOpenPicker] = useState<PickerKey>(null);
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [shipperQuery, setShipperQuery] = useState('');
  const [debouncedShipperQuery, setDebouncedShipperQuery] = useState('');
  const [showShipperResults, setShowShipperResults] = useState(false);

  const { data: materialTypes = [], isLoading: isMaterialsLoading } = useMaterialTypes();
  const { data: natureOfMaterials = [], isLoading: isNatureLoading } = useNatureOfMaterials();
  const { data: cities = [], isLoading: isCitiesLoading } = useCities();
  const { data: shipperResults = [], isFetching: isSearchingShippers } =
    useIndependentShippers(debouncedShipperQuery);
  const createTrip = useCreateIndependentTrip();

  // Debounce the shipper search text
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedShipperQuery(shipperQuery.trim()), SHIPPER_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [shipperQuery]);

  const cityItems = useMemo(
    () =>
      cities.map((c) => ({
        id: String(c.id || c._id),
        label: String(c.name || c.city_name || c.label || ''),
        sublabel: c.state_name || undefined,
      })),
    [cities]
  );
  const materialItems = useMemo(
    () => materialTypes.map((m) => ({ id: String(m.id), label: m.name })),
    [materialTypes]
  );
  const natureItems = useMemo(
    () => natureOfMaterials.map((n) => ({ id: String(n.id), label: n.name })),
    [natureOfMaterials]
  );

  const total = calculateTotalAgreed(form);

  const update = <K extends keyof IndependentTripForm>(key: K, value: IndependentTripForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // Typing a company name starts a new shipper (clears any selected one)
  const handleCompanyNameChange = (text: string) => {
    setShipperQuery(text);
    setShowShipperResults(true);
    setForm((prev) =>
      prev.shipper
        ? { ...prev, shipper: null, shipperCompanyName: text, shipperContactPerson: '', shipperMobile: '' }
        : { ...prev, shipperCompanyName: text }
    );
    if (errors.shipperCompanyName) setErrors((prev) => ({ ...prev, shipperCompanyName: undefined }));
  };

  const handleSelectShipper = (shipper: IndependentShipper) => {
    setForm((prev) => ({
      ...prev,
      shipper,
      shipperCompanyName: shipper.company_name || '',
      shipperContactPerson: shipper.contact_person || '',
      shipperMobile: shipper.mobile || '',
    }));
    setShipperQuery(shipper.company_name || '');
    setShowShipperResults(false);
    setErrors((prev) => ({
      ...prev,
      shipperCompanyName: undefined,
      shipperContactPerson: undefined,
      shipperMobile: undefined,
    }));
  };

  const handleSubmit = () => {
    const nextErrors = validateIndependentTrip(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    createTrip.mutate(buildIndependentTripPayload(form), {
      onSuccess: (res) => {
        const loadRef = res?.data?.load_number || res?.load_number;
        setForm(EMPTY_FORM);
        setShipperQuery('');
        setDebouncedShipperQuery('');
        Alert.alert(
          'Trip Created',
          loadRef
            ? `Independent trip ${loadRef} has been created and is ready for trip assignment.`
            : 'Independent trip has been created and is ready for trip assignment.',
          [
            { text: 'OK', style: 'cancel' },
            { text: 'View Loads', onPress: () => navigation.navigate('HomeTabs', { screen: 'Loads' }) },
          ]
        );
      },
      // Keep the form values so the user can correct and resubmit
      onError: (err) =>
        Alert.alert('Trip Creation Failed', formatErrorMessage(err, 'Could not create the trip. Please try again.')),
    });
  };

  const userInitials = profile
    ? [profile.first_name?.[0], profile.last_name?.[0]].filter(Boolean).join('').toUpperCase() || 'TR'
    : 'TR';
  const userName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  const pickerConfig: Record<Exclude<PickerKey, null>, { title: string; items: SelectionPickerItem[]; loading: boolean }> = {
    fromCity: { title: 'Select From City', items: cityItems, loading: isCitiesLoading },
    toCity: { title: 'Select To City', items: cityItems, loading: isCitiesLoading },
    materialType: { title: 'Select Material Type', items: materialItems, loading: isMaterialsLoading },
    natureOfMaterial: { title: 'Select Nature of Material', items: natureItems, loading: isNatureLoading },
    loadUnit: { title: 'Select Load Unit', items: LOAD_UNIT_OPTIONS, loading: false },
  };

  const isShipperSelected = Boolean(form.shipper);
  const showSuggestions =
    showShipperResults && !isShipperSelected && shipperQuery.trim().length >= SHIPPER_SEARCH_MIN_CHARS;
  const pin = <PinIcon width={ms(17)} height={ms(17)} color="#4B5563" />;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Header: sidebar menu, title, notifications, profile (as in the design) */}
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={openDrawer} style={styles.headerIconBtn} testID="independent-trip-menu">
          <SidebarLayoutIcon width={ms(20)} height={ms(20)} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Independent Trip Creation
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Notifications')}
          style={styles.headerIconBtn}
          testID="independent-trip-notifications"
        >
          <View>
            <BellIcon width={ms(20)} height={ms(20)} color="#111827" />
            {hasUnread ? <View style={styles.notificationDot} /> : null}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setIsProfileSheetVisible(true)}
          style={styles.headerIconBtn}
          testID="independent-trip-profile"
        >
          <ProfileCircleIcon />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Basic Details */}
          <Section title="Basic Details">
            <OutlinedField
              label="Shipper Company Name"
              required
              value={form.shipperCompanyName}
              onChangeText={handleCompanyNameChange}
              onFocus={() => setShowShipperResults(true)}
              error={errors.shipperCompanyName}
              rightAccessory={
                isSearchingShippers ? <ActivityIndicator size="small" color="#DC2626" /> : undefined
              }
              testID="shipper-company-input"
            />
            {showSuggestions ? (
              <View style={styles.suggestions} testID="shipper-suggestions">
                {shipperResults.length > 0 ? (
                  shipperResults.map((sh) => (
                    <TouchableOpacity
                      key={sh.shipper_id}
                      style={styles.suggestionRow}
                      onPress={() => handleSelectShipper(sh)}
                      testID={`shipper-option-${sh.shipper_id}`}
                    >
                      <Text style={styles.suggestionTitle}>{sh.company_name}</Text>
                      {sh.contact_person ? <Text style={styles.suggestionSub}>{sh.contact_person}</Text> : null}
                    </TouchableOpacity>
                  ))
                ) : !isSearchingShippers && debouncedShipperQuery === shipperQuery.trim() ? (
                  <Text style={styles.suggestionEmpty}>No matching shipper. A new shipper will be created.</Text>
                ) : null}
              </View>
            ) : null}
            <OutlinedField
              label="Shipper Contact Person"
              required
              value={form.shipperContactPerson}
              onChangeText={(v) => update('shipperContactPerson', v)}
              error={errors.shipperContactPerson}
              editable={!isShipperSelected}
              testID="shipper-contact-input"
            />
            <OutlinedField
              label="Shipper Mobile"
              required
              value={form.shipperMobile}
              onChangeText={(v) => update('shipperMobile', v.replace(/\D/g, ''))}
              keyboardType="phone-pad"
              maxLength={10}
              error={errors.shipperMobile}
              editable={!isShipperSelected}
              testID="shipper-mobile-input"
            />
          </Section>

          {/* 2. Trip Details */}
          <Section title="Trip Details">
            <OutlinedField
              label="From City"
              required
              value={form.fromCity?.label || ''}
              onPress={() => setOpenPicker('fromCity')}
              leftIcon={pin}
              error={errors.fromCity}
              testID="from-city-select"
            />
            <OutlinedField
              label="To City"
              required
              value={form.toCity?.label || ''}
              onPress={() => setOpenPicker('toCity')}
              leftIcon={pin}
              error={errors.toCity}
              testID="to-city-select"
            />
            <OutlinedField
              label="Source Address"
              required
              value={form.sourceAddress}
              onChangeText={(v) => update('sourceAddress', v)}
              leftIcon={pin}
              error={errors.sourceAddress}
              testID="source-address-input"
            />
            <OutlinedField
              label="Destination Address"
              required
              value={form.destinationAddress}
              onChangeText={(v) => update('destinationAddress', v)}
              leftIcon={pin}
              error={errors.destinationAddress}
              testID="destination-address-input"
            />
            <OutlinedField
              label="Material Type"
              required
              value={form.materialType?.label || ''}
              onPress={() => setOpenPicker('materialType')}
              rightIcon={<Caret />}
              error={errors.materialType}
              testID="material-type-select"
            />
            <OutlinedField
              label="From Date"
              required
              value={form.fromDate ? formatShortDate(form.fromDate) : ''}
              onPress={() => setIsDatePickerVisible(true)}
              rightIcon={<CalendarIcon width={ms(20)} height={ms(20)} color="#4B5563" />}
              error={errors.fromDate}
              testID="from-date-select"
            />
            <OutlinedField
              label="Nature of Material"
              required
              value={form.natureOfMaterial?.label || ''}
              placeholder="-- Select --"
              alwaysFloat
              onPress={() => setOpenPicker('natureOfMaterial')}
              rightIcon={<Caret />}
              error={errors.natureOfMaterial}
              testID="nature-select"
            />
            <OutlinedField
              label="Max Load"
              required
              value={form.maxLoad}
              onChangeText={(v) => update('maxLoad', v.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              error={errors.maxLoad}
              testID="max-load-input"
            />
            <OutlinedField
              label="Load Unit"
              required
              value={form.loadUnit?.label || ''}
              onPress={() => setOpenPicker('loadUnit')}
              rightIcon={<Caret />}
              error={errors.loadUnit}
              testID="load-unit-select"
            />
          </Section>

          {/* 3. Quotation */}
          <Section title="Quotation">
            <AmountRow
              label="Fleet rent"
              value={form.fleetRent}
              onChangeText={(v) => update('fleetRent', v.replace(/[^0-9.]/g, ''))}
              testID="quote-fleetRent-input"
            />
            <AmountRow
              label="Toll"
              value={form.toll}
              onChangeText={(v) => update('toll', v.replace(/[^0-9.]/g, ''))}
              testID="quote-toll-input"
            />
            <AmountRow
              label="Driver"
              value={form.driver}
              onChangeText={(v) => update('driver', v.replace(/[^0-9.]/g, ''))}
              testID="quote-driver-input"
            />
            <AmountRow
              label="Taxes"
              value={form.taxes}
              onChangeText={(v) => update('taxes', v.replace(/[^0-9.]/g, ''))}
              testID="quote-taxes-input"
            />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total amount agreed</Text>
              {total > 0 ? (
                <Text style={styles.totalValue}>
                  ₹ <Text testID="quote-total">{total.toLocaleString('en-IN')}</Text>
                </Text>
              ) : (
                <Text style={styles.totalPlaceholder} testID="quote-total">
                  Total sum amount
                </Text>
              )}
            </View>
          </Section>

          {/* 4. Submit */}
          <TouchableOpacity
            style={[styles.submitButton, createTrip.isPending && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={createTrip.isPending}
            activeOpacity={0.85}
            testID="independent-trip-submit"
          >
            {createTrip.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Submit</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Master-data pickers */}
      {openPicker ? (
        <SelectionPickerModal
          visible
          title={pickerConfig[openPicker].title}
          items={pickerConfig[openPicker].items}
          selectedId={(form[openPicker] as SelectionPickerItem | null)?.id}
          isLoading={pickerConfig[openPicker].loading}
          onSelect={(item) => {
            update(openPicker, item);
            setOpenPicker(null);
          }}
          onClose={() => setOpenPicker(null)}
        />
      ) : null}

      {/* From Date picker */}
      <Modal
        visible={isDatePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDatePickerVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsDatePickerVisible(false)}>
          <View style={styles.dateOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.dateSheet}>
                <Text style={styles.dateTitle}>Select From Date</Text>
                <CalendarPicker
                  value={form.fromDate || undefined}
                  minDate={getDeviceLocalDate()}
                  onChange={(date) => {
                    update('fromDate', date);
                    setIsDatePickerVisible(false);
                  }}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <ProfileBottomSheet
        visible={isProfileSheetVisible}
        onClose={() => setIsProfileSheetVisible(false)}
        onViewProfile={() => {
          setIsProfileSheetVisible(false);
          navigation.navigate('Profile');
        }}
        onLogout={logout}
        userInitials={userInitials}
        userName={userName || undefined}
        userEmail={profile?.email}
        userRole="transporter"
      />
    </SafeAreaView>
  );
};

export default IndependentTripScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F7F7' },
  flex: { flex: 1 },

  /* Header */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(12),
    height: mvs(56),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    gap: ms(6),
  },
  headerIconBtn: { padding: ms(6) },
  headerTitle: { flex: 1, fontFamily: FontFamily.bold, fontSize: rf(16), color: '#111827', marginLeft: ms(4) },
  notificationDot: {
    position: 'absolute',
    top: mvs(-1),
    right: ms(-1),
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },

  scrollContent: { paddingHorizontal: ms(16), paddingTop: mvs(18), paddingBottom: mvs(40) },

  /* Sections */
  section: { marginBottom: mvs(20) },
  sectionTitle: { fontFamily: FontFamily.medium, fontSize: rf(16), color: '#111827', marginBottom: mvs(10) },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#EDEDED',
    paddingHorizontal: ms(14),
    paddingTop: mvs(18),
    paddingBottom: mvs(6),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },

  /* Outlined field */
  fieldGroup: { marginBottom: mvs(14) },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: mvs(48),
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: ms(4),
    paddingHorizontal: ms(12),
    backgroundColor: '#FFFFFF',
  },
  fieldBoxFocused: { borderColor: '#DC2626' },
  fieldBoxError: { borderColor: '#DC2626' },
  fieldBoxReadOnly: { backgroundColor: '#F3F4F6' },
  fieldText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(14),
    color: '#111827',
    paddingVertical: 0,
  },
  fieldPlaceholder: { color: '#111827' },
  leftIcon: { marginRight: ms(10) },
  rightIcon: { marginLeft: ms(8) },
  labelInside: {
    position: 'absolute',
    left: ms(12),
    right: ms(36),
    fontFamily: FontFamily.regular,
    fontSize: rf(14),
    color: LABEL,
    letterSpacing: 0.2,
  },
  labelInsideWithIcon: { left: ms(39) },
  labelFloated: {
    position: 'absolute',
    top: mvs(-8),
    left: ms(10),
    paddingHorizontal: ms(4),
    backgroundColor: '#FFFFFF',
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: LABEL,
  },
  labelError: { color: '#DC2626' },
  errorText: { fontFamily: FontFamily.regular, fontSize: rf(11.5), color: '#DC2626', marginTop: mvs(4) },

  /* Shipper suggestions */
  suggestions: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: ms(4),
    marginTop: mvs(-8),
    marginBottom: mvs(14),
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  suggestionRow: {
    paddingHorizontal: ms(12),
    paddingVertical: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  suggestionTitle: { fontFamily: FontFamily.medium, fontSize: rf(13.5), color: '#111827' },
  suggestionSub: { fontFamily: FontFamily.regular, fontSize: rf(12), color: LABEL, marginTop: mvs(1) },
  suggestionEmpty: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: LABEL,
    paddingHorizontal: ms(12),
    paddingVertical: mvs(10),
  },

  /* Quotation */
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: mvs(10),
    gap: ms(12),
  },
  amountLabel: { flex: 1, fontFamily: FontFamily.regular, fontSize: rf(14), color: '#4B5563' },
  amountBox: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    height: mvs(46),
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: ms(4),
    paddingHorizontal: ms(10),
    backgroundColor: '#FFFFFF',
  },
  rupee: { fontFamily: FontFamily.regular, fontSize: rf(13), color: '#4B5563', marginRight: ms(8) },
  amountInput: { flex: 1, fontFamily: FontFamily.regular, fontSize: rf(14), color: '#111827', paddingVertical: 0 },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(12),
  },
  totalLabel: { fontFamily: FontFamily.bold, fontSize: rf(14), color: '#111827' },
  totalValue: { fontFamily: FontFamily.bold, fontSize: rf(14), color: '#111827' },
  totalPlaceholder: { fontFamily: FontFamily.regular, fontSize: rf(14), color: '#4B5563' },

  /* Submit */
  submitButton: {
    height: mvs(48),
    borderRadius: ms(6),
    backgroundColor: '#D14343',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: { opacity: 0.6 },
  submitText: { fontFamily: FontFamily.medium, fontSize: rf(16), color: '#FFFFFF' },

  /* Date picker */
  dateOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: ms(16),
  },
  dateSheet: { backgroundColor: '#FFFFFF', borderRadius: ms(12), padding: ms(14) },
  dateTitle: { fontFamily: FontFamily.bold, fontSize: rf(15), color: '#111827', marginBottom: mvs(10) },
});
