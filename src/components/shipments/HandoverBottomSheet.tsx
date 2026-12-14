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
  Image,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  ChevronDownIcon,
  RedCrossIcon,
  PinIcon,
  DocumentIcon,
  PdfIcon,
  EyeIcon,
  SearchIcon,
  FolderUploadIcon,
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
  useTripHandoverMutation,
  useLoadTrips,
} from '../../hooks/loads/useTripAssignment';
import { AvailableDriverItem } from '../../api/driverApi';
import { ActiveShipmentCardViewModel } from '../../api/types/shipments';

export interface HandoverBottomSheetProps {
  visible: boolean;
  shipment: ActiveShipmentCardViewModel | any | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const HandoverBottomSheet: React.FC<HandoverBottomSheetProps> = ({
  visible,
  shipment,
  onClose,
  onSuccess,
}) => {
  const loadId = shipment?.id || shipment?.load_id || shipment?._id || '';

  // Data Queries
  const { data: loadTripsData } = useLoadTrips(loadId);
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
    if (shipment?.vehicle?.fleetType) return `${shipment.vehicle.fleetType}(Fleet no)`;
    if (shipment?.vehicle?.type) return `${shipment.vehicle.type}(Fleet no)`;
    if (loadTripsData && loadTripsData.length > 0) {
      const trip = loadTripsData[0];
      return `${trip.vehicle_type_name || 'Open Truck'}(Fleet no)`;
    }
    return 'Open Truck(Fleet no)';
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
  const [driverLocation, setDriverLocation] = useState<string>('Driver current location');
  const [selectedDriver, setSelectedDriver] = useState<AvailableDriverItem | null>(null);

  // Dropdown Pickers
  const [isDriverPickerVisible, setIsDriverPickerVisible] = useState(false);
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
        setDriverLocation(`${shipment.source} Hub`);
      }
    }
  }, [visible, shipment]);

  if (!visible || !shipment) return null;

  const filteredDrivers = availableDrivers.filter((d) => {
    if (!driverSearchQuery.trim()) return true;
    const q = driverSearchQuery.toLowerCase();
    const name = (d.full_name || `${d.first_name || ''} ${d.last_name || ''}`).toLowerCase();
    const phone = (d.phone_number || '').toLowerCase();
    return name.includes(q) || phone.includes(q);
  });

  const handleSelectDriver = (driver: AvailableDriverItem) => {
    setSelectedDriver(driver);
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

    if (!selectedDriver) {
      Alert.alert('Driver Required', 'Please select a replacement driver for handover.');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const formData = new FormData();

      // Extract dynamic vehicle & trip fields from active trip / shipment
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
        (selectedDriverId && isMongoId(selectedDriverId) ? selectedDriverId : undefined) ||
        (isMongoId(rawData.driver_id) ? rawData.driver_id : undefined) ||
        (isMongoId(rawData.driver?._id) ? rawData.driver._id : undefined) ||
        (existingTrip && isMongoId(existingTrip.driver_id) ? existingTrip.driver_id : undefined) ||
        (existingTrip && isMongoId(existingTrip.driver?._id) ? existingTrip.driver._id : undefined) ||
        (selectedDriverId ? String(selectedDriverId) : undefined);

      const vehicleId =
        (isMongoId(rawData.vehicle_id) ? rawData.vehicle_id : undefined) ||
        (isMongoId(rawData.vehicle?._id) ? rawData.vehicle._id : undefined) ||
        (existingTrip && isMongoId(existingTrip.vehicle_id) ? existingTrip.vehicle_id : undefined) ||
        (existingTrip && isMongoId(existingTrip.fleet_id) ? existingTrip.fleet_id : undefined) ||
        (isMongoId(rawData.vehicle_no) ? rawData.vehicle_no : undefined);

      const vehicleType =
        (isMongoId(rawData.vehicle_type_id) ? rawData.vehicle_type_id : undefined) ||
        (isMongoId(rawData.vehicle_type) ? rawData.vehicle_type : undefined) ||
        (existingTrip && isMongoId(existingTrip.vehicle_type_id) ? existingTrip.vehicle_type_id : undefined) ||
        (existingTrip && isMongoId(existingTrip.vehicle_type) ? existingTrip.vehicle_type : undefined) ||
        (rawData.vehicle_type_id ? String(rawData.vehicle_type_id) : undefined);

      const loadCap =
        String(rawData.load_capacity || existingTrip?.load_capacity || currentCapacity).replace(/[^0-9.]/g, '') ||
        '35000';

      const actualLoaded =
        String(rawData.actual_material_loaded || existingTrip?.actual_material_loaded || currentActualMaterial).replace(/[^0-9.]/g, '') ||
        '2';

      formData.append('trip_id', String(tripId));
      formData.append('is_driver_change', 'true');
      formData.append('is_fleet_change', 'false');
      formData.append('is_both_change', 'false');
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
        'Handover Submitted',
        'Driver handover request has been submitted successfully.',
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
        'Failed to submit handover request. Please check details and try again.'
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

              {/* 1. Header with Handover Badge and Close Button */}
              <View style={styles.headerRow}>
                <Text style={styles.title}>Handover</Text>
                <View style={styles.badgePill}>
                  <View style={styles.badgeDot} />
                  <Text style={styles.badgeText}>Handover</Text>
                </View>
              </View>

              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* 2. LOCATION Section */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>LOCATION</Text>
                  <View style={styles.locationInputBox}>
                    <PinIcon width={ms(16)} height={mvs(16)} color="#64748B" />
                    <TextInput
                      style={styles.locationTextInput}
                      value={driverLocation}
                      onChangeText={setDriverLocation}
                      placeholder="Driver current location"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>
                </View>

                {/* 3. CURRENT FLEET Card */}
                <View style={styles.formGroup}>
                  <View style={styles.fleetCard}>
                    <Text style={styles.fleetCardTitle}>CURRENT FLEET</Text>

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
                      <Text style={styles.fleetRowLabel}>Load capacity</Text>
                      <Text style={styles.fleetRowVal}>{currentCapacity}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Actual Material Loaded</Text>
                      <Text style={styles.fleetRowVal}>{currentActualMaterial}</Text>
                    </View>
                    <View style={styles.fleetDivider} />

                    <View style={styles.fleetRow}>
                      <Text style={styles.fleetRowLabel}>Driver</Text>
                      <Text style={styles.fleetRowVal}>{currentDriver}</Text>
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

                {/* 4. HANDOVER Section */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>HANDOVER</Text>

                  {/* Assign New Driver Dropdown */}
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
                        : 'Assign New Driver'}
                    </Text>
                    <ChevronDownIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                  </TouchableOpacity>

                  {/* Upload Dotted Box */}
                  <TouchableOpacity
                    style={styles.uploadDottedBox}
                    activeOpacity={0.8}
                    onPress={() => setIsPickerSheetVisible(true)}
                  >
                    <FolderUploadIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
                    <Text style={styles.uploadText}>Upload eway or other doc</Text>
                  </TouchableOpacity>

                  {/* Uploaded Documents List with Preview & Remove */}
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
                                  <DocumentIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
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

                {/* 5. Submit Button */}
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
                    <Text style={styles.submitBtnText}>Submit</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>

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

export default HandoverBottomSheet;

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
    paddingBottom: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#0F172A',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(14),
    gap: ms(5),
  },
  badgeDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#DC2626',
  },
  badgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#DC2626',
  },
  scrollArea: {
    maxHeight: mvs(560),
  },
  scrollContent: {
    paddingHorizontal: ms(20),
    paddingTop: mvs(14),
    paddingBottom: mvs(24),
  },
  formGroup: {
    marginBottom: mvs(16),
  },
  sectionLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: mvs(8),
  },
  locationInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: mvs(46),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    gap: ms(8),
  },
  locationTextInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  fleetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  fleetCardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: mvs(10),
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
  fleetDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: mvs(1),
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
    marginBottom: mvs(12),
  },
  dropdownBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    flex: 1,
  },
  dropdownPlaceholder: {
    color: '#0F172A',
  },
  uploadDottedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: mvs(50),
    borderRadius: ms(12),
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderStyle: 'dashed',
    backgroundColor: '#FFF5F5',
    gap: ms(8),
  },
  uploadText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#DC2626',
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
    backgroundColor: '#DC2626',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(8),
  },
  submitBtnDisabled: {
    backgroundColor: '#E2E8F0',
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
