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
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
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
import ImagePickerBottomSheet from '../ImagePickerBottomSheet';
import DocumentPreviewModal from './DocumentPreviewModal';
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
import { ActiveShipmentCardViewModel } from '../../api/types/shipments';

export interface BreakdownBottomSheetProps {
  visible: boolean;
  shipment: ActiveShipmentCardViewModel | any | null;
  breakdownReason?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

type HandoverType = 'both' | 'driver' | 'fleet';

export const BreakdownBottomSheet: React.FC<BreakdownBottomSheetProps> = ({
  visible,
  shipment,
  breakdownReason = 'Accident',
  onClose,
  onSuccess,
}) => {
  const loadId = shipment?.id || shipment?.load_id || shipment?._id || '';

  // Data Queries
  const { data: loadTripsData } = useLoadTrips(loadId);
  const { data: availableVehicles = [], isLoading: isVehiclesLoading } = useAvailableFleet();
  const { data: availableDrivers = [], isLoading: isDriversLoading } = useAvailableDrivers();

  // Active Trip ID
  const activeTripId = useMemo(() => {
    if (shipment?.trip_id) return shipment.trip_id;
    if (shipment?.tripId) return shipment.tripId;
    if (loadTripsData && loadTripsData.length > 0) {
      return loadTripsData[0]._id || loadTripsData[0].trip_id || loadTripsData[0].id;
    }
    return '';
  }, [shipment, loadTripsData]);

  // Current details
  const currentDriver = useMemo(() => {
    if (shipment?.driver?.name) return shipment.driver.name;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.driver_name || trip.driver?.name || 'Vikram Singh';
    }
    return 'Vikram Singh';
  }, [shipment, loadTripsData]);

  const currentVehicleNo = useMemo(() => {
    if (shipment?.vehicle?.number) return shipment.vehicle.number;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.vehicle_no || trip.vehicle_number || 'UP16 CZ7898';
    }
    return 'UP16 CZ7898';
  }, [shipment, loadTripsData]);

  const currentVehicleTypeName = useMemo(() => {
    if (shipment?.vehicle?.fleetType) return shipment.vehicle.fleetType;
    if (shipment?.vehicle?.type) return shipment.vehicle.type;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return trip.vehicle_type_name || 'Open Truck';
    }
    return 'Open Truck';
  }, [shipment, loadTripsData]);

  const currentCapacity = useMemo(() => {
    if (shipment?.load?.totalLoad) return shipment.load.totalLoad;
    if (shipment?.vehicle?.capacity) return `${shipment.vehicle.capacity} tons`;
    return '50 tons';
  }, [shipment]);

  const currentActualMaterial = useMemo(() => {
    if (shipment?.load?.totalLoad) return shipment.load.totalLoad;
    if (shipment?.loadQuantity) return `${shipment.loadQuantity} tons`;
    return '48.7 tons';
  }, [shipment]);

  // Form states
  const [driverLocation, setDriverLocation] = useState<string>('Sector 62, Noida Logistics Hub, UP');
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [handoverType, setHandoverType] = useState<HandoverType>('both');

  const [selectedFleet, setSelectedFleet] = useState<AvailableFleetItem | null>(null);
  const [loadCapacity, setLoadCapacity] = useState<string>('');
  const [actualMaterialLoaded, setActualMaterialLoaded] = useState<string>('');
  const [selectedDriver, setSelectedDriver] = useState<AvailableDriverItem | null>(null);
  const [driverNameAndType, setDriverNameAndType] = useState<string>('');

  // Dropdown Pickers
  const [isVehiclePickerVisible, setIsVehiclePickerVisible] = useState(false);
  const [isDriverPickerVisible, setIsDriverPickerVisible] = useState(false);
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState('');
  const [driverSearchQuery, setDriverSearchQuery] = useState('');

  // Upload & Preview
  const [isPickerSheetVisible, setIsPickerSheetVisible] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<PickedFileInfo[]>([]);
  const [previewDocument, setPreviewDocument] = useState<PickedFileInfo | null>(null);

  // Mutation
  const handoverMutation = useTripHandoverMutation();

  useEffect(() => {
    if (visible && shipment) {
      if (shipment.currentLocationText) {
        setDriverLocation(shipment.currentLocationText);
      } else if (shipment.source) {
        setDriverLocation(`${shipment.source} Logistics Hub`);
      }
    }
  }, [visible, shipment]);

  if (!visible || !shipment) return null;

  // Filtered dropdown lists
  const filteredVehicles = availableVehicles.filter((v) => {
    if (!vehicleSearchQuery.trim()) return true;
    const q = vehicleSearchQuery.toLowerCase();
    const reg = (v.vehicle_registration_no || v.vehicle_reg_no || v.registration_number || v.vehicle_number || '').toLowerCase();
    const model = (v.model || v.make || '').toLowerCase();
    return reg.includes(q) || model.includes(q);
  });

  const filteredDrivers = availableDrivers.filter((d) => {
    if (!driverSearchQuery.trim()) return true;
    const q = driverSearchQuery.toLowerCase();
    const name = (d.full_name || `${d.first_name || ''} ${d.last_name || ''}`).toLowerCase();
    const phone = (d.phone_number || '').toLowerCase();
    return name.includes(q) || phone.includes(q);
  });

  const handleSelectVehicle = (vehicle: AvailableFleetItem) => {
    setSelectedFleet(vehicle);
    const capacityVal = vehicle.max_payload || vehicle.capacity || '';
    setLoadCapacity(capacityVal ? `${capacityVal} tons` : '');
    setIsVehiclePickerVisible(false);
  };

  const handleSelectDriver = (driver: AvailableDriverItem) => {
    setSelectedDriver(driver);
    const name = driver.full_name || `${driver.first_name || ''} ${driver.last_name || ''}`.trim() || 'Driver';
    const type = driver.driver_type || (driver.driver_source === 'self' ? 'Heavy Commercial' : 'Commercial');
    setDriverNameAndType(`${name} - ${type}`);
    setIsDriverPickerVisible(false);
  };

  const handleAddFile = (result: ImagePickerResult) => {
    if (!result.success || !result.uri) {
      if (result.error && !result.isCancelled) {
        Alert.alert('File Error', result.error);
      }
      return;
    }

    if (result.size && result.size > 10 * 1024 * 1024) {
      Alert.alert('File Too Large', 'Selected file exceeds 10MB limit.');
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

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    if (!activeTripId && !loadId) {
      Alert.alert('Missing Info', 'Load ID or Trip ID could not be identified for this shipment.');
      return false;
    }

    if (handoverType === 'fleet' || handoverType === 'both') {
      if (!selectedFleet) {
        Alert.alert('Vehicle Required', 'Please select a replacement vehicle for the handover.');
        return false;
      }
    }

    if (handoverType === 'driver' || handoverType === 'both') {
      if (!selectedDriver) {
        Alert.alert('Driver Required', 'Please select a replacement driver for the handover.');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const formData = new FormData();
      const isDriverChange = handoverType === 'driver';
      const isFleetChange = handoverType === 'fleet';
      const isBothChange = handoverType === 'both';
      const existingTrip = loadTripsData && loadTripsData.length > 0 ? loadTripsData[0] : null;
      const rawData = shipment?.raw || {};

      const isMongoId = (val?: string) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

      const tripId =
        (isMongoId(activeTripId) ? activeTripId : undefined) ||
        (isMongoId(rawData.trip_id) ? rawData.trip_id : undefined) ||
        (isMongoId(rawData._id) ? rawData._id : undefined) ||
        (existingTrip && isMongoId(existingTrip._id) ? existingTrip._id : undefined) ||
        (existingTrip && isMongoId(existingTrip.trip_id) ? existingTrip.trip_id : undefined) ||
        (isMongoId(loadId) ? loadId : activeTripId || loadId);

      const selectedDriverId = selectedDriver?._id || selectedDriver?.id;
      const driverId =
        isDriverChange || isBothChange
          ? selectedDriverId && isMongoId(selectedDriverId)
            ? selectedDriverId
            : selectedDriverId ? String(selectedDriverId) : undefined
          : (isMongoId(rawData.driver_id) ? rawData.driver_id : undefined) ||
            (isMongoId(rawData.driver?._id) ? rawData.driver._id : undefined) ||
            (existingTrip && isMongoId(existingTrip.driver_id) ? existingTrip.driver_id : undefined);

      const selectedFleetId = selectedFleet?._id || selectedFleet?.id;
      const vehicleId =
        isFleetChange || isBothChange
          ? selectedFleetId && isMongoId(selectedFleetId)
            ? selectedFleetId
            : selectedFleetId ? String(selectedFleetId) : undefined
          : (isMongoId(rawData.vehicle_id) ? rawData.vehicle_id : undefined) ||
            (isMongoId(rawData.vehicle?._id) ? rawData.vehicle._id : undefined) ||
            (existingTrip && isMongoId(existingTrip.vehicle_id) ? existingTrip.vehicle_id : undefined) ||
            (existingTrip && isMongoId(existingTrip.fleet_id) ? existingTrip.fleet_id : undefined);

      const selectedVehicleTypeId = selectedFleet?.vehicle_type_id || selectedFleet?.vehicle_type;
      const vehicleType =
        isFleetChange || isBothChange
          ? selectedVehicleTypeId && isMongoId(selectedVehicleTypeId)
            ? selectedVehicleTypeId
            : selectedVehicleTypeId ? String(selectedVehicleTypeId) : undefined
          : (isMongoId(rawData.vehicle_type_id) ? rawData.vehicle_type_id : undefined) ||
            (isMongoId(rawData.vehicle_type) ? rawData.vehicle_type : undefined) ||
            (existingTrip && isMongoId(existingTrip.vehicle_type_id) ? existingTrip.vehicle_type_id : undefined) ||
            (existingTrip && isMongoId(existingTrip.vehicle_type) ? existingTrip.vehicle_type : undefined);

      const loadCap =
        (loadCapacity.trim() && loadCapacity.trim().replace(/[^0-9.]/g, '')) ||
        String(rawData.load_capacity || existingTrip?.load_capacity || currentCapacity).replace(/[^0-9.]/g, '') ||
        '35000';

      const actualLoaded =
        (actualMaterialLoaded.trim() && actualMaterialLoaded.trim().replace(/[^0-9.]/g, '')) ||
        String(rawData.actual_material_loaded || existingTrip?.actual_material_loaded || currentActualMaterial).replace(/[^0-9.]/g, '') ||
        '2';

      formData.append('trip_id', String(tripId));
      formData.append('is_driver_change', String(isDriverChange));
      formData.append('is_fleet_change', String(isFleetChange));
      formData.append('is_both_change', String(isBothChange));
      formData.append('is_plan_handover', 'true');
      if (driverId) formData.append('driver_id', String(driverId));
      if (vehicleId) formData.append('vehicle_id', String(vehicleId));
      if (vehicleType) formData.append('vehicle_type', String(vehicleType));
      if (loadCap) formData.append('load_capacity', String(loadCap));
      if (actualLoaded) formData.append('actual_material_loaded', String(actualLoaded));
      if (driverLocation && driverLocation.trim().length > 0) {
        formData.append('mid_handover_location', driverLocation.trim());
      }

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
        'Breakdown & Handover Reported',
        'Breakdown incident and replacement details have been submitted successfully.',
        [
          {
            text: 'OK',
            onPress: () => {
              onClose();
              onSuccess?.();
            },
          },
        ]
      );
    } catch (err: any) {
      const errorMsg = formatErrorMessage(
        err,
        'Failed to submit breakdown report. Please check details and try again.'
      );
      Alert.alert('Submission Error', errorMsg);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetContainer}>
              {/* Drag Handle */}
              <View style={styles.handle} />

              {/* 1. Header with Accident Badge and Close Button */}
              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View style={styles.badgePill}>
                    <Text style={styles.badgeText}>{breakdownReason}</Text>
                  </View>
                  <Text style={styles.title}>Fleet or Driver</Text>
                </View>

                <TouchableOpacity
                  style={styles.closeBtn}
                  activeOpacity={0.7}
                  onPress={onClose}
                  accessibilityLabel="Close"
                >
                  <RedCrossIcon width={ms(14)} height={mvs(14)} color="#334155" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.scrollArea}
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
                      />
                    ) : (
                      <TouchableOpacity onPress={() => setIsEditingLocation(true)}>
                        <Text style={styles.locationValue} numberOfLines={2}>
                          {driverLocation}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* 3. CURRENT FLEET DETAILS Card */}
                <View style={styles.fleetSection}>
                  <Text style={styles.sectionHeading}>CURRENT FLEET DETAILS</Text>
                  <View style={styles.fleetCard}>
                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Vehicle No.</Text>
                      <Text style={styles.fleetRowVal}>{currentVehicleNo}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Vehicle Type</Text>
                      <Text style={styles.fleetRowVal}>{currentVehicleTypeName}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Load Capacity</Text>
                      <Text style={styles.fleetRowVal}>{currentCapacity}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Actual Material Loaded</Text>
                      <Text style={styles.fleetRowVal}>{currentActualMaterial}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Current Driver</Text>
                      <View style={styles.driverInfoRow}>
                        <UserIcon width={ms(13)} height={mvs(13)} color="#1E3A8A" />
                        <Text style={styles.driverNameVal}>{currentDriver}</Text>
                      </View>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Ship</Text>
                      <Text style={styles.fleetRowVal}>
                        {shipment?.shipper?.company || shipment?.shipper?.contactName || shipment?.company_name || 'Consignment'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* 4. Handover Type Radios */}
                <View style={styles.formGroup}>
                  <Text style={styles.groupTitle}>Handover</Text>
                  <View style={styles.radioRow}>
                    <TouchableOpacity
                      style={styles.radioItem}
                      activeOpacity={0.8}
                      onPress={() => setHandoverType('both')}
                    >
                      <View style={[styles.radioCircle, handoverType === 'both' && styles.radioCircleActive]}>
                        {handoverType === 'both' && <View style={styles.radioDot} />}
                      </View>
                      <Text style={[styles.radioText, handoverType === 'both' && styles.radioTextActive]}>
                        Change Both
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.radioItem}
                      activeOpacity={0.8}
                      onPress={() => setHandoverType('driver')}
                    >
                      <View style={[styles.radioCircle, handoverType === 'driver' && styles.radioCircleActive]}>
                        {handoverType === 'driver' && <View style={styles.radioDot} />}
                      </View>
                      <Text style={[styles.radioText, handoverType === 'driver' && styles.radioTextActive]}>
                        Change Driver
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.radioItem}
                      activeOpacity={0.8}
                      onPress={() => setHandoverType('fleet')}
                    >
                      <View style={[styles.radioCircle, handoverType === 'fleet' && styles.radioCircleActive]}>
                        {handoverType === 'fleet' && <View style={styles.radioDot} />}
                      </View>
                      <Text style={[styles.radioText, handoverType === 'fleet' && styles.radioTextActive]}>
                        Change Fleet
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 5. Assign New Vehicle */}
                {(handoverType === 'both' || handoverType === 'fleet') && (
                  <View style={styles.formGroup}>
                    <Text style={styles.groupTitle}>Assign New Vehicle</Text>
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

                    <View style={styles.twoCol}>
                      <View style={styles.half}>
                        <TextInput
                          style={[styles.input, styles.readOnlyInput]}
                          placeholder="Auto Fetch Load Cap"
                          placeholderTextColor="#94A3B8"
                          value={loadCapacity}
                          onChangeText={setLoadCapacity}
                        />
                      </View>
                      <View style={styles.half}>
                        <TextInput
                          style={styles.input}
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

                {/* 6. Assign New Driver */}
                {(handoverType === 'both' || handoverType === 'driver') && (
                  <View style={styles.formGroup}>
                    <Text style={styles.groupTitle}>Assign New Driver</Text>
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

                    <Text style={[styles.groupTitle, { marginTop: mvs(12) }]}>
                      New Driver Name & Driver Type
                    </Text>
                    <TextInput
                      style={[styles.input, styles.tintedInput]}
                      placeholder="e.g. Vikram Singh - Heavy Commercial"
                      placeholderTextColor="#94A3B8"
                      value={driverNameAndType}
                      onChangeText={setDriverNameAndType}
                    />
                  </View>
                )}

                {/* 7. Verification Documents */}
                <View style={styles.formGroup}>
                  <Text style={styles.groupTitle}>Verification Documents</Text>
                  <TouchableOpacity
                    style={styles.uploadDottedBox}
                    activeOpacity={0.8}
                    onPress={() => setIsPickerSheetVisible(true)}
                  >
                    <View style={styles.uploadIconCircle}>
                      <CloudUploadIcon width={ms(22)} height={mvs(22)} color="#CA1C24" />
                    </View>
                    <Text style={styles.uploadTitle}>Upload eway or other doc</Text>
                    <Text style={styles.uploadSub}>PDF, JPG, PNG up to 10MB</Text>
                  </TouchableOpacity>

                  {/* Document List with Preview and Delete */}
                  {selectedFiles.length > 0 && (
                    <View style={styles.filesList}>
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
                            style={styles.fileCard}
                            activeOpacity={0.85}
                            onPress={() => setPreviewDocument(file)}
                          >
                            <View style={styles.fileLeft}>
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
                                  <DocumentIcon width={ms(20)} height={mvs(20)} color="#CA1C24" />
                                </View>
                              )}

                              <View style={{ flex: 1 }}>
                                <Text style={styles.fileName} numberOfLines={1}>
                                  {file.name}
                                </Text>
                                <Text style={styles.fileMeta}>
                                  {file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • ` : ''}
                                  {isPdfFile ? 'PDF Document' : 'Image Asset (Tap to preview)'}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.fileActions}>
                              <TouchableOpacity
                                style={styles.viewBadgeBtn}
                                onPress={() => setPreviewDocument(file)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <EyeIcon width={ms(16)} height={mvs(16)} color="#2563EB" />
                                <Text style={styles.viewBadgeText}>Preview</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.iconBtn}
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
                    <View style={styles.submitRow}>
                      <CheckCircleIcon width={ms(18)} height={mvs(18)} color="#FFFFFF" />
                      <Text style={styles.submitBtnText}>Submit Handover</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>

      {/* Vehicle Picker Sub-Modal */}
      <Modal
        visible={isVehiclePickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsVehiclePickerVisible(false)}
      >
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalCard}>
            <View style={styles.subModalHeader}>
              <Text style={styles.subModalTitle}>Select Replacement Vehicle</Text>
              <TouchableOpacity onPress={() => setIsVehiclePickerVisible(false)}>
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#334155" />
              </TouchableOpacity>
            </View>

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
              <ActivityIndicator style={{ paddingVertical: mvs(24) }} size="small" color="#CA1C24" />
            ) : (
              <FlatList
                data={filteredVehicles}
                keyExtractor={(item, index) => item._id || item.id || String(index)}
                renderItem={({ item }) => {
                  const regNo = item.vehicle_registration_no || item.vehicle_reg_no || item.registration_number || item.vehicle_number || 'Vehicle';
                  const capacity = item.max_payload || item.capacity ? `${item.max_payload || item.capacity} tons` : '';
                  return (
                    <TouchableOpacity
                      style={styles.pickerRow}
                      activeOpacity={0.7}
                      onPress={() => handleSelectVehicle(item)}
                    >
                      <View>
                        <Text style={styles.pickerTitle}>{regNo}</Text>
                        <Text style={styles.pickerSub}>{item.model || ''} {capacity ? `• ${capacity}` : ''}</Text>
                      </View>
                      <Text style={styles.selectText}>Select</Text>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Driver Picker Sub-Modal */}
      <Modal
        visible={isDriverPickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDriverPickerVisible(false)}
      >
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalCard}>
            <View style={styles.subModalHeader}>
              <Text style={styles.subModalTitle}>Select Replacement Driver</Text>
              <TouchableOpacity onPress={() => setIsDriverPickerVisible(false)}>
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#334155" />
              </TouchableOpacity>
            </View>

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
              <ActivityIndicator style={{ paddingVertical: mvs(24) }} size="small" color="#CA1C24" />
            ) : (
              <FlatList
                data={filteredDrivers}
                keyExtractor={(item, index) => item._id || item.id || String(index)}
                renderItem={({ item }) => {
                  const name = item.full_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Driver';
                  return (
                    <TouchableOpacity
                      style={styles.pickerRow}
                      activeOpacity={0.7}
                      onPress={() => handleSelectDriver(item)}
                    >
                      <View>
                        <Text style={styles.pickerTitle}>{name}</Text>
                        <Text style={styles.pickerSub}>{item.driver_type || 'Commercial'} {item.phone_number ? `• ${item.phone_number}` : ''}</Text>
                      </View>
                      <Text style={styles.selectText}>Select</Text>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Document Picker Sheet */}
      <ImagePickerBottomSheet
        visible={isPickerSheetVisible}
        onClose={() => setIsPickerSheetVisible(false)}
        onSelectCamera={async () => {
          const res = await openCamera();
          handleAddFile(res);
        }}
        onSelectGallery={async () => {
          const res = await openGallery();
          handleAddFile(res);
        }}
        onSelectDocument={async () => {
          const res = await openDocumentPicker();
          handleAddFile(res);
        }}
      />

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        visible={Boolean(previewDocument)}
        document={previewDocument}
        onClose={() => setPreviewDocument(null)}
      />
    </Modal>
  );
};

export default BreakdownBottomSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    paddingTop: mvs(10),
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? mvs(28) : mvs(16),
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#CBD5E1',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(10),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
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
    backgroundColor: '#FEE2E2',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3.5),
    borderRadius: ms(14),
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#DC2626',
  },
  title: {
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
  scrollArea: {
    maxHeight: mvs(560),
  },
  scrollContent: {
    paddingHorizontal: ms(20),
    paddingTop: mvs(14),
    paddingBottom: mvs(24),
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: ms(14),
    marginBottom: mvs(16),
  },
  locationIconCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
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
  fleetSection: {
    marginBottom: mvs(16),
  },
  sectionHeading: {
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
    paddingVertical: mvs(10),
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
  fleetRowVal: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  driverNameVal: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#1E3A8A',
  },
  fleetDivider: {
    height: 1,
    backgroundColor: '#FEE2E2',
    marginVertical: mvs(1),
  },
  formGroup: {
    marginBottom: mvs(16),
  },
  groupTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    marginBottom: mvs(8),
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: mvs(2),
  },
  radioItem: {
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
  radioText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  radioTextActive: {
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
  twoCol: {
    flexDirection: 'row',
    gap: ms(12),
    marginTop: mvs(10),
  },
  half: {
    flex: 1,
  },
  input: {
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
    paddingVertical: mvs(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(2),
  },
  uploadIconCircle: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(6),
  },
  uploadTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    marginBottom: mvs(2),
  },
  uploadSub: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  filesList: {
    marginTop: mvs(10),
    gap: mvs(8),
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5F5',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    padding: ms(10),
  },
  fileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  fileName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
  },
  fileMeta: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  fileActions: {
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
  iconBtn: {
    padding: ms(4),
  },
  submitBtn: {
    height: mvs(48),
    backgroundColor: '#C81E26',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(8),
  },
  submitBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  submitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  submitBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
  },
  subModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  subModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    maxHeight: '75%',
    paddingHorizontal: ms(18),
    paddingTop: mvs(16),
    paddingBottom: mvs(32),
  },
  subModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  subModalTitle: {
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
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  pickerSub: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  selectText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#CA1C24',
  },
});
