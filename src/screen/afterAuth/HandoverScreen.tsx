import React, { useState, useMemo, useEffect } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  ChevronDownIcon,
  RedCrossIcon,
  UserIcon,
  PinIcon,
  CloudUploadIcon,
  DocumentIcon,
  PdfIcon,
  CheckCircleIcon,
  EyeIcon,
  SearchIcon,
  formatErrorMessage,
} from '../../helpers';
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
  useAvailableDrivers,
  useAvailableFleet,
  useTripHandoverMutation,
  useLoadDetails,
  useLoadTrips,
} from '../../hooks/loads/useTripAssignment';
import { AvailableFleetItem } from '../../types/fleet';
import { AvailableDriverItem } from '../../api/driverApi';
import { AfterAuthParamList } from '../../navigation/types';

type HandoverRouteProp = RouteProp<AfterAuthParamList, 'Handover'>;
type HandoverType = 'both' | 'driver' | 'fleet';

export const HandoverScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<HandoverRouteProp>();
  const {
    loadId,
    tripId: routeTripId,
    shipmentId,
    mode = 'handover',
    breakdownReason,
    shipment,
    load: routeLoad,
    currentLocation: initialLocation,
    currentDriverName: initialDriverName,
    currentDriverId: initialDriverId,
    currentVehicleNumber: initialVehicleNumber,
    currentVehicleType: initialVehicleType,
    currentVehicleTypeId: initialVehicleTypeId,
    currentLoadCapacity: initialLoadCapacity,
    currentActualMaterialLoaded: initialActualMaterialLoaded,
  } = route.params || {};

  // Fetch load details & load trips if not already passed
  const { data: loadDetailsData } = useLoadDetails(loadId);
  const { data: loadTripsData } = useLoadTrips(loadId);

  // Determine active trip ID
  const activeTripId = useMemo(() => {
    if (routeTripId) return routeTripId;
    if (shipment?.trip_id) return shipment.trip_id;
    if (shipment?._id) return shipment._id;
    if (loadTripsData && loadTripsData.length > 0) {
      return loadTripsData[0]._id || loadTripsData[0].trip_id || loadTripsData[0].id;
    }
    return '';
  }, [routeTripId, shipment, loadTripsData]);

  // Derived current fleet details
  const currentDriver = useMemo(() => {
    if (initialDriverName) return initialDriverName;
    if (shipment?.driver?.name) return shipment.driver.name;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.driver_name || trip.driver?.name || trip.driver?.full_name || 'Assigned Driver';
    }
    return 'Assigned Driver';
  }, [initialDriverName, shipment, loadTripsData]);

  const currentVehicleNo = useMemo(() => {
    if (initialVehicleNumber) return initialVehicleNumber;
    if (shipment?.vehicle?.number) return shipment.vehicle.number;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.vehicle_no || trip.vehicle_number || trip.vehicle?.number || 'Assigned Vehicle';
    }
    return 'Assigned Vehicle';
  }, [initialVehicleNumber, shipment, loadTripsData]);

  const currentVehicleTypeName = useMemo(() => {
    if (initialVehicleType) return initialVehicleType;
    if (shipment?.vehicle?.type) return shipment.vehicle.type;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.vehicle_type_name || trip.vehicle_type?.name || 'Commercial Vehicle';
    }
    return 'Commercial Vehicle';
  }, [initialVehicleType, shipment, loadTripsData]);

  const currentCapacity = useMemo(() => {
    if (initialLoadCapacity) return String(initialLoadCapacity);
    if (shipment?.vehicle?.capacity) return `${shipment.vehicle.capacity} tons`;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      if (trip.load_capacity) return `${trip.load_capacity} tons`;
    }
    return '50 tons';
  }, [initialLoadCapacity, shipment, loadTripsData]);

  const currentActualMaterial = useMemo(() => {
    if (initialActualMaterialLoaded) return String(initialActualMaterialLoaded);
    if (shipment?.loadQuantity) return `${shipment.loadQuantity} tons`;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      if (trip.actual_material_loaded) return `${trip.actual_material_loaded} tons`;
    }
    return '48.7 tons';
  }, [initialActualMaterialLoaded, shipment, loadTripsData]);

  // Location handling
  const [driverLocation, setDriverLocation] = useState<string>(() => {
    if (initialLocation) return initialLocation;
    if (shipment?.currentLocationText) return shipment.currentLocationText;
    if (shipment?.source) return `${shipment.source} Hub`;
    return 'Sector 62, Noida Logistics Hub, UP';
  });

  const [isEditingLocation, setIsEditingLocation] = useState(false);

  // Handover Type State: 'both' | 'driver' | 'fleet'
  const [handoverType, setHandoverType] = useState<HandoverType>('both');

  // Form State
  const [selectedFleet, setSelectedFleet] = useState<AvailableFleetItem | null>(null);
  const [loadCapacity, setLoadCapacity] = useState<string>('');
  const [actualMaterialLoaded, setActualMaterialLoaded] = useState<string>('');
  const [selectedDriver, setSelectedDriver] = useState<AvailableDriverItem | null>(null);
  const [driverNameAndType, setDriverNameAndType] = useState<string>('');

  // Modals & Pickers
  const [isVehiclePickerVisible, setIsVehiclePickerVisible] = useState(false);
  const [isDriverPickerVisible, setIsDriverPickerVisible] = useState(false);
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState('');
  const [driverSearchQuery, setDriverSearchQuery] = useState('');

  // File Upload State
  const [isPickerSheetVisible, setIsPickerSheetVisible] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<PickedFileInfo[]>([]);
  const [previewFile, setPreviewFile] = useState<PickedFileInfo | null>(null);

  // Queries
  const { data: availableVehicles = [], isLoading: isVehiclesLoading } = useAvailableFleet();
  const { data: availableDrivers = [], isLoading: isDriversLoading } = useAvailableDrivers();

  // Mutation
  const handoverMutation = useTripHandoverMutation();

  // Update vehicle selection details
  const handleSelectVehicle = (vehicle: AvailableFleetItem) => {
    setSelectedFleet(vehicle);
    const capacityVal = vehicle.max_payload || vehicle.capacity || '';
    const capStr = capacityVal ? `${capacityVal} tons` : '';
    setLoadCapacity(capStr);
    setIsVehiclePickerVisible(false);
  };

  // Update driver selection details
  const handleSelectDriver = (driver: AvailableDriverItem) => {
    setSelectedDriver(driver);
    const name = driver.full_name || `${driver.first_name || ''} ${driver.last_name || ''}`.trim() || 'Driver';
    const type = driver.driver_type || (driver.driver_source === 'self' ? 'Heavy Commercial' : 'Commercial');
    setDriverNameAndType(`${name} - ${type}`);
    setIsDriverPickerVisible(false);
  };

  // Filtered lists for dropdowns
  const filteredVehicles = useMemo(() => {
    if (!vehicleSearchQuery.trim()) return availableVehicles;
    const q = vehicleSearchQuery.toLowerCase();
    return availableVehicles.filter((v) => {
      const reg = (v.vehicle_registration_no || v.vehicle_reg_no || v.registration_number || v.vehicle_number || '').toLowerCase();
      const model = (v.model || v.make || '').toLowerCase();
      return reg.includes(q) || model.includes(q);
    });
  }, [availableVehicles, vehicleSearchQuery]);

  const filteredDrivers = useMemo(() => {
    if (!driverSearchQuery.trim()) return availableDrivers;
    const q = driverSearchQuery.toLowerCase();
    return availableDrivers.filter((d) => {
      const name = (d.full_name || `${d.first_name || ''} ${d.last_name || ''}`).toLowerCase();
      const phone = (d.phone_number || '').toLowerCase();
      return name.includes(q) || phone.includes(q);
    });
  }, [availableDrivers, driverSearchQuery]);

  // File Picker Handlers
  const handleAddFile = (result: ImagePickerResult) => {
    if (!result.success || !result.uri) {
      if (result.error && !result.isCancelled) {
        Alert.alert('File Selection Failed', result.error);
      }
      return;
    }

    // Check 10MB limit (10 * 1024 * 1024 bytes)
    if (result.size && result.size > 10 * 1024 * 1024) {
      Alert.alert('File Too Large', 'Selected file exceeds the 10MB size limit. Please choose a smaller file.');
      return;
    }

    const newFile: PickedFileInfo = {
      uri: result.uri,
      name: result.name || 'document.pdf',
      type: result.type || (result.name?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
      size: result.size,
    };

    setSelectedFiles((prev) => [...prev, newFile]);
  };

  const handleSelectCamera = async () => {
    const res = await openCamera();
    handleAddFile(res);
  };

  const handleSelectGallery = async () => {
    const res = await openGallery();
    handleAddFile(res);
  };

  const handleSelectDocument = async () => {
    const res = await openDocumentPicker();
    handleAddFile(res);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Validation
  const validateForm = (): boolean => {
    if (!activeTripId && !loadId) {
      Alert.alert('Missing Trip Information', 'Load ID or Trip ID could not be identified for this shipment.');
      return false;
    }

    if (handoverType === 'fleet' || handoverType === 'both') {
      if (!selectedFleet) {
        Alert.alert('Replacement Vehicle Required', 'Please select a replacement vehicle for the handover.');
        return false;
      }
    }

    if (handoverType === 'driver' || handoverType === 'both') {
      if (!selectedDriver) {
        Alert.alert('Replacement Driver Required', 'Please select a replacement driver for the handover.');
        return false;
      }
    }

    return true;
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const formData = new FormData();

      // Handover boolean flags
      const isDriverChange = handoverType === 'driver';
      const isFleetChange = handoverType === 'fleet';
      const isBothChange = handoverType === 'both';
      const existingTrip = loadTripsData && loadTripsData.length > 0 ? loadTripsData[0] : null;
      const rawData = (shipment?.raw || routeLoad || {}) as any;

      const isMongoId = (val?: string) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

      const tripId =
        (isMongoId(activeTripId) ? activeTripId : undefined) ||
        (isMongoId(routeTripId) ? routeTripId : undefined) ||
        (isMongoId(rawData.trip_id) ? rawData.trip_id : undefined) ||
        (isMongoId(rawData._id) ? rawData._id : undefined) ||
        (existingTrip && isMongoId(existingTrip._id) ? existingTrip._id : undefined) ||
        (existingTrip && isMongoId(existingTrip.trip_id) ? existingTrip.trip_id : undefined) ||
        (isMongoId(loadId) ? loadId : activeTripId || routeTripId || loadId);

      formData.append('trip_id', String(tripId));
      formData.append('is_driver_change', String(isDriverChange));
      formData.append('is_fleet_change', String(isFleetChange));
      formData.append('is_both_change', String(isBothChange));
      formData.append('is_plan_handover', 'true');

      if (isDriverChange || isBothChange) {
        const selectedDriverId = selectedDriver?._id || selectedDriver?.id;
        const driverId =
          (selectedDriverId && isMongoId(selectedDriverId) ? selectedDriverId : undefined) ||
          (selectedDriverId ? String(selectedDriverId) : undefined);
        if (driverId) formData.append('driver_id', String(driverId));
      } else {
        const driverId =
          (isMongoId(initialDriverId) ? initialDriverId : undefined) ||
          (isMongoId(rawData.driver_id) ? rawData.driver_id : undefined) ||
          (isMongoId(rawData.driver?._id) ? rawData.driver._id : undefined) ||
          (existingTrip && isMongoId(existingTrip.driver_id) ? existingTrip.driver_id : undefined);
        if (driverId) formData.append('driver_id', String(driverId));
      }

      if (isFleetChange || isBothChange) {
        const selectedFleetId = selectedFleet?._id || selectedFleet?.id;
        const vehicleId =
          (selectedFleetId && isMongoId(selectedFleetId) ? selectedFleetId : undefined) ||
          (selectedFleetId ? String(selectedFleetId) : undefined);
        if (vehicleId) formData.append('vehicle_id', String(vehicleId));

        const selectedVehicleTypeId = selectedFleet?.vehicle_type_id || selectedFleet?.vehicle_type;
        const vehicleType =
          (selectedVehicleTypeId && isMongoId(selectedVehicleTypeId) ? selectedVehicleTypeId : undefined) ||
          (selectedVehicleTypeId ? String(selectedVehicleTypeId) : undefined);
        if (vehicleType) formData.append('vehicle_type', String(vehicleType));

        if (loadCapacity.trim()) {
          formData.append('load_capacity', loadCapacity.trim().replace(/[^0-9.]/g, ''));
        }
        if (actualMaterialLoaded.trim()) {
          formData.append('actual_material_loaded', actualMaterialLoaded.trim().replace(/[^0-9.]/g, ''));
        }
      } else {
        const vehicleId =
          (isMongoId(rawData.vehicle_id) ? rawData.vehicle_id : undefined) ||
          (isMongoId(rawData.vehicle?._id) ? rawData.vehicle._id : undefined) ||
          (existingTrip && isMongoId(existingTrip.vehicle_id) ? existingTrip.vehicle_id : undefined) ||
          (existingTrip && isMongoId(existingTrip.fleet_id) ? existingTrip.fleet_id : undefined);
        if (vehicleId) formData.append('vehicle_id', String(vehicleId));

        const vehicleType =
          (isMongoId(initialVehicleTypeId) ? initialVehicleTypeId : undefined) ||
          (isMongoId(rawData.vehicle_type_id) ? rawData.vehicle_type_id : undefined) ||
          (isMongoId(rawData.vehicle_type) ? rawData.vehicle_type : undefined) ||
          (existingTrip && isMongoId(existingTrip.vehicle_type_id) ? existingTrip.vehicle_type_id : undefined) ||
          (existingTrip && isMongoId(existingTrip.vehicle_type) ? existingTrip.vehicle_type : undefined);
        if (vehicleType) formData.append('vehicle_type', String(vehicleType));

        const loadCap =
          String(initialLoadCapacity || rawData.load_capacity || existingTrip?.load_capacity || currentCapacity).replace(/[^0-9.]/g, '') ||
          '35000';
        const actualLoaded =
          String(initialActualMaterialLoaded || rawData.actual_material_loaded || existingTrip?.actual_material_loaded || currentActualMaterial).replace(/[^0-9.]/g, '') ||
          '2';
        formData.append('load_capacity', String(loadCap));
        formData.append('actual_material_loaded', String(actualLoaded));
      }

      // Handover location
      if (driverLocation && driverLocation.trim().length > 0) {
        formData.append('mid_handover_location', driverLocation.trim());
      }

      // Attach verification documents
      for (const file of selectedFiles) {
        const multipartFile = await fileToBlob(file);
        formData.append('document', multipartFile as any);
        formData.append('ebay_files', multipartFile as any);
      }

      await handoverMutation.mutateAsync({
        loadId,
        formData,
      });

      Alert.alert(
        'Handover Submitted',
        mode === 'breakdown'
          ? 'Breakdown report and vehicle/driver handover details have been successfully submitted.'
          : 'Fleet/Driver handover request has been successfully submitted.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err: any) {
      const errorMsg = formatErrorMessage(
        err,
        'Failed to submit handover request. Please check details and try again.'
      );
      Alert.alert('Submission Error', errorMsg);
    }
  };

  const isBreakdown = mode === 'breakdown';
  const badgeLabel = isBreakdown ? (breakdownReason || 'Accident') : 'Handover';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 1. Header Bar */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.badgePill}>
              {isBreakdown && <View style={styles.badgeDot} />}
              <Text style={styles.badgeText}>{badgeLabel}</Text>
            </View>
            <Text style={styles.headerTitle}>Fleet or Driver</Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Close"
          >
            <RedCrossIcon width={ms(14)} height={mvs(14)} color="#334155" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 2. Driver Current Location Card */}
          <View style={styles.locationCard}>
            <View style={styles.locationIconCircle}>
              <PinIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
            </View>
            <View style={styles.locationTextContainer}>
              <Text style={styles.locationLabel}>Driver Current Location</Text>
              {isEditingLocation ? (
                <TextInput
                  style={styles.locationInput}
                  value={driverLocation}
                  onChangeText={setDriverLocation}
                  onBlur={() => setIsEditingLocation(false)}
                  autoFocus
                  placeholder="Enter handover location"
                  placeholderTextColor="#94A3B8"
                />
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setIsEditingLocation(true)}
                >
                  <Text style={styles.locationValue} numberOfLines={2}>
                    {driverLocation}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* 3. CURRENT FLEET DETAILS Card */}
          <View style={styles.fleetDetailsSection}>
            <Text style={styles.sectionHeaderTitle}>CURRENT FLEET DETAILS</Text>
            <View style={styles.fleetCard}>
              <View style={styles.fleetRow}>
                <Text style={styles.fleetRowLabel}>Vehicle No.</Text>
                <Text style={styles.fleetRowValue}>{currentVehicleNo}</Text>
              </View>

              <View style={styles.fleetDivider} />

              <View style={styles.fleetRow}>
                <Text style={styles.fleetRowLabel}>Vehicle Type</Text>
                <Text style={styles.fleetRowValue}>{currentVehicleTypeName}</Text>
              </View>

              <View style={styles.fleetDivider} />

              <View style={styles.fleetRow}>
                <Text style={styles.fleetRowLabel}>Load Capacity</Text>
                <Text style={styles.fleetRowValue}>{currentCapacity}</Text>
              </View>

              <View style={styles.fleetDivider} />

              <View style={styles.fleetRow}>
                <Text style={styles.fleetRowLabel}>Actual Material Loaded</Text>
                <Text style={styles.fleetRowValue}>{currentActualMaterial}</Text>
              </View>

              <View style={styles.fleetDivider} />

              <View style={styles.fleetRow}>
                <Text style={styles.fleetRowLabel}>Current Driver</Text>
                <View style={styles.driverInfoRow}>
                  <UserIcon width={ms(14)} height={mvs(14)} color="#1E3A8A" />
                  <Text style={styles.driverNameValue}>{currentDriver}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* 4. Handover Type Radio Group */}
          <View style={styles.formSection}>
            <Text style={styles.formSectionTitle}>Handover</Text>
            <View style={styles.radioGroup}>
              {/* Option: Change Both */}
              <TouchableOpacity
                style={styles.radioOption}
                activeOpacity={0.8}
                onPress={() => setHandoverType('both')}
              >
                <View style={[styles.radioCircle, handoverType === 'both' && styles.radioCircleActive]}>
                  {handoverType === 'both' && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.radioLabel, handoverType === 'both' && styles.radioLabelActive]}>
                  Change Both
                </Text>
              </TouchableOpacity>

              {/* Option: Change Driver */}
              <TouchableOpacity
                style={styles.radioOption}
                activeOpacity={0.8}
                onPress={() => setHandoverType('driver')}
              >
                <View style={[styles.radioCircle, handoverType === 'driver' && styles.radioCircleActive]}>
                  {handoverType === 'driver' && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.radioLabel, handoverType === 'driver' && styles.radioLabelActive]}>
                  Change Driver
                </Text>
              </TouchableOpacity>

              {/* Option: Change Fleet */}
              <TouchableOpacity
                style={styles.radioOption}
                activeOpacity={0.8}
                onPress={() => setHandoverType('fleet')}
              >
                <View style={[styles.radioCircle, handoverType === 'fleet' && styles.radioCircleActive]}>
                  {handoverType === 'fleet' && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.radioLabel, handoverType === 'fleet' && styles.radioLabelActive]}>
                  Change Fleet
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 5. Assign New Vehicle Section (if both or fleet) */}
          {(handoverType === 'both' || handoverType === 'fleet') && (
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Assign New Vehicle</Text>

              {/* Dropdown Box */}
              <TouchableOpacity
                style={styles.dropdownBtn}
                activeOpacity={0.8}
                onPress={() => setIsVehiclePickerVisible(true)}
              >
                <Text
                  style={[
                    styles.dropdownBtnText,
                    !selectedFleet && styles.dropdownPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {selectedFleet
                    ? `${selectedFleet.vehicle_registration_no || selectedFleet.vehicle_number || 'Vehicle'} (${selectedFleet.model || selectedFleet.make || 'Available'})`
                    : 'Select replacement vehicle'}
                </Text>
                <ChevronDownIcon width={ms(18)} height={mvs(18)} color="#64748B" />
              </TouchableOpacity>

              {/* Two side-by-side inputs: Load Cap & Enter Load */}
              <View style={styles.twoColumnRow}>
                <View style={styles.halfCol}>
                  <TextInput
                    style={[styles.inputBox, styles.readOnlyInput]}
                    placeholder="Auto Fetch Load Cap"
                    placeholderTextColor="#94A3B8"
                    value={loadCapacity}
                    onChangeText={setLoadCapacity}
                    editable={true}
                  />
                </View>
                <View style={styles.halfCol}>
                  <TextInput
                    style={styles.inputBox}
                    placeholder="Enter Load"
                    placeholderTextColor="#94A3B8"
                    value={actualMaterialLoaded}
                    onChangeText={setActualMaterialLoaded}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>
          )}

          {/* 6. Assign New Driver Section (if both or driver) */}
          {(handoverType === 'both' || handoverType === 'driver') && (
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Assign New Driver</Text>

              {/* Driver Dropdown */}
              <TouchableOpacity
                style={styles.dropdownBtn}
                activeOpacity={0.8}
                onPress={() => setIsDriverPickerVisible(true)}
              >
                <Text
                  style={[
                    styles.dropdownBtnText,
                    !selectedDriver && styles.dropdownPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {selectedDriver
                    ? (selectedDriver.full_name || `${selectedDriver.first_name || ''} ${selectedDriver.last_name || ''}`).trim()
                    : 'Select replacement driver...'}
                </Text>
                <ChevronDownIcon width={ms(18)} height={mvs(18)} color="#64748B" />
              </TouchableOpacity>

              {/* New Driver Name & Driver Type Field */}
              <Text style={[styles.formSectionTitle, { marginTop: mvs(14) }]}>
                New Driver Name & Driver Type
              </Text>
              <TextInput
                style={[styles.inputBox, styles.tintedInput]}
                placeholder="e.g. Vikram Singh - Heavy Commercial"
                placeholderTextColor="#94A3B8"
                value={driverNameAndType}
                onChangeText={setDriverNameAndType}
              />
            </View>
          )}

          {/* 7. Verification Documents Section */}
          <View style={styles.formSection}>
            <Text style={styles.formSectionTitle}>Verification Documents</Text>

            {/* Dotted Upload Card */}
            <TouchableOpacity
              style={styles.uploadDottedBox}
              activeOpacity={0.8}
              onPress={() => setIsPickerSheetVisible(true)}
            >
              <View style={styles.uploadIconCircle}>
                <CloudUploadIcon width={ms(24)} height={mvs(24)} color="#CA1C24" />
              </View>
              <Text style={styles.uploadTitle}>Upload eway or other doc</Text>
              <Text style={styles.uploadSubtitle}>PDF, JPG, PNG up to 10MB</Text>
            </TouchableOpacity>

            {/* Selected Documents List with Thumbnail Previews */}
            {selectedFiles.length > 0 && (
              <View style={styles.selectedFilesList}>
                {selectedFiles.map((file, idx) => {
                  const isPdfFile =
                    file.name?.toLowerCase().endsWith('.pdf') ||
                    file.type?.includes('pdf');
                  const isImgFile =
                    !isPdfFile &&
                    (file.type?.includes('image') ||
                      Boolean(file.name?.match(/\.(jpg|jpeg|png|webp)$/i)) ||
                      file.uri.startsWith('data:image') ||
                      file.uri.startsWith('content://') ||
                      file.uri.startsWith('file://'));

                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.fileItemCard}
                      activeOpacity={0.85}
                      onPress={() => setPreviewFile(file)}
                    >
                      <View style={styles.fileItemLeft}>
                        {isImgFile ? (
                          <Image
                            source={{ uri: file.uri }}
                            style={styles.docThumbnail}
                            resizeMode="cover"
                          />
                        ) : isPdfFile ? (
                          <View style={styles.pdfIconWrapper}>
                            <PdfIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
                          </View>
                        ) : (
                          <View style={styles.pdfIconWrapper}>
                            <DocumentIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
                          </View>
                        )}

                        <View style={styles.fileItemMeta}>
                          <Text style={styles.fileNameText} numberOfLines={1}>
                            {file.name}
                          </Text>
                          <Text style={styles.fileSizeText}>
                            {file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • ` : ''}
                            {isPdfFile ? 'PDF Document' : 'Image Asset (Tap to preview)'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.fileItemActions}>
                        <TouchableOpacity
                          style={styles.viewBadgeBtn}
                          onPress={() => setPreviewFile(file)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <EyeIcon width={ms(14)} height={mvs(14)} color="#2563EB" />
                          <Text style={styles.viewBadgeText}>Preview</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.removeActionBtn}
                          onPress={() => handleRemoveFile(idx)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <RedCrossIcon width={ms(12)} height={mvs(12)} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 8. Submit Handover Button */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              handoverMutation.isPending && styles.submitBtnDisabled,
            ]}
            activeOpacity={0.85}
            onPress={handleSubmit}
            disabled={handoverMutation.isPending}
          >
            {handoverMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.submitBtnInner}>
                <CheckCircleIcon width={ms(18)} height={mvs(18)} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Submit Handover</Text>
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Vehicle Selection Modal */}
      <Modal
        visible={isVehiclePickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsVehiclePickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Replacement Vehicle</Text>
              <TouchableOpacity onPress={() => setIsVehiclePickerVisible(false)}>
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#334155" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle number or model..."
                placeholderTextColor="#94A3B8"
                value={vehicleSearchQuery}
                onChangeText={setVehicleSearchQuery}
              />
            </View>

            {isVehiclesLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#CA1C24" />
                <Text style={styles.loadingText}>Loading available vehicles...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredVehicles}
                keyExtractor={(item, index) => item._id || item.id || String(index)}
                renderItem={({ item }) => {
                  const regNo = item.vehicle_registration_no || item.vehicle_reg_no || item.registration_number || item.vehicle_number || 'Vehicle';
                  const capacity = item.max_payload || item.capacity ? `${item.max_payload || item.capacity} tons` : '';
                  const model = item.model || item.make || '';

                  return (
                    <TouchableOpacity
                      style={styles.pickerItemRow}
                      activeOpacity={0.7}
                      onPress={() => handleSelectVehicle(item)}
                    >
                      <View>
                        <Text style={styles.pickerItemTitle}>{regNo}</Text>
                        <Text style={styles.pickerItemSubtitle}>
                          {model ? `${model} • ` : ''}{capacity || 'Available'}
                        </Text>
                      </View>
                      <Text style={styles.selectBadgeText}>Select</Text>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No available vehicles found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Driver Selection Modal */}
      <Modal
        visible={isDriverPickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDriverPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Replacement Driver</Text>
              <TouchableOpacity onPress={() => setIsDriverPickerVisible(false)}>
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#334155" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search driver name or phone..."
                placeholderTextColor="#94A3B8"
                value={driverSearchQuery}
                onChangeText={setDriverSearchQuery}
              />
            </View>

            {isDriversLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#CA1C24" />
                <Text style={styles.loadingText}>Loading available drivers...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredDrivers}
                keyExtractor={(item, index) => item._id || item.id || String(index)}
                renderItem={({ item }) => {
                  const name = item.full_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Driver';
                  const phone = item.phone_number || '';
                  const type = item.driver_type || (item.driver_source === 'self' ? 'Heavy Commercial' : 'Commercial');

                  return (
                    <TouchableOpacity
                      style={styles.pickerItemRow}
                      activeOpacity={0.7}
                      onPress={() => handleSelectDriver(item)}
                    >
                      <View>
                        <Text style={styles.pickerItemTitle}>{name}</Text>
                        <Text style={styles.pickerItemSubtitle}>
                          {type} {phone ? `• ${phone}` : ''}
                        </Text>
                      </View>
                      <Text style={styles.selectBadgeText}>Select</Text>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No available drivers found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Document Picker Sheet */}
      <ImagePickerBottomSheet
        visible={isPickerSheetVisible}
        onClose={() => setIsPickerSheetVisible(false)}
        onSelectCamera={handleSelectCamera}
        onSelectGallery={handleSelectGallery}
        onSelectDocument={handleSelectDocument}
      />

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        visible={Boolean(previewFile)}
        document={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </SafeAreaView>
  );
};

export default HandoverScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(18),
    paddingTop: mvs(10),
    paddingBottom: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3.5),
    borderRadius: ms(16),
    gap: ms(5),
  },
  badgeDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#DC2626',
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#DC2626',
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  closeBtn: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: ms(18),
    paddingTop: mvs(14),
    paddingBottom: mvs(40),
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: ms(14),
    marginBottom: mvs(18),
  },
  locationIconCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginBottom: mvs(2),
  },
  locationValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  locationInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  fleetDetailsSection: {
    marginBottom: mvs(18),
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: mvs(8),
  },
  fleetCard: {
    backgroundColor: '#FFF5F5',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
  },
  fleetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(6),
  },
  fleetRowLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
  },
  fleetRowValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  driverNameValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#1E3A8A',
  },
  fleetDivider: {
    height: 1,
    backgroundColor: '#FEE2E2',
    marginVertical: mvs(2),
  },
  formSection: {
    marginBottom: mvs(18),
  },
  formSectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    marginBottom: mvs(8),
  },
  radioGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: mvs(2),
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  radioCircle: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioCircleActive: {
    borderColor: '#0F172A',
  },
  radioDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: '#0F172A',
  },
  radioLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  radioLabelActive: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: mvs(46),
    backgroundColor: '#FFF5F5',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: ms(14),
  },
  dropdownBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    flex: 1,
  },
  dropdownPlaceholder: {
    color: '#64748B',
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: ms(12),
    marginTop: mvs(10),
  },
  halfCol: {
    flex: 1,
  },
  inputBox: {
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
  readOnlyInput: {
    backgroundColor: '#F8FAFC',
    color: '#475569',
  },
  tintedInput: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FEE2E2',
  },
  uploadDottedBox: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: ms(12),
    backgroundColor: '#F8FAFC',
    paddingVertical: mvs(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(4),
  },
  uploadIconCircle: {
    width: ms(42),
    height: ms(42),
    borderRadius: ms(21),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(8),
  },
  uploadTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    marginBottom: mvs(2),
  },
  uploadSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  selectedFilesList: {
    marginTop: mvs(12),
    gap: mvs(8),
  },
  fileItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5F5',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    padding: ms(10),
  },
  fileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  fileItemMeta: {
    flex: 1,
  },
  fileNameText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
  },
  fileSizeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  fileItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  docThumbnail: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(6),
    backgroundColor: '#E2E8F0',
  },
  pdfIconWrapper: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(6),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#EFF6FF',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
    borderRadius: ms(6),
  },
  viewBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#2563EB',
  },
  previewActionBtn: {
    padding: ms(4),
  },
  removeActionBtn: {
    padding: ms(4),
  },
  submitBtn: {
    height: mvs(48),
    backgroundColor: '#C81E26',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(10),
    shadowColor: '#C81E26',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  submitBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
  },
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
    marginBottom: mvs(14),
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
    marginBottom: mvs(14),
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
  loadingContainer: {
    paddingVertical: mvs(32),
    alignItems: 'center',
    gap: mvs(8),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  emptyContainer: {
    paddingVertical: mvs(32),
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#94A3B8',
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  previewBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    overflow: 'hidden',
    padding: ms(16),
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  previewTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    flex: 1,
  },
  previewBody: {
    height: mvs(260),
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  pdfPreviewPlaceholder: {
    alignItems: 'center',
    gap: mvs(8),
  },
  pdfPreviewName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    textAlign: 'center',
  },
  pdfPreviewSub: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  closePreviewBtn: {
    height: mvs(42),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(12),
  },
  closePreviewBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#475569',
  },
});
