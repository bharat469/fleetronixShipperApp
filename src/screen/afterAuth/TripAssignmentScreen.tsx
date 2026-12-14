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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { ACTIVE_SHIPMENTS_QUERY_KEY } from '../../hooks/shipments/useActiveShipmentsQuery';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  MaterialIcon,
  WeightIcon,
  RightArrowIcon,
  DocumentIcon,
  PdfIcon,
  CameraIcon,
  GalleryIcon,
  CheckCircleIcon,
  EyeIcon,
  RedCrossIcon,
  getCapacityUnitLabel,
  convertCapacity,
  formatErrorMessage,
} from '../../helpers';
import ImagePickerBottomSheet from '../../components/ImagePickerBottomSheet';
import DocumentPreviewModal from '../../components/shipments/DocumentPreviewModal';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import {
  openCamera,
  openGallery,
  openDocumentPicker,
  ImagePickerResult,
} from '../../helpers/imagePickerHelper';
import { fileToBlob, PickedFileInfo } from '../../helpers/blobHelper';
import {
  useLoadDetails,
  useLoadTrips,
  useMasterVehicleTypes,
  useMasterMaterialTypes,
  useAvailableDrivers,
  useAvailableFleet,
  useAssignTripMutation,
  useUpdateTripStatusMutation,
} from '../../hooks/loads/useTripAssignment';
import { MasterVehicleType, MasterMaterialType } from '../../types/master';
import { AvailableFleetItem } from '../../types/fleet';
import { AvailableDriverItem } from '../../api/driverApi';
import { AfterAuthParamList } from '../../navigation/types';
import loadsApi from '../../api/loadsApi';

type TripAssignmentRouteProp = RouteProp<AfterAuthParamList, 'TripAssignment'>;

interface DropdownItem {
  id: string;
  label: string;
  sublabel?: string;
  raw?: any;
}

/** Quantity already assigned across trips (load's unit), as returned by GET /loads/{id}/all_trip */
const sumAssignedQuantity = (trips?: any[]): number =>
  (trips || []).reduce((sum, trip) => {
    const qty = Number(
      trip.actual_material_loaded || trip.material_loaded || trip.capacity || 0,
    );
    return sum + (isNaN(qty) ? 0 : qty);
  }, 0);

export const TripAssignmentScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<TripAssignmentRouteProp>();
  const {
    loadId,
    load: initialLoad,
    preselectedDriverId,
    preselectedDriverPhone,
  } = route.params;
  const scrollViewRef = React.useRef<any>(null);

  // 1. Data Queries
  const {
    data: loadDetailsData,
    isLoading: isLoadDetailsLoading,
    refetch: refetchLoadDetails,
  } = useLoadDetails(loadId);

  const {
    data: loadTripsData,
    isLoading: isTripsLoading,
    refetch: refetchTrips,
  } = useLoadTrips(loadId);

  const { data: vehicleTypes = [], isLoading: isVehicleTypesLoading } =
    useMasterVehicleTypes();

  const { data: materialTypes = [], isLoading: isMaterialTypesLoading } =
    useMasterMaterialTypes();

  const {
    data: availableDrivers = [],
    isLoading: isDriversLoading,
    refetch: refetchDrivers,
  } = useAvailableDrivers();

  const assignTripMutation = useAssignTripMutation();
  const updateTripStatusMutation = useUpdateTripStatusMutation();

  // Multi-load & Movement State
  const [, setIsMovingTripId] = useState<string | null>(null);
  const [statusSheetTrip, setStatusSheetTrip] = useState<any | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    visible: boolean;
    vehicleNo: string;
    driverName: string;
    loadedQty: string;
    unit: string;
    remainingQty: number;
    totalQty: number;
    assignedQty: number;
    /** Assigned via "All Trip Assign": no "Assign Another Load" offer */
    fromAllTrip?: boolean;
  } | null>(null);

  // 2. Active Load Data (merged between route params fallback and real API response)
  const activeLoad = useMemo(() => {
    return loadDetailsData || initialLoad || {};
  }, [loadDetailsData, initialLoad]);

  // 3. Form State
  const [selectedVehicleType, setSelectedVehicleType] =
    useState<MasterVehicleType | null>(null);
  const [selectedFleet, setSelectedFleet] = useState<AvailableFleetItem | null>(
    null,
  );
  const [loadCapacity, setLoadCapacity] = useState<string>('');
  const [capacityUnit, setCapacityUnit] = useState<string>('KG');
  const [actualMaterialLoaded, setActualMaterialLoaded] = useState<string>('');
  const [selectedMaterialType, setSelectedMaterialType] =
    useState<MasterMaterialType | null>(null);
  const [selectedDriver, setSelectedDriver] =
    useState<AvailableDriverItem | null>(null);
  // Amount (driver payment) applies only to self/contract drivers, not managed (company) drivers
  const isManagedDriver = Boolean(
    selectedDriver &&
      !(
        selectedDriver.driver_source === 'self' ||
        selectedDriver.driver_type === 'contract_driver'
      ),
  );
  const [amount, setAmount] = useState<string>('');

  // Coming from an approved driver request: pre-select that driver once the list arrives.
  // Driver requests carry the driver's user id, so match every id field plus phone.
  const [hasAppliedPreselect, setHasAppliedPreselect] = useState(false);
  useEffect(() => {
    if (
      hasAppliedPreselect ||
      !preselectedDriverId ||
      availableDrivers.length === 0
    )
      return;
    const match = availableDrivers.find(
      d =>
        [d.id, d._id, d.user_id, d.driver_id].includes(preselectedDriverId) ||
        (Boolean(preselectedDriverPhone) &&
          d.phone_number === preselectedDriverPhone),
    );
    if (match) setSelectedDriver(match);
    setHasAppliedPreselect(true);
  }, [
    availableDrivers,
    preselectedDriverId,
    preselectedDriverPhone,
    hasAppliedPreselect,
  ]);

  const [selectedFiles, setSelectedFiles] = useState<PickedFileInfo[]>([]);
  const [previewDocument, setPreviewDocument] = useState<PickedFileInfo | null>(
    null,
  );

  // Picker bottom sheet visibility
  const [isPickerVisible, setIsPickerVisible] = useState(false);

  // Generic Dropdown Modal State
  const [dropdownConfig, setDropdownConfig] = useState<{
    visible: boolean;
    title: string;
    items: DropdownItem[];
    loading?: boolean;
    onSelect: (item: DropdownItem) => void;
  }>({
    visible: false,
    title: '',
    items: [],
    loading: false,
    onSelect: () => {},
  });

  const [dropdownSearch, setDropdownSearch] = useState('');

  // Error Bottom Sheet State
  const [errorSheetConfig, setErrorSheetConfig] = useState<{
    visible: boolean;
    title: string;
    errorMessage: string;
  }>({
    visible: false,
    title: 'Trip Assignment Failed',
    errorMessage: '',
  });

  const showError = (message: any, title = 'Trip Assignment Error') => {
    setErrorSheetConfig({
      visible: true,
      title,
      errorMessage: formatErrorMessage(
        message,
        'An unexpected error occurred.',
      ),
    });
  };

  // 4. Available Fleet Query (dependent on selected vehicle type)
  const {
    data: availableFleet = [],
    isLoading: isFleetLoading,
    isError: isFleetError,
    refetch: refetchFleet,
  } = useAvailableFleet(selectedVehicleType?.id);

  // Pre-populate material type if load specifies material
  useEffect(() => {
    if (activeLoad && materialTypes.length > 0 && !selectedMaterialType) {
      const loadMaterialName = (
        activeLoad.type_of_material ||
        activeLoad.material_type ||
        activeLoad.material ||
        ''
      )
        .toLowerCase()
        .trim();

      const matchedMaterial = materialTypes.find(
        m =>
          m.id === activeLoad.material_type_id ||
          m.name.toLowerCase().trim() === loadMaterialName,
      );
      if (matchedMaterial) {
        setSelectedMaterialType(matchedMaterial);
      }
    }
  }, [activeLoad, materialTypes, selectedMaterialType]);

  // Pre-populate amount if load has quoted amount
  useEffect(() => {
    if (activeLoad && !amount) {
      const loadAmount =
        activeLoad.quoted_amount ??
        activeLoad.quote_amount ??
        activeLoad.total_amount ??
        '';
      if (loadAmount) {
        setAmount(String(loadAmount));
      }
    }
  }, [activeLoad, amount]);

  // Reset dependent fields when Vehicle Type changes
  const handleSelectVehicleType = (type: MasterVehicleType) => {
    if (selectedVehicleType?.id !== type.id) {
      setSelectedVehicleType(type);
      setSelectedFleet(null);
      setLoadCapacity('');
      setActualMaterialLoaded('');
    }
  };

  // When Vehicle Number is selected, auto-populate Load Capacity
  const handleSelectFleet = (fleet: AvailableFleetItem) => {
    setSelectedFleet(fleet);
    const payload = fleet.max_payload ?? fleet.capacity;
    const rawUnit =
      fleet.max_payload_unit ?? fleet.capacity_unit ?? fleet.unit ?? 1;
    const unit = getCapacityUnitLabel(rawUnit);
    if (payload !== undefined && payload !== null) {
      setLoadCapacity(String(payload));
      setCapacityUnit(unit);
    } else {
      setLoadCapacity('');
      setCapacityUnit('KG');
    }
  };

  // Dropdown open helpers
  const openVehicleTypeDropdown = () => {
    setDropdownSearch('');
    setDropdownConfig({
      visible: true,
      title: 'Select Vehicle Type',
      items: vehicleTypes.map(vt => ({
        id: vt.id,
        label: vt.name,
        sublabel: vt.description,
        raw: vt,
      })),
      loading: isVehicleTypesLoading,
      onSelect: item => {
        handleSelectVehicleType(item.raw);
        setDropdownConfig(prev => ({ ...prev, visible: false }));
      },
    });
  };

  const openVehicleNumberDropdown = () => {
    if (!selectedVehicleType) {
      showError(
        'Please select a Vehicle Type first before selecting a vehicle.',
        'Vehicle Type Required',
      );
      return;
    }

    setDropdownSearch('');
    setDropdownConfig({
      visible: true,
      title: `Select Vehicle (${selectedVehicleType.name})`,
      items: availableFleet.map(fleet => {
        const regNo =
          fleet.vehicle_registration_no ||
          fleet.vehicle_reg_no ||
          fleet.registration_number ||
          fleet.vehicle_number ||
          'Unknown Vehicle';
        const rawUnit =
          fleet.max_payload_unit ?? fleet.capacity_unit ?? fleet.unit ?? 1;
        // Vehicle capacity exactly as the API returns it (value and unit, no conversion)
        const cap = fleet.max_payload
          ? `${fleet.max_payload} ${getCapacityUnitLabel(rawUnit)}`
          : '';
        return {
          id: fleet.id || fleet._id || regNo,
          label: regNo,
          sublabel: [fleet.make, fleet.model, cap].filter(Boolean).join(' • '),
          raw: fleet,
        };
      }),
      loading: isFleetLoading,
      onSelect: item => {
        handleSelectFleet(item.raw);
        setDropdownConfig(prev => ({ ...prev, visible: false }));
      },
    });
  };

  const openMaterialTypeDropdown = () => {
    setDropdownSearch('');
    setDropdownConfig({
      visible: true,
      title: 'Select Material Type',
      items: materialTypes.map(mt => ({
        id: mt.id,
        label: mt.name,
        raw: mt,
      })),
      loading: isMaterialTypesLoading,
      onSelect: item => {
        setSelectedMaterialType(item.raw);
        setDropdownConfig(prev => ({ ...prev, visible: false }));
      },
    });
  };

  const openDriverDropdown = () => {
    setDropdownSearch('');
    setDropdownConfig({
      visible: true,
      title: 'Select Driver',
      items: availableDrivers.map(driver => {
        const name =
          driver.full_name ||
          [driver.first_name, driver.last_name].filter(Boolean).join(' ') ||
          'Unnamed Driver';
        const sourceLabel =
          driver.driver_source === 'self' ||
          driver.driver_type === 'contract_driver'
            ? '(self)'
            : '(managed)';
        return {
          id: driver.id || driver._id || name,
          label: `${name} ${sourceLabel}`,
          sublabel: driver.phone_number
            ? `📞 ${driver.phone_number}`
            : undefined,
          raw: driver,
        };
      }),
      loading: isDriversLoading,
      onSelect: item => {
        setSelectedDriver(item.raw);
        setDropdownConfig(prev => ({ ...prev, visible: false }));
      },
    });
  };

  // Document Picker handlers
  const handleCameraPick = async () => {
    try {
      const res = await openCamera();
      if (res && res.uri) {
        const fileInfo: PickedFileInfo = {
          uri: String(res.uri),
          name: res.name || `photo_${Date.now()}.jpg`,
          type: res.type || 'image/jpeg',
          size: res.size,
        };
        setSelectedFiles(prev => [...prev, fileInfo]);
      }
    } catch {
      // Handled in helper
    }
  };

  const handleGalleryPick = async () => {
    try {
      const res = await openGallery();
      if (res && res.uri) {
        const fileInfo: PickedFileInfo = {
          uri: String(res.uri),
          name: res.name || `gallery_${Date.now()}.jpg`,
          type: res.type || 'image/jpeg',
          size: res.size,
        };
        setSelectedFiles(prev => [...prev, fileInfo]);
      }
    } catch {
      // Handled in helper
    }
  };

  const handleDocumentPick = async () => {
    try {
      const res = await openDocumentPicker();
      if (res && res.uri) {
        const fileInfo: PickedFileInfo = {
          uri: String(res.uri),
          name: res.name || `doc_${Date.now()}.pdf`,
          type: res.type || 'application/pdf',
          size: res.size,
        };
        setSelectedFiles(prev => [...prev, fileInfo]);
      }
    } catch {
      // Handled in helper
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Form Validation
  const validateForm = (qty: string = actualMaterialLoaded): boolean => {
    if (!selectedVehicleType) {
      showError(
        'Please select a Vehicle Type before assigning the trip.',
        'Validation Error',
      );
      return false;
    }
    if (!selectedFleet) {
      showError(
        'Please select an available Vehicle Number from the list.',
        'Validation Error',
      );
      return false;
    }
    if (!loadCapacity || Number(loadCapacity) <= 0) {
      showError(
        'Load capacity is required from the selected vehicle.',
        'Validation Error',
      );
      return false;
    }
    if (!qty || isNaN(Number(qty)) || Number(qty) <= 0) {
      showError(
        'Please enter a valid numeric Actual Material Loaded quantity.',
        'Validation Error',
      );
      return false;
    }
    if (!selectedMaterialType) {
      showError(
        'Please select a Material Type for this trip.',
        'Validation Error',
      );
      return false;
    }
    if (!selectedDriver) {
      showError(
        'Please select an assigned Driver for this vehicle.',
        'Validation Error',
      );
      return false;
    }
    if (
      !isManagedDriver &&
      (!amount || isNaN(Number(amount)) || Number(amount) <= 0)
    ) {
      showError(
        'Please enter a valid positive numeric Amount (₹).',
        'Validation Error',
      );
      return false;
    }
    return true;
  };

  // Handle Form Submission for Load/Trip Assignment
  // qtyOverride lets "All Trip Assign" submit the quantity it just filled in, before state re-renders
  // Locks both Assign buttons from submit until the assignment (and confirm) finishes;
  // the ref also blocks a fast second tap before the disabled state re-renders.
  const assigningRef = React.useRef(false);
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssignTrip = async (
    qtyOverride?: string,
    fromAllTrip: boolean = false,
  ) => {
    if (assigningRef.current) return;
    const qty = qtyOverride ?? actualMaterialLoaded;
    const qtyInLoadUnit = Number(qty) || 0;
    if (!validateForm(qty)) return;

    assigningRef.current = true;
    setIsAssigning(true);
    try {
      const formData = new FormData();

      // Backend expects:
      // vehicle_type: ObjectId string
      // vehicle_no: ObjectId string of the fleet record
      // load_capacity: String
      // actual_material_loaded: String
      // material_type: ObjectId string
      // driver_id: ObjectId string
      // amount: String
      // ebay_files: multiple binary files
      const vehicleTypeId = selectedVehicleType!.id;
      const fleetRecordId = selectedFleet!._id || selectedFleet!.id || '';
      const materialTypeId = selectedMaterialType!.id;
      const driverId = selectedDriver!.id || selectedDriver!._id || '';

      formData.append('vehicle_type', vehicleTypeId);
      formData.append('vehicle_no', fleetRecordId);
      formData.append('load_capacity', String(loadCapacity));
      formData.append('actual_material_loaded', String(qtyInLoadUnit));
      formData.append('material_type', materialTypeId);
      formData.append('driver_id', driverId);
      if (!isManagedDriver) {
        formData.append('amount', String(amount).replace(/[^0-9.]/g, ''));
      }

      // Append selected documents as multipart files under 'ebay_files'
      for (const file of selectedFiles) {
        const multipartFile = await fileToBlob(file);
        formData.append('ebay_files', multipartFile as any);
      }

      await assignTripMutation.mutateAsync({
        loadId,
        formData,
      });

      // Calculate updated stats for success modal feedback
      const newAssignedTotal = assignedLoadQuantity + qtyInLoadUnit;
      const newRemaining = Math.max(0, totalLoadQuantity - newAssignedTotal);

      // Whole load now assigned: confirm it so the load moves to "Assigned"
      if (newRemaining <= 0) {
        try {
          await loadsApi.confirmTripAssigned(loadId);
        } catch (confirmErr: any) {
          showError(
            formatErrorMessage(
              confirmErr,
              'Trip assigned, but the load could not be marked as fully assigned. Please refresh and try again.',
            ),
            'Confirm Assignment Failed',
          );
        }
      }
      const assignedVehicleNo =
        selectedFleet?.vehicle_registration_no ||
        selectedFleet?.vehicle_reg_no ||
        'Selected Vehicle';
      const assignedDriverName =
        selectedDriver?.full_name ||
        [selectedDriver?.first_name, selectedDriver?.last_name]
          .filter(Boolean)
          .join(' ') ||
        'Assigned Driver';

      setSuccessModalData({
        visible: true,
        vehicleNo: assignedVehicleNo,
        driverName: assignedDriverName,
        loadedQty: String(qty),
        unit: targetUnit,
        remainingQty: newRemaining,
        totalQty: totalLoadQuantity,
        assignedQty: newAssignedTotal,
        fromAllTrip,
      });

      // Reset form fields so the transporter can immediately assign the next load:
      setSelectedFleet(null);
      setSelectedDriver(null);
      setLoadCapacity('');
      setActualMaterialLoaded('');
      setSelectedFiles([]);

      // Invalidate and refresh queries so available fleet/drivers update dynamically
      refetchLoadDetails();
      refetchTrips();
      refetchFleet();
      refetchDrivers();
    } catch (err: any) {
      const errorMsg = formatErrorMessage(
        err,
        'Failed to assign trip. Please check your selections and try again.',
      );
      showError(errorMsg, 'Trip Assignment Failed');
    } finally {
      assigningRef.current = false;
      setIsAssigning(false);
    }
  };

  // Whole load assigned: make sure it is confirmed (POST /loads/{id}/confirm-trip-assigned, unless
  // the load is already "assigned"), then open Active Shipments
  const moveToActiveShipments = async () => {
    const loadStatus = String(activeLoad?.status || '').toLowerCase();
    if (loadStatus !== 'assigned') {
      try {
        await loadsApi.confirmTripAssigned(loadId);
      } catch (confirmErr: any) {
        showError(
          formatErrorMessage(
            confirmErr,
            'The load could not be marked as fully assigned. Please refresh and try again.',
          ),
          'Confirm Assignment Failed',
        );
        return;
      }
    }
    queryClient.invalidateQueries({ queryKey: [ACTIVE_SHIPMENTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: ['loads'] });
    navigation.navigate('HomeTabs', { screen: 'Shipments' });
  };

  // All Trip Assign action: pre-fills remaining quantity or fleet capacity and assigns
  const handleAllTripAssign = async () => {
    if (assigningRef.current) return;

    // Re-read the assigned trips (GET /loads/{id}/all_trip) so the remaining load is current
    assigningRef.current = true;
    setIsAssigning(true);
    let latestRemaining = remainingLoadQuantity;
    try {
      const result = await refetchTrips();
      if (Array.isArray(result?.data)) {
        latestRemaining = Math.max(
          0,
          totalLoadQuantity - sumAssignedQuantity(result.data),
        );
      }
    } catch {
      // Keep the on-screen figure if the refresh fails
    } finally {
      assigningRef.current = false;
      setIsAssigning(false);
    }

    // Complete load already assigned: no form needed, move it to Active Shipments
    if (latestRemaining <= 0) {
      await moveToActiveShipments();
      return;
    }

    if (!selectedVehicleType) {
      showError(
        'Please select a Vehicle Type before assigning.',
        'Validation Error',
      );
      return;
    }
    if (!selectedFleet) {
      showError(
        'Please select an available Vehicle Number.',
        'Validation Error',
      );
      return;
    }

    if (!actualMaterialLoaded || Number(actualMaterialLoaded) <= 0) {
      // Everything in the load's unit: fill the remaining load, capped at the vehicle's capacity
      const fleetCap = capacityInLoadUnit;
      const suggestQty =
        latestRemaining < fleetCap || fleetCap <= 0
          ? latestRemaining
          : fleetCap;
      setActualMaterialLoaded(String(suggestQty));
      // Submit the suggested quantity directly; state has not re-rendered yet
      handleAssignTrip(String(suggestQty), true);
      return;
    }
    handleAssignTrip(undefined, true);
  };

  // Status classification helpers
  const isDeliveredStatus = (status?: string) => {
    const s = (status || '').toLowerCase().trim();
    return s === 'delivered' || s === 'completed';
  };

  const isMovingStatus = (status?: string) => {
    const s = (status || '').toLowerCase().trim();
    return (
      (s.includes('transit') ||
        s.includes('start') ||
        s.includes('load') ||
        s.includes('pickup') ||
        s.includes('moving') ||
        s.includes('dispatch')) &&
      !isDeliveredStatus(status)
    );
  };

  const isPendingStatus = (status?: string) => {
    const s = (status || '').toLowerCase().trim();
    return s === 'assigned' || s === 'pending' || s === 'scheduled' || !s;
  };

  // ---- Edit an assigned trip: PUT /api/loads/{load_id}/trip/update (multipart) ----
  const [editingTrip, setEditingTrip] = useState<any | null>(null);
  const editingTripQty = editingTrip
    ? Number(editingTrip.actual_material_loaded) || 0
    : 0;

  const getTripMongoId = (trip: any) =>
    [trip?._id, trip?.id, trip?.trip_id].find(
      v => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v),
    );

  const resetAssignmentForm = () => {
    setSelectedFleet(null);
    setSelectedDriver(null);
    setLoadCapacity('');
    setActualMaterialLoaded('');
    setSelectedFiles([]);
  };

  const handleStartEditTrip = (trip: any) => {
    const vehicleType =
      vehicleTypes.find(vt => vt.id === trip.vehicle_type_id) ||
      vehicleTypes.find(
        vt =>
          vt.name?.toLowerCase() ===
          String(trip.vehicle_type || '').toLowerCase(),
      ) ||
      null;
    const materialName = String(
      trip.material_type ||
        (Array.isArray(trip.material_types) ? trip.material_types[0] : '') ||
        '',
    ).toLowerCase();
    const material =
      materialTypes.find(
        mt =>
          mt.id === trip.material_type_id ||
          mt.name?.toLowerCase() === materialName,
      ) || selectedMaterialType;

    setEditingTrip(trip);
    setSelectedVehicleType(vehicleType);
    // The trip's own vehicle and driver are busy, so they are not in the "available" lists
    setSelectedFleet({
      id: String(trip.vehicle_no || trip.vehicle_id || ''),
      _id: String(trip.vehicle_no || trip.vehicle_id || ''),
      vehicle_registration_no: trip.vehicle_registration_no,
      max_payload: Number(trip.load_capacity) || undefined,
      max_payload_unit: targetUnit,
    } as any);
    setLoadCapacity(String(trip.load_capacity ?? ''));
    setCapacityUnit(targetUnit);
    setActualMaterialLoaded(String(trip.actual_material_loaded ?? ''));
    setSelectedMaterialType(material || null);
    setSelectedDriver({
      id: String(trip.driver_id || ''),
      full_name: trip.driver_name,
      driver_source: trip.driver_source,
      driver_type: trip.driver_type,
    } as any);
    setAmount(trip.amount != null ? String(trip.amount) : '');
    scrollViewRef.current?.scrollTo({ y: mvs(250), animated: true });
  };

  const handleCancelEditTrip = () => {
    setEditingTrip(null);
    resetAssignmentForm();
  };

  const handleUpdateTrip = async () => {
    if (!editingTrip || assigningRef.current) return;
    const tripMongoId = getTripMongoId(editingTrip);
    if (!tripMongoId) {
      showError('This trip cannot be edited (missing trip id).', 'Edit Trip');
      return;
    }
    if (!validateForm(actualMaterialLoaded)) return;

    assigningRef.current = true;
    setIsAssigning(true);
    try {
      const fleetId = selectedFleet!._id || selectedFleet!.id || '';
      const driverId = selectedDriver!.id || selectedDriver!._id || '';
      const driverChanged =
        String(driverId) !== String(editingTrip.driver_id || '');
      const fleetChanged =
        String(fleetId) !==
        String(editingTrip.vehicle_no || editingTrip.vehicle_id || '');

      const formData = new FormData();
      formData.append('trip_id', tripMongoId);
      formData.append('is_plan_handover', 'false');
      formData.append(
        'is_driver_change',
        String(driverChanged && !fleetChanged),
      );
      formData.append(
        'is_fleet_change',
        String(fleetChanged && !driverChanged),
      );
      formData.append('is_both_change', String(driverChanged && fleetChanged));
      formData.append('vehicle_type', selectedVehicleType!.id);
      formData.append('vehicle_no', fleetId);
      formData.append('vehicle_id', fleetId);
      formData.append('driver_id', driverId);
      formData.append('load_capacity', String(loadCapacity));
      formData.append(
        'actual_material_loaded',
        String(Number(actualMaterialLoaded) || 0),
      );
      formData.append('material_type', selectedMaterialType!.id);
      if (!isManagedDriver) {
        formData.append('amount', String(amount).replace(/[^0-9.]/g, ''));
      }
      for (const file of selectedFiles) {
        const multipartFile = await fileToBlob(file);
        formData.append('ebay_files', multipartFile as any);
      }

      await loadsApi.updateTripHandover(loadId, formData);
      Alert.alert(
        'Trip Updated',
        `${editingTrip.trip_number || 'Trip'} has been updated.`,
      );
      setEditingTrip(null);
      resetAssignmentForm();
      refetchLoadDetails();
      refetchTrips();
      refetchFleet();
      refetchDrivers();
    } catch (err: any) {
      showError(
        formatErrorMessage(err, 'Could not update the trip. Please retry.'),
        'Update Failed',
      );
    } finally {
      assigningRef.current = false;
      setIsAssigning(false);
    }
  };

  // Delete an assigned (not yet started) trip: DELETE /api/loads/{load_id}/trip/delete
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null);
  const handleDeleteTrip = (trip: any) => {
    const tripMongoId = [trip._id, trip.id, trip.trip_id].find(
      v => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v),
    );
    if (!tripMongoId) {
      showError(
        'This trip cannot be deleted (missing trip id).',
        'Delete Trip',
      );
      return;
    }
    Alert.alert(
      'Delete Trip',
      `Delete ${
        trip.trip_number || 'this trip'
      }? Its quantity will become unassigned again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingTripId(tripMongoId);
            try {
              await loadsApi.deleteTrip(loadId, tripMongoId);
              refetchTrips();
              refetchLoadDetails();
              refetchFleet();
              refetchDrivers();
            } catch (err: any) {
              showError(
                formatErrorMessage(
                  err,
                  'Could not delete the trip. Please retry.',
                ),
                'Delete Failed',
              );
            } finally {
              setDeletingTripId(null);
            }
          },
        },
      ],
    );
  };

  // Trip movement advancement handler (PUT /api/loads/{load_id}/trip-status)
  const handleAdvanceTripStatus = async (
    trip: any,
    specificStatus?: string,
  ) => {
    const tripId = trip.id || trip._id || '';
    const currentStatus = (trip.status || 'assigned').toLowerCase().trim();

    let nextStatus = specificStatus;
    if (!nextStatus) {
      if (currentStatus === 'assigned' || currentStatus === 'pending') {
        nextStatus = 'started';
      } else if (
        currentStatus === 'started' ||
        currentStatus === 'at_pickup' ||
        currentStatus === 'loading'
      ) {
        nextStatus = 'in_transit';
      } else if (
        currentStatus === 'in_transit' ||
        currentStatus === 'at_delivery' ||
        currentStatus === 'unloading'
      ) {
        nextStatus = 'delivered';
      } else {
        nextStatus = 'delivered';
      }
    }

    try {
      setIsMovingTripId(tripId);
      await updateTripStatusMutation.mutateAsync({
        loadId,
        status: nextStatus,
        trip_id: tripId,
      });
      await Promise.all([refetchTrips(), refetchLoadDetails()]);
    } catch (err: any) {
      const msg = formatErrorMessage(
        err,
        'Failed to update load movement status.',
      );
      showError(msg, 'Status Update Failed');
    } finally {
      setIsMovingTripId(null);
      setStatusSheetTrip(null);
    }
  };

  // Total Load calculation
  const totalLoadQuantity = useMemo(() => {
    const total =
      activeLoad?.max_payload ??
      activeLoad?.weight ??
      activeLoad?.total_load_quantity ??
      900;
    const num = Number(total);
    return isNaN(num) || num <= 0 ? 900 : num;
  }, [activeLoad]);

  const assignedLoadQuantity = useMemo(
    () => sumAssignedQuantity(loadTripsData),
    [loadTripsData],
  );

  const remainingLoadQuantity = useMemo(() => {
    return Math.max(0, totalLoadQuantity - assignedLoadQuantity);
  }, [totalLoadQuantity, assignedLoadQuantity]);

  // GET /loads/{id}/all_trip covers the whole load → hide the form, offer trip actions instead
  const isFullyAssigned =
    Boolean(loadTripsData && loadTripsData.length > 0) &&
    remainingLoadQuantity <= 0;

  const movingTrips = useMemo(() => {
    if (!loadTripsData || loadTripsData.length === 0) return [];
    return loadTripsData.filter(t => isMovingStatus(t.status));
  }, [loadTripsData]);

  const movingLoadQuantity = useMemo(() => {
    return movingTrips.reduce((sum, trip) => {
      const qty = Number(
        trip.actual_material_loaded ||
          trip.material_loaded ||
          trip.capacity ||
          0,
      );
      return sum + (isNaN(qty) ? 0 : qty);
    }, 0);
  }, [movingTrips]);

  const deliveredTrips = useMemo(() => {
    if (!loadTripsData || loadTripsData.length === 0) return [];
    return loadTripsData.filter(t => isDeliveredStatus(t.status));
  }, [loadTripsData]);

  const deliveredLoadQuantity = useMemo(() => {
    return deliveredTrips.reduce((sum, trip) => {
      const qty = Number(
        trip.actual_material_loaded ||
          trip.material_loaded ||
          trip.capacity ||
          0,
      );
      return sum + (isNaN(qty) ? 0 : qty);
    }, 0);
  }, [deliveredTrips]);

  const pendingTrips = useMemo(() => {
    if (!loadTripsData || loadTripsData.length === 0) return [];
    return loadTripsData.filter(t => isPendingStatus(t.status));
  }, [loadTripsData]);

  const pendingLoadQuantity = useMemo(() => {
    return pendingTrips.reduce((sum, trip) => {
      const qty = Number(
        trip.actual_material_loaded ||
          trip.material_loaded ||
          trip.capacity ||
          0,
      );
      return sum + (isNaN(qty) ? 0 : qty);
    }, 0);
  }, [pendingTrips]);

  // The load's original unit (load_unit); without one, use the vehicle's unit rather than assuming Ton
  const targetUnit = useMemo(() => {
    return getCapacityUnitLabel(
      activeLoad?.load_unit ??
        activeLoad?.weight_unit ??
        activeLoad?.unit ??
        capacityUnit,
    );
  }, [activeLoad, capacityUnit]);

  // Quantities are entered and stored in the load's original unit
  const loadedInLoadUnit = useMemo(
    () => Number(actualMaterialLoaded) || 0,
    [actualMaterialLoaded],
  );

  // Shown and sent as the API returns it (capacityUnit); this converted value is only used to
  // compare the vehicle's capacity with quantities in the load's unit
  const capacityInLoadUnit = useMemo(
    () =>
      loadCapacity
        ? convertCapacity(Number(loadCapacity) || 0, capacityUnit, targetUnit)
        : 0,
    [loadCapacity, capacityUnit, targetUnit],
  );

  const deliveredPct = Math.min(
    100,
    Math.round((deliveredLoadQuantity / totalLoadQuantity) * 100),
  );
  const movingPct = Math.min(
    100 - deliveredPct,
    Math.round((movingLoadQuantity / totalLoadQuantity) * 100),
  );
  const pendingPct = Math.min(
    100 - deliveredPct - movingPct,
    Math.round((pendingLoadQuantity / totalLoadQuantity) * 100),
  );

  // Initial screen loading check
  const isInitialScreenLoading =
    isLoadDetailsLoading &&
    !initialLoad &&
    isVehicleTypesLoading &&
    isMaterialTypesLoading;

  if (isInitialScreenLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>
            Loading Trip Assignment Details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Filtered dropdown items
  const filteredDropdownItems = dropdownConfig.items.filter(
    item =>
      item.label.toLowerCase().includes(dropdownSearch.toLowerCase()) ||
      (item.sublabel &&
        item.sublabel.toLowerCase().includes(dropdownSearch.toLowerCase())),
  );

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <RightArrowIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
            </View>
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Trip Assignment</Text>
            <Text style={styles.headerSubtitle}>
              #
              {activeLoad?.load_number ||
                activeLoad?.reference_number ||
                loadId}
            </Text>
          </View>
          <View style={styles.headerRightSpacer} />
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* SECTION A: Load Summary Card */}
          <View style={styles.summaryCard}>
            {/* Top row: Company + Load Number + Contact Badge */}
            <View style={styles.summaryHeaderRow}>
              <View style={styles.summaryMetaLeft}>
                <Text style={styles.summaryCompanyName} numberOfLines={1}>
                  {activeLoad?.shipper_company_name ||
                    activeLoad?.company_name ||
                    activeLoad?.companyName ||
                    'Shipper Company'}
                </Text>
                <Text style={styles.summaryLoadId}>
                  #
                  {activeLoad?.load_number ||
                    activeLoad?.reference_number ||
                    loadId}
                </Text>
              </View>

              {/* Contact Pill */}
              <View style={styles.contactBadge}>
                <Text style={styles.contactIcon}>👤</Text>
                <Text style={styles.contactBadgeText} numberOfLines={1}>
                  {[
                    activeLoad?.contact_person ||
                      activeLoad?.contact_name ||
                      'Vaishali Chandna',
                    activeLoad?.contact_number ||
                      activeLoad?.phone_number ||
                      '8302526512',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            </View>

            {/* Route timeline */}
            <View style={styles.routeContainer}>
              <View style={styles.routePoint}>
                <View style={styles.pinOrigin}>
                  <Text style={styles.pinIcon}>📍</Text>
                </View>
                <View style={styles.routeDetails}>
                  <Text style={styles.routeCity} numberOfLines={1}>
                    {activeLoad?.source_city ||
                      activeLoad?.source_address ||
                      activeLoad?.origin ||
                      'Source City'}
                  </Text>
                  <Text style={styles.routeDate}>
                    {activeLoad?.source_datetime
                      ? new Date(activeLoad.source_datetime).toLocaleDateString(
                          'en-GB',
                        )
                      : activeLoad?.originDate || '07/08/26'}
                  </Text>
                </View>
              </View>

              {/* Connecting line with distance */}
              <View style={styles.routeConnector}>
                <View style={styles.connectorLine} />
                <View style={styles.distanceChip}>
                  <Text style={styles.distanceChipText}>
                    {activeLoad?.distance || activeLoad?.distance_km
                      ? `${activeLoad?.distance || activeLoad?.distance_km} km`
                      : '16.74 km'}
                  </Text>
                </View>
                <View style={styles.connectorLine} />
              </View>

              <View style={styles.routePoint}>
                <View style={styles.pinDestination}>
                  <Text style={styles.pinIcon}>📍</Text>
                </View>
                <View style={styles.routeDetails}>
                  <Text style={styles.routeCity} numberOfLines={1}>
                    {activeLoad?.destination_city ||
                      activeLoad?.destination_address ||
                      activeLoad?.destination ||
                      'Destination City'}
                  </Text>
                  <Text style={styles.routeDate}>
                    {activeLoad?.destination_datetime
                      ? new Date(
                          activeLoad.destination_datetime,
                        ).toLocaleDateString('en-GB')
                      : activeLoad?.destinationDate || '07/08/26'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Metadata Tags */}
            <View style={styles.summaryTagsRow}>
              <View style={styles.tagPill}>
                <TruckIcon width={ms(12)} height={mvs(12)} color="#065F46" />
                <Text style={styles.tagPillText}>
                  {activeLoad?.vehicle_type ||
                    activeLoad?.truck_type ||
                    'Container Truck'}
                </Text>
              </View>

              <View style={styles.tagPill}>
                <MaterialIcon width={ms(12)} height={mvs(12)} color="#065F46" />
                <Text style={styles.tagPillText}>
                  {activeLoad?.type_of_material ||
                    activeLoad?.material ||
                    'Cement'}
                </Text>
              </View>

              <View style={styles.tagPill}>
                <WeightIcon width={ms(12)} height={mvs(12)} color="#065F46" />
                <Text style={styles.tagPillText}>
                  {totalLoadQuantity} {targetUnit}
                </Text>
              </View>
            </View>
          </View>

          {/* SECTION B: Total Load & Movement Live Metrics */}
          <View style={styles.totalLoadSection}>
            <View style={styles.totalLoadHeaderRow}>
              <Text style={styles.totalLoadLabel}>
                Total Load :{' '}
                <Text style={styles.totalLoadValue}>
                  {assignedLoadQuantity} / {totalLoadQuantity} {targetUnit}
                </Text>
              </Text>
              <View
                style={[
                  styles.loadQuotaPill,
                  remainingLoadQuantity <= 0
                    ? styles.loadQuotaFullPill
                    : styles.loadQuotaPendingPill,
                ]}
              >
                <Text
                  style={[
                    styles.loadQuotaText,
                    remainingLoadQuantity <= 0
                      ? styles.loadQuotaFullText
                      : styles.loadQuotaPendingText,
                  ]}
                >
                  {remainingLoadQuantity <= 0
                    ? `✓ All ${totalLoadQuantity} ${targetUnit} Assigned`
                    : `${remainingLoadQuantity} ${targetUnit} Remaining`}
                </Text>
              </View>
            </View>

            {/* Dynamic Multi-segment Live Progress Bar */}
            <View style={styles.multiProgressBar}>
              {deliveredPct > 0 ? (
                <View
                  style={[
                    styles.progressSegment,
                    { width: `${deliveredPct}%`, backgroundColor: '#059669' },
                  ]}
                />
              ) : null}
              {movingPct > 0 ? (
                <View
                  style={[
                    styles.progressSegment,
                    { width: `${movingPct}%`, backgroundColor: '#2563EB' },
                  ]}
                />
              ) : null}
              {pendingPct > 0 ? (
                <View
                  style={[
                    styles.progressSegment,
                    { width: `${pendingPct}%`, backgroundColor: '#D97706' },
                  ]}
                />
              ) : null}
            </View>

            {/* Live Metrics Grid: Target, Assigned */}
            <View style={styles.metricsSummaryGrid}>
              <View style={styles.metricSummaryCard}>
                <Text style={styles.metricSummaryLabel}>Target Load</Text>
                <Text style={styles.metricSummaryValue}>
                  {totalLoadQuantity} {targetUnit}
                </Text>
                <Text style={styles.metricSummarySub}>Total order</Text>
              </View>

              <View style={styles.metricSummaryCard}>
                <Text style={styles.metricSummaryLabel}>Assigned</Text>
                <Text style={[styles.metricSummaryValue, { color: '#D97706' }]}>
                  {assignedLoadQuantity} {targetUnit}
                </Text>
                <Text style={styles.metricSummarySub}>
                  {loadTripsData?.length || 0}{' '}
                  {loadTripsData?.length === 1 ? 'load' : 'loads'}
                </Text>
              </View>
            </View>
          </View>

          {/* SECTION C: Assignment Form (hidden once the whole load is assigned, unless editing a trip) */}
          {isFullyAssigned && !editingTrip ? (
            <View style={styles.fullyAssignedCard} testID="trip-fully-assigned">
              <Text style={styles.fullyAssignedTitle}>
                ✓ Complete load assigned ({totalLoadQuantity} {targetUnit})
              </Text>
              <Text style={styles.fullyAssignedSubtitle}>
                Manage the assigned trips below.
              </Text>
              {/* Complete load assigned: All Trip Assign moves it to Active Shipments */}
              <TouchableOpacity
                style={[
                  styles.allTripAssignButton,
                  isAssigning && styles.buttonDisabled,
                ]}
                onPress={handleAllTripAssign}
                activeOpacity={0.8}
                disabled={isAssigning}
                testID="trip-all-assign-btn"
              >
                <Text style={styles.allTripAssignText}>All Trip Assign</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.formCard}>
                {/* Multi-load assignment banner */}
                <View style={styles.formLoadCounterBanner}>
                  <View style={styles.formLoadCounterHeader}>
                    <Text style={styles.formLoadCounterTitle}>
                      {editingTrip
                        ? `Edit ${editingTrip.trip_number || 'Trip'}`
                        : loadTripsData && loadTripsData.length > 0
                        ? `Assign Load #${loadTripsData.length + 1}`
                        : 'Assign First Load'}
                    </Text>
                    <View style={styles.formLoadCountPill}>
                      <Text style={styles.formLoadCountPillText}>
                        {loadTripsData?.length || 0} Created
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.formLoadCounterSubtitle}>
                    {remainingLoadQuantity > 0
                      ? `${remainingLoadQuantity} ${targetUnit} remaining to fulfill total load requirement`
                      : 'Total load capacity has been fulfilled. You can assign additional vehicles if needed.'}
                  </Text>
                </View>

                {/* Field 1: Vehicle Type */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Vehicle Type <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.dropdownInput}
                    onPress={openVehicleTypeDropdown}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownInputText,
                        !selectedVehicleType && styles.placeholderText,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedVehicleType?.name || 'Select Vehicle Type'}
                    </Text>
                    <Text style={styles.dropdownArrow}>▼</Text>
                  </TouchableOpacity>
                </View>

                {/* Field 2: Vehicle No. */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Vehicle No. <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.dropdownInput,
                      !selectedVehicleType && styles.disabledInput,
                    ]}
                    onPress={openVehicleNumberDropdown}
                    activeOpacity={0.7}
                    disabled={!selectedVehicleType}
                  >
                    {isFleetLoading ? (
                      <View style={styles.inlineLoading}>
                        <ActivityIndicator size="small" color="#DC2626" />
                        <Text style={styles.inlineLoadingText}>
                          Loading vehicles...
                        </Text>
                      </View>
                    ) : (
                      <>
                        <Text
                          style={[
                            styles.dropdownInputText,
                            !selectedFleet && styles.placeholderText,
                          ]}
                          numberOfLines={1}
                        >
                          {selectedFleet?.vehicle_registration_no ||
                            selectedFleet?.vehicle_reg_no ||
                            (selectedVehicleType
                              ? 'Select Vehicle Number'
                              : 'Select Vehicle Type first')}
                        </Text>
                        <Text style={styles.dropdownArrow}>▼</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  {isFleetError && (
                    <TouchableOpacity onPress={() => refetchFleet()}>
                      <Text style={styles.retryLinkText}>
                        Failed to load vehicles. Tap to retry.
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Field 3: Load Capacity (Read-Only, vehicle capacity in the load's original unit) */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Load capacity <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <View
                    style={[styles.textInputContainer, styles.readOnlyInput]}
                  >
                    <TextInput
                      style={[styles.textInput, styles.readOnlyTextInput]}
                      value={loadCapacity ? String(loadCapacity) : ''}
                      editable={false}
                      placeholder="Auto-populated from selected vehicle"
                      placeholderTextColor="#94A3B8"
                      testID="trip-load-capacity"
                    />
                    <View style={styles.unitBadge}>
                      <Text style={styles.unitBadgeText}>{capacityUnit}</Text>
                    </View>
                  </View>
                </View>

                {/* Field 4: Actual Material Loaded (in the load's original unit) */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Actual Material Loaded ({targetUnit}){' '}
                    <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <View style={styles.textInputContainer}>
                    <TextInput
                      style={styles.textInput}
                      value={actualMaterialLoaded}
                      onChangeText={text =>
                        setActualMaterialLoaded(text.replace(/[^0-9.]/g, ''))
                      }
                      placeholder="Enter actual material loaded"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      editable={Boolean(selectedFleet)}
                    />
                  </View>
                  {loadedInLoadUnit > capacityInLoadUnit &&
                    capacityInLoadUnit > 0 && (
                      <Text style={styles.warningText}>
                        ⚠️ Loaded quantity exceeds vehicle capacity (
                        {loadCapacity} {capacityUnit}).
                      </Text>
                    )}
                  {/* When editing, the trip's own quantity is available to it again */}
                  {loadedInLoadUnit > remainingLoadQuantity + editingTripQty &&
                  remainingLoadQuantity + editingTripQty > 0 ? (
                    <Text
                      style={styles.warningText}
                      testID="material-exceeds-remaining"
                    >
                      ⚠️ Exceeds the remaining load (
                      {remainingLoadQuantity + editingTripQty} {targetUnit}).
                    </Text>
                  ) : null}
                </View>

                {/* Field 5: Material Type */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Material Type <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.dropdownInput}
                    onPress={openMaterialTypeDropdown}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownInputText,
                        !selectedMaterialType && styles.placeholderText,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedMaterialType?.name || 'Select Material Type'}
                    </Text>
                    <Text style={styles.dropdownArrow}>▼</Text>
                  </TouchableOpacity>
                </View>

                {/* Field 6: Driver */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Driver <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.dropdownInput}
                    onPress={openDriverDropdown}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownInputText,
                        !selectedDriver && styles.placeholderText,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedDriver?.full_name
                        ? `${selectedDriver.full_name} (${
                            selectedDriver.driver_source === 'self' ||
                            selectedDriver.driver_type === 'contract_driver'
                              ? 'self'
                              : 'managed'
                          })`
                        : 'Select Driver'}
                    </Text>
                    <Text style={styles.dropdownArrow}>▼</Text>
                  </TouchableOpacity>
                </View>

                {/* Field 7: Amount (₹) — hidden for managed drivers */}
                {!isManagedDriver ? (
                  <View style={styles.formGroup} testID="trip-amount-field">
                    <Text style={styles.fieldLabel}>
                      Amount (₹) <Text style={styles.requiredAsterisk}>*</Text>
                    </Text>
                    <View style={styles.amountInputRow}>
                      <View style={styles.currencyPrefix}>
                        <Text style={styles.currencyPrefixText}>₹</Text>
                      </View>
                      <TextInput
                        style={styles.amountTextInput}
                        value={amount}
                        onChangeText={text =>
                          setAmount(text.replace(/[^0-9.]/g, ''))
                        }
                        placeholder="2000"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                ) : null}

                {/* Field 8: Documents Upload */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Documents <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>

                  {/* Upload Button matching web/mobile screenshot */}
                  <TouchableOpacity
                    style={styles.uploadDashedButton}
                    onPress={() => setIsPickerVisible(true)}
                    activeOpacity={0.8}
                  >
                    <DocumentIcon
                      width={ms(16)}
                      height={mvs(16)}
                      color="#DC2626"
                    />
                    <Text style={styles.uploadButtonText}>
                      {selectedFiles.length > 0
                        ? `${selectedFiles.length} file${
                            selectedFiles.length > 1 ? 's' : ''
                          }`
                        : 'Upload Documents / Photos'}
                    </Text>
                  </TouchableOpacity>

                  {/* Selected Files List with Thumbnail Previews */}
                  {selectedFiles.length > 0 && (
                    <View style={styles.selectedFilesList}>
                      {selectedFiles.map((file, idx) => {
                        const isPdfFile =
                          file.name?.toLowerCase().endsWith('.pdf') ||
                          file.type?.includes('pdf');
                        const isImgFile =
                          !isPdfFile &&
                          (file.type?.includes('image') ||
                            Boolean(
                              file.name?.match(/\.(jpg|jpeg|png|webp)$/i),
                            ) ||
                            file.uri.startsWith('data:image') ||
                            file.uri.startsWith('content://') ||
                            file.uri.startsWith('file://'));

                        return (
                          <TouchableOpacity
                            key={idx}
                            style={styles.fileItemCard}
                            activeOpacity={0.85}
                            onPress={() => setPreviewDocument(file)}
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
                                  <PdfIcon
                                    width={ms(20)}
                                    height={mvs(20)}
                                    color="#DC2626"
                                  />
                                </View>
                              ) : (
                                <View style={styles.pdfIconWrapper}>
                                  <DocumentIcon
                                    width={ms(20)}
                                    height={mvs(20)}
                                    color="#DC2626"
                                  />
                                </View>
                              )}

                              <View style={styles.fileItemMeta}>
                                <Text
                                  style={styles.fileNameText}
                                  numberOfLines={1}
                                >
                                  {file.name}
                                </Text>
                                <Text style={styles.fileSizeText}>
                                  {file.size
                                    ? `${(file.size / (1024 * 1024)).toFixed(
                                        2,
                                      )} MB • `
                                    : ''}
                                  {isPdfFile
                                    ? 'PDF Document'
                                    : 'Image Asset (Tap to preview)'}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.fileItemActions}>
                              <TouchableOpacity
                                style={styles.viewBadgeBtn}
                                onPress={() => setPreviewDocument(file)}
                                hitSlop={{
                                  top: 8,
                                  bottom: 8,
                                  left: 8,
                                  right: 8,
                                }}
                              >
                                <EyeIcon
                                  width={ms(14)}
                                  height={mvs(14)}
                                  color="#2563EB"
                                />
                                <Text style={styles.viewBadgeText}>
                                  Preview
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.removeActionBtn}
                                onPress={() => removeFile(idx)}
                                hitSlop={{
                                  top: 8,
                                  bottom: 8,
                                  left: 8,
                                  right: 8,
                                }}
                              >
                                <RedCrossIcon
                                  width={ms(12)}
                                  height={mvs(12)}
                                  color="#DC2626"
                                />
                              </TouchableOpacity>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>

                {/* Actions: Assign Button */}
                <TouchableOpacity
                  style={[
                    styles.assignButton,
                    isAssigning && styles.buttonDisabled,
                  ]}
                  onPress={() =>
                    editingTrip ? handleUpdateTrip() : handleAssignTrip()
                  }
                  activeOpacity={0.85}
                  disabled={isAssigning}
                  testID="trip-assign-btn"
                >
                  {isAssigning ? (
                    <View style={styles.buttonLoadingRow}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.assignButtonText}>
                        {editingTrip ? 'Updating Trip...' : 'Assigning Trip...'}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.assignButtonText}>
                      {editingTrip ? 'Update Trip' : 'Assign'}
                    </Text>
                  )}
                </TouchableOpacity>

                {editingTrip ? (
                  <TouchableOpacity
                    style={styles.cancelEditButton}
                    onPress={handleCancelEditTrip}
                    disabled={isAssigning}
                    activeOpacity={0.8}
                    testID="trip-cancel-edit-btn"
                  >
                    <Text style={styles.cancelEditButtonText}>Cancel Edit</Text>
                  </TouchableOpacity>
                ) : null}

                {/* All Trip Assign button matching screenshot (not while editing a trip) */}
                {!editingTrip ? (
                  <TouchableOpacity
                    style={[
                      styles.allTripAssignButton,
                      isAssigning && styles.buttonDisabled,
                    ]}
                    onPress={handleAllTripAssign}
                    activeOpacity={0.8}
                    disabled={isAssigning}
                    testID="trip-all-assign-btn"
                  >
                    <Text style={styles.allTripAssignText}>
                      All Trip Assign
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          )}

          {/* SECTION D: Existing Assigned Trips & Live Journey Movement */}
          <View style={styles.existingTripsSection}>
            <View style={styles.existingTripsHeader}>
              <Text style={styles.existingTripsTitle}>
                Assigned Trips / Loads
              </Text>
              <View style={styles.tripsCountBadge}>
                <Text style={styles.tripsCountText}>
                  {loadTripsData?.length || 0}
                </Text>
              </View>
            </View>

            {isTripsLoading ? (
              <View style={styles.tripsLoadingContainer}>
                <ActivityIndicator size="small" color="#DC2626" />
                <Text style={styles.tripsLoadingText}>
                  Loading assigned trips...
                </Text>
              </View>
            ) : !loadTripsData || loadTripsData.length === 0 ? (
              <View style={styles.emptyTripsContainer}>
                <Text style={styles.emptyTripsText}>
                  No trips assigned yet. Assign vehicle loads above.
                </Text>
              </View>
            ) : (
              <View style={styles.tripsList}>
                {loadTripsData.map((trip: any, index: number) => {
                  const tripId = trip.id || trip._id || String(index);
                  const isDelivered = isDeliveredStatus(trip.status);
                  const isMoving = isMovingStatus(trip.status);
                  const tripUnit = getCapacityUnitLabel(
                    trip.unit ||
                      trip.material_loaded_unit ||
                      trip.capacity_unit ||
                      targetUnit,
                  );

                  return (
                    <View key={`${tripId}-${index}`} style={styles.tripCard}>
                      <View style={styles.tripCardTop}>
                        <View style={styles.tripCardTitleRow}>
                          <Text style={styles.tripCardNumber}>
                            Load / Trip #
                            {trip.trip_number ||
                              trip.id?.slice(-6) ||
                              index + 1}
                          </Text>
                          {isMoving ? (
                            <View style={styles.movingPulseBadge}>
                              <TruckIcon
                                width={ms(11)}
                                height={mvs(11)}
                                color="#1D4ED8"
                              />
                              <Text style={styles.movingPulseText}>MOVING</Text>
                            </View>
                          ) : null}
                        </View>

                        <View
                          style={[
                            styles.tripStatusBadge,
                            isDelivered
                              ? styles.tripStatusDeliveredBadge
                              : isMoving
                              ? styles.tripStatusMovingBadge
                              : styles.tripStatusPendingBadge,
                          ]}
                        >
                          <Text
                            style={[
                              styles.tripStatusText,
                              isDelivered
                                ? styles.tripStatusDeliveredText
                                : isMoving
                                ? styles.tripStatusMovingText
                                : styles.tripStatusPendingText,
                            ]}
                          >
                            {(trip.status || 'ASSIGNED').toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.tripDetailsGrid}>
                        <View style={styles.tripDetailItem}>
                          <Text style={styles.tripDetailLabel}>
                            Vehicle No.
                          </Text>
                          <Text style={styles.tripDetailValue}>
                            {trip.vehicle_registration_no ||
                              trip.vehicle_reg_no ||
                              trip.registration_no ||
                              trip.vehicle?.vehicle_registration_no ||
                              trip.vehicle_number ||
                              (typeof trip.vehicle_no === 'string' &&
                              !/^[0-9a-fA-F]{24}$/.test(trip.vehicle_no)
                                ? trip.vehicle_no
                                : undefined) ||
                              '--'}
                          </Text>
                        </View>
                        <View style={styles.tripDetailItem}>
                          <Text style={styles.tripDetailLabel}>Driver</Text>
                          <Text style={styles.tripDetailValue}>
                            {trip.driver_name || trip.driver?.full_name || '--'}
                          </Text>
                        </View>
                        <View style={styles.tripDetailItem}>
                          <Text style={styles.tripDetailLabel}>Loaded</Text>
                          <Text style={styles.tripDetailValue}>
                            {trip.actual_material_loaded ||
                              trip.material_loaded ||
                              '--'}{' '}
                            {tripUnit}
                          </Text>
                        </View>
                        <View style={styles.tripDetailItem}>
                          <Text style={styles.tripDetailLabel}>Amount</Text>
                          <Text style={styles.tripDetailValue}>
                            ₹
                            {trip.amount
                              ? Number(trip.amount).toLocaleString('en-IN')
                              : '--'}
                          </Text>
                        </View>
                      </View>

                      {/* Edit / Delete on every assigned trip that has not started */}
                      {isPendingStatus(trip.status) ? (
                        <View style={styles.tripManageRow}>
                          <TouchableOpacity
                            style={styles.tripEditButton}
                            onPress={() => handleStartEditTrip(trip)}
                            disabled={isAssigning || deletingTripId !== null}
                            activeOpacity={0.8}
                            testID={`trip-edit-${trip.trip_number || index}`}
                          >
                            <Text style={styles.tripEditButtonText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.tripDeleteButton}
                            onPress={() => handleDeleteTrip(trip)}
                            disabled={deletingTripId !== null}
                            activeOpacity={0.8}
                            testID={`trip-delete-${trip.trip_number || index}`}
                          >
                            {deletingTripId &&
                            [trip._id, trip.id, trip.trip_id].includes(
                              deletingTripId,
                            ) ? (
                              <ActivityIndicator size="small" color="#DC2626" />
                            ) : (
                              <Text style={styles.tripDeleteButtonText}>
                                Delete
                              </Text>
                            )}
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Attachment Options Bottom Sheet */}
        <ImagePickerBottomSheet
          visible={isPickerVisible}
          onClose={() => setIsPickerVisible(false)}
          onSelectCamera={handleCameraPick}
          onSelectGallery={handleGalleryPick}
          onSelectDocument={handleDocumentPick}
        />

        {/* Generic Dropdown Modal */}
        <Modal
          visible={dropdownConfig.visible}
          transparent
          animationType="fade"
          onRequestClose={() =>
            setDropdownConfig(prev => ({ ...prev, visible: false }))
          }
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() =>
              setDropdownConfig(prev => ({ ...prev, visible: false }))
            }
          >
            <TouchableOpacity
              activeOpacity={1}
              style={styles.modalContent}
              onPress={e => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{dropdownConfig.title}</Text>
                <TouchableOpacity
                  onPress={() =>
                    setDropdownConfig(prev => ({ ...prev, visible: false }))
                  }
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Search Bar for dropdown items */}
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search options..."
                placeholderTextColor="#94A3B8"
                value={dropdownSearch}
                onChangeText={setDropdownSearch}
              />

              {dropdownConfig.loading ? (
                <View style={styles.modalLoadingContainer}>
                  <ActivityIndicator size="small" color="#DC2626" />
                  <Text style={styles.modalLoadingText}>
                    Loading options...
                  </Text>
                </View>
              ) : filteredDropdownItems.length === 0 ? (
                <View style={styles.modalEmptyContainer}>
                  <Text style={styles.modalEmptyText}>
                    No matching options found.
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredDropdownItems}
                  keyExtractor={(item, index) => `${item.id}-${index}`}
                  style={styles.modalList}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.modalItem}
                      onPress={() => dropdownConfig.onSelect(item)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.modalItemLabel}>{item.label}</Text>
                        {item.sublabel ? (
                          <Text style={styles.modalItemSublabel}>
                            {item.sublabel}
                          </Text>
                        ) : null}
                      </View>
                      <RightArrowIcon
                        width={ms(14)}
                        height={mvs(14)}
                        color="#CBD5E1"
                      />
                    </TouchableOpacity>
                  )}
                />
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Success Modal for Multi-load Creation */}
        <Modal
          visible={Boolean(successModalData?.visible)}
          transparent
          animationType="slide"
          onRequestClose={() => setSuccessModalData(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.successModalCard}>
              <View style={styles.successIconCircle}>
                <CheckCircleIcon
                  width={ms(32)}
                  height={mvs(32)}
                  color="#059669"
                />
              </View>

              <Text style={styles.successModalTitle}>
                Load Assigned Successfully! 🎉
              </Text>
              <Text style={styles.successModalSubtitle}>
                Vehicle {successModalData?.vehicleNo} has been assigned with{' '}
                {successModalData?.driverName} for {successModalData?.loadedQty}{' '}
                {successModalData?.unit}.
              </Text>

              <View style={styles.successSummaryBox}>
                <View style={styles.successSummaryRow}>
                  <Text style={styles.successSummaryLabel}>
                    Total Assigned:
                  </Text>
                  <Text style={styles.successSummaryValue}>
                    {successModalData?.assignedQty} /{' '}
                    {successModalData?.totalQty} {targetUnit}
                  </Text>
                </View>
                <View style={styles.successSummaryDivider} />
                <View style={styles.successSummaryRow}>
                  <Text style={styles.successSummaryLabel}>
                    Remaining to Assign:
                  </Text>
                  <Text
                    style={[
                      styles.successSummaryValue,
                      {
                        color:
                          (successModalData?.remainingQty || 0) <= 0
                            ? '#059669'
                            : '#DC2626',
                      },
                    ]}
                  >
                    {(successModalData?.remainingQty || 0) <= 0
                      ? '0 (Fulfilled)'
                      : `${successModalData?.remainingQty} ${targetUnit}`}
                  </Text>
                </View>
              </View>

              <View style={styles.successModalButtonsCol}>
                {!successModalData?.fromAllTrip ? (
                  <TouchableOpacity
                    style={styles.assignAnotherButton}
                    testID="assign-another-load-btn"
                    onPress={() => {
                      setSuccessModalData(null);
                      scrollViewRef.current?.scrollTo({
                        y: mvs(250),
                        animated: true,
                      });
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.assignAnotherButtonText}>
                      + Assign Another Load
                    </Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={styles.viewAssignedButton}
                  onPress={() => {
                    setSuccessModalData(null);
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.viewAssignedButtonText}>
                    View All Assigned Loads
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Status Change Selection Modal */}
        <Modal
          visible={Boolean(statusSheetTrip)}
          transparent
          animationType="fade"
          onRequestClose={() => setStatusSheetTrip(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setStatusSheetTrip(null)}
          >
            <TouchableOpacity
              activeOpacity={1}
              style={styles.modalContent}
              onPress={e => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Update Movement Status (Trip #
                  {statusSheetTrip?.trip_number ||
                    statusSheetTrip?.id?.slice(-6) ||
                    ''}
                  )
                </Text>
                <TouchableOpacity
                  onPress={() => setStatusSheetTrip(null)}
                  style={styles.modalCloseBtn}
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              {[
                {
                  status: 'assigned',
                  label: 'Assigned (Awaiting Movement)',
                  icon: '⏳',
                },
                {
                  status: 'started',
                  label: 'Started (Moving to Pickup)',
                  icon: '🚀',
                },
                { status: 'loading', label: 'Loading Cargo', icon: '📦' },
                {
                  status: 'in_transit',
                  label: 'In Transit (Moving on Road 🚚)',
                  icon: '🚚',
                },
                {
                  status: 'at_delivery',
                  label: 'At Delivery Location',
                  icon: '📍',
                },
                {
                  status: 'delivered',
                  label: 'Delivered (Offloaded 🏁)',
                  icon: '🏁',
                },
                { status: 'completed', label: 'Completed', icon: '✓' },
              ].map(item => {
                const isSelected =
                  (statusSheetTrip?.status || '').toLowerCase().trim() ===
                  item.status;
                return (
                  <TouchableOpacity
                    key={item.status}
                    style={[
                      styles.statusOptionRow,
                      isSelected && styles.statusOptionRowSelected,
                    ]}
                    onPress={() =>
                      handleAdvanceTripStatus(statusSheetTrip, item.status)
                    }
                    activeOpacity={0.7}
                  >
                    <Text style={styles.statusOptionIcon}>{item.icon}</Text>
                    <Text
                      style={[
                        styles.statusOptionText,
                        isSelected && styles.statusOptionTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {isSelected ? (
                      <CheckCircleIcon
                        width={ms(18)}
                        height={mvs(18)}
                        color="#059669"
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Document Preview Modal */}
        <DocumentPreviewModal
          visible={Boolean(previewDocument)}
          document={previewDocument}
          onClose={() => setPreviewDocument(null)}
        />

        {/* Dedicated Error Bottom Sheet for API and validation responses */}
        <ErrorBottomSheet
          visible={errorSheetConfig.visible}
          onClose={() =>
            setErrorSheetConfig(prev => ({ ...prev, visible: false }))
          }
          title={errorSheetConfig.title}
          errorMessage={errorSheetConfig.errorMessage}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default TripAssignmentScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: mvs(10),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#64748B',
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backButton: {
    padding: ms(6),
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  headerSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  headerRightSpacer: {
    width: ms(28),
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: ms(16),
    paddingBottom: mvs(36),
  },

  /* SECTION A: Summary Card */
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    paddingHorizontal: ms(18),
    paddingVertical: mvs(18),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: mvs(16),
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(18),
  },
  summaryMetaLeft: {
    flex: 1,
    marginRight: ms(12),
    gap: mvs(2),
  },
  summaryCompanyName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  summaryLoadId: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
  },
  contactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: ms(20),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    gap: ms(6),
    maxWidth: '55%',
  },
  contactIcon: {
    fontSize: rf(11),
  },
  contactBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#065F46',
  },

  /* Route Timeline */
  routeContainer: {
    marginVertical: mvs(8),
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  pinOrigin: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinDestination: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinIcon: {
    fontSize: rf(13),
  },
  routeDetails: {
    flex: 1,
  },
  routeCity: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#1E293B',
  },
  routeDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(1),
  },
  routeConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: ms(13),
    marginVertical: mvs(6),
  },
  connectorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#FCA5A5',
  },
  distanceChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: ms(12),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    marginHorizontal: ms(8),
  },
  distanceChipText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#991B1B',
  },

  /* Summary Tags */
  summaryTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginTop: mvs(14),
    paddingTop: mvs(12),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#D1FAE5',
    borderRadius: ms(14),
    paddingHorizontal: ms(9),
    paddingVertical: mvs(4),
    gap: ms(5),
  },
  tagPillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#065F46',
  },

  /* SECTION B: Total Load & Movement Live Metrics */
  totalLoadSection: {
    marginBottom: mvs(14),
  },
  totalLoadHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(6),
  },
  totalLoadLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  totalLoadValue: {
    color: '#DC2626',
  },
  loadQuotaPill: {
    borderRadius: ms(12),
    paddingHorizontal: ms(9),
    paddingVertical: mvs(3),
    borderWidth: 1,
  },
  loadQuotaFullPill: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  loadQuotaPendingPill: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECDD3',
  },
  loadQuotaText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
  },
  loadQuotaFullText: {
    color: '#047857',
  },
  loadQuotaPendingText: {
    color: '#B91C1C',
  },
  multiProgressBar: {
    height: mvs(8),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
    flexDirection: 'row',
    overflow: 'hidden',
    marginVertical: mvs(8),
  },
  progressSegment: {
    height: '100%',
  },
  metricsSummaryGrid: {
    flexDirection: 'row',
    gap: ms(6),
    marginTop: mvs(4),
  },
  metricSummaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    padding: ms(8),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 1,
  },
  metricSummaryLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#64748B',
  },
  metricSummaryValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    marginTop: mvs(2),
  },
  metricSummarySub: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9),
    color: '#94A3B8',
    marginTop: mvs(1),
  },

  /* Multi-load assignment banner */
  formLoadCounterBanner: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    padding: ms(12),
    marginBottom: mvs(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formLoadCounterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  formLoadCounterTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  formLoadCountPill: {
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    paddingHorizontal: ms(7),
    paddingVertical: mvs(2),
  },
  formLoadCountPillText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#FFFFFF',
  },
  formLoadCounterSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(4),
  },

  /* SECTION C: Form Card */
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: mvs(20),
  },
  formGroup: {
    marginBottom: mvs(14),
  },
  fieldLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
    marginBottom: mvs(6),
  },
  requiredAsterisk: {
    color: '#DC2626',
    fontFamily: FontFamily.bold,
  },
  dropdownInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(12),
    backgroundColor: '#FFFFFF',
  },
  disabledInput: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  dropdownInputText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
  },
  placeholderText: {
    color: '#94A3B8',
  },
  dropdownArrow: {
    fontSize: rf(10),
    color: '#64748B',
    marginLeft: ms(8),
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  inlineLoadingText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  retryLinkText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#DC2626',
    marginTop: mvs(4),
  },

  /* Text Inputs */
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    backgroundColor: '#FFFFFF',
  },
  readOnlyInput: {
    backgroundColor: '#F8FAFC',
  },
  textInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    paddingVertical: mvs(11),
  },
  readOnlyTextInput: {
    color: '#64748B',
  },
  unitBadge: {
    backgroundColor: '#E2E8F0',
    borderRadius: ms(6),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
  },
  unitBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#475569',
  },
  warningText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#D97706',
    marginTop: mvs(4),
  },

  /* Amount Input */
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    backgroundColor: '#FFFFFF',
  },
  currencyPrefix: {
    marginRight: ms(8),
  },
  currencyPrefixText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#DC2626',
  },
  amountTextInput: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    paddingVertical: mvs(11),
  },

  /* Document Upload Section */
  uploadDashedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F87171',
    borderStyle: 'dashed',
    borderRadius: ms(10),
    paddingVertical: mvs(12),
    backgroundColor: '#FEF2F2',
    gap: ms(8),
  },
  uploadButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#DC2626',
  },
  selectedFilesList: {
    gap: mvs(8),
    marginTop: mvs(10),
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
  removeActionBtn: {
    padding: ms(4),
  },

  /* Action Buttons */
  assignButton: {
    backgroundColor: '#B91C1C',
    borderRadius: ms(10),
    paddingVertical: mvs(13),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(8),
    shadowColor: '#B91C1C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  assignButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  buttonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  allTripAssignButton: {
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: ms(10),
    paddingVertical: mvs(12),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(10),
    backgroundColor: '#FFFFFF',
  },
  allTripAssignText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#10B981',
  },

  /* SECTION D: Existing Assigned Trips */
  existingTripsSection: {
    marginTop: mvs(8),
  },
  existingTripsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    marginBottom: mvs(10),
  },
  existingTripsTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  tripsCountBadge: {
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(1),
  },
  tripsCountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#FFFFFF',
  },
  tripsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    paddingVertical: mvs(16),
  },
  tripsLoadingText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
  },
  emptyTripsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    padding: ms(16),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  emptyTripsText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#94A3B8',
  },
  tripsList: {
    gap: mvs(10),
  },
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    padding: ms(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tripCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  tripCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  tripCardNumber: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  movingPulseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#DBEAFE',
    borderRadius: ms(10),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(2),
  },
  movingPulseText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#1D4ED8',
  },
  tripStatusBadge: {
    backgroundColor: '#F1F5F9',
    borderRadius: ms(6),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
  },
  tripStatusDeliveredBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  tripStatusMovingBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  tripStatusPendingBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  tripStatusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  tripStatusDeliveredText: {
    color: '#047857',
  },
  tripStatusMovingText: {
    color: '#1D4ED8',
  },
  tripStatusPendingText: {
    color: '#B45309',
  },
  tripDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: mvs(8),
  },
  tripDetailItem: {
    width: '50%',
  },
  tripDetailLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  tripDetailValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#1E293B',
    marginTop: mvs(1),
  },

  /* Journey Actions on each Trip Card */
  fullyAssignedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: ms(12),
    padding: ms(14),
    marginBottom: mvs(16),
    gap: mvs(4),
  },
  fullyAssignedTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#065F46',
  },
  fullyAssignedSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#047857',
  },
  tripManageRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: ms(8),
    marginTop: mvs(10),
  },
  tripEditButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    minWidth: ms(90),
    alignItems: 'center',
  },
  tripEditButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
  },
  cancelEditButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: ms(10),
    paddingVertical: mvs(12),
    alignItems: 'center',
    marginTop: mvs(10),
    backgroundColor: '#FFFFFF',
  },
  cancelEditButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#475569',
  },
  tripDeleteButton: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    borderRadius: ms(8),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    minWidth: ms(110),
    alignItems: 'center',
  },
  tripDeleteButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#DC2626',
  },
  tripActionsRow: {
    flexDirection: 'row',
    gap: ms(8),
    marginTop: mvs(12),
    paddingTop: mvs(10),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
  },
  tripAdvanceButton: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: ms(8),
    paddingVertical: mvs(9),
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripAdvanceButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
  tripDeliveredBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  tripStatusSelectButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(9),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  tripStatusSelectText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#475569',
  },

  /* Success Modal for Multi-load Creation */
  successModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(20),
    padding: ms(20),
    alignItems: 'center',
    width: '100%',
    maxWidth: ms(340),
    alignSelf: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  successIconCircle: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  successModalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16.5),
    color: '#0F172A',
    textAlign: 'center',
  },
  successModalSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    marginTop: mvs(6),
    lineHeight: mvs(18),
  },
  successSummaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(12),
    width: '100%',
    marginVertical: mvs(16),
  },
  successSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  successSummaryLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  successSummaryValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  successSummaryDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: mvs(8),
  },
  successModalButtonsCol: {
    width: '100%',
    gap: mvs(10),
  },
  assignAnotherButton: {
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    paddingVertical: mvs(12),
    alignItems: 'center',
  },
  assignAnotherButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  viewAssignedButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: ms(10),
    paddingVertical: mvs(11),
    alignItems: 'center',
  },
  viewAssignedButtonText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },

  /* Status Change Options Modal */
  statusOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    paddingVertical: mvs(12),
    paddingHorizontal: ms(12),
    borderRadius: ms(10),
    marginBottom: mvs(6),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  statusOptionRowSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  statusOptionIcon: {
    fontSize: rf(16),
  },
  statusOptionText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },
  statusOptionTextSelected: {
    fontFamily: FontFamily.bold,
    color: '#047857',
  },
  modalCloseBtn: {
    padding: ms(4),
  },

  /* Dropdown Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: ms(20),
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    maxHeight: '75%',
    padding: ms(16),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  modalCloseText: {
    fontSize: rf(16),
    color: '#64748B',
    padding: ms(4),
  },
  modalSearchInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(8),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    marginBottom: mvs(10),
  },
  modalList: {
    maxHeight: mvs(320),
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalItemLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#1E293B',
  },
  modalItemSublabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  modalLoadingContainer: {
    paddingVertical: mvs(24),
    alignItems: 'center',
    gap: ms(8),
  },
  modalLoadingText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
  },
  modalEmptyContainer: {
    paddingVertical: mvs(24),
    alignItems: 'center',
  },
  modalEmptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#94A3B8',
  },
});
