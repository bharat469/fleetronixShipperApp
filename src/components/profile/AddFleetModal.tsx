import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  FontFamily,
  TruckIcon,
  RedCrossIcon,
  DownArrowIcon,
  GreenCheckIcon,
  ms,
  mvs,
  rf,
  Radius,
  formatErrorMessage,
} from '../../helpers';
import { useMasterVehicleTypesQuery } from '../../hooks/master/useMasterVehicleTypesQuery';
import { useMasterServiceRadiusQuery } from '../../hooks/master/useMasterServiceRadiusQuery';
import { useAddTransporterFleet } from '../../hooks/fleet/useAddTransporterFleet';
import { MasterVehicleType, MasterServiceRadius } from '../../types/master';

interface AddFleetModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AddFleetModal: React.FC<AddFleetModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  // Master Queries
  const {
    data: vehicleTypes = [],
    isLoading: isVehicleTypesLoading,
    error: vehicleTypesError,
  } = useMasterVehicleTypesQuery();

  const {
    data: serviceRadii = [],
    isLoading: isServiceRadiiLoading,
    error: serviceRadiiError,
  } = useMasterServiceRadiusQuery();

  const addFleetMutation = useAddTransporterFleet();

  // Form States
  const [selectedVehicleType, setSelectedVehicleType] = useState<MasterVehicleType | null>(null);
  const [fleetCount, setFleetCount] = useState<string>('');
  const [lengthFt, setLengthFt] = useState<string>('');
  const [breadthFt, setBreadthFt] = useState<string>('');
  const [heightFt, setHeightFt] = useState<string>('');
  const [selectedServiceRadius, setSelectedServiceRadius] = useState<MasterServiceRadius | null>(null);
  const [hasGps, setHasGps] = useState<boolean>(true);

  // Selector Sheet States
  const [isVehicleTypePickerOpen, setIsVehicleTypePickerOpen] = useState(false);
  const [isRadiusPickerOpen, setIsRadiusPickerOpen] = useState(false);
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState('');

  // Form Validation State
  const [formErrors, setFormErrors] = useState<{
    vehicleType?: string;
    fleetCount?: string;
    dimensions?: string;
    serviceRadius?: string;
  }>({});
  const [apiErrorMessage, setApiErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setSelectedVehicleType(null);
    setFleetCount('');
    setLengthFt('');
    setBreadthFt('');
    setHeightFt('');
    setSelectedServiceRadius(null);
    setHasGps(true);
    setFormErrors({});
    setApiErrorMessage(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const validate = (): boolean => {
    const errors: typeof formErrors = {};

    if (!selectedVehicleType) {
      errors.vehicleType = 'Please select a vehicle type';
    }

    const countNum = parseInt(fleetCount, 10);
    if (!fleetCount.trim() || isNaN(countNum) || countNum < 1) {
      errors.fleetCount = 'Enter a valid truck count (minimum 1)';
    }

    const l = parseFloat(lengthFt);
    const b = parseFloat(breadthFt);
    const h = parseFloat(heightFt);
    if (
      !lengthFt.trim() ||
      !breadthFt.trim() ||
      !heightFt.trim() ||
      isNaN(l) ||
      isNaN(b) ||
      isNaN(h) ||
      l <= 0 ||
      b <= 0 ||
      h <= 0
    ) {
      errors.dimensions = 'Enter valid dimensions (L, B, H in ft)';
    }

    if (!selectedServiceRadius) {
      errors.serviceRadius = 'Please select a service radius';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    setApiErrorMessage(null);

    if (!validate()) {
      return;
    }

    const payload = {
      fleets: [
        {
          vehicle_type_id: selectedVehicleType!.id,
          fleet_count: parseInt(fleetCount, 10),
          vehicle_breakdown_l: parseFloat(lengthFt),
          vehicle_breakdown_b: parseFloat(breadthFt),
          vehicle_breakdown_h: parseFloat(heightFt),
          service_radius_id: selectedServiceRadius!.id,
          has_fleetronix_gps: Boolean(hasGps),
        },
      ],
    };

    try {
      await addFleetMutation.mutateAsync(payload);
      Alert.alert('Success', 'Fleet added successfully!');
      resetForm();
      onSuccess?.();
      onClose();
    } catch (err: any) {
      const msg = formatErrorMessage(
        err,
        'Failed to add fleet. Please try again.'
      );
      setApiErrorMessage(msg);
    }
  };

  const filteredVehicleTypes = vehicleTypes.filter((vt) =>
    vt.name.toLowerCase().includes(vehicleSearchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalContainer}
        >
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.headerRow}>
              <View style={styles.headerTitleRow}>
                <View style={styles.iconCircle}>
                  <TruckIcon width={ms(18)} height={mvs(18)} color="#CA1C24" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Add Fleet / Vehicle</Text>
                  <Text style={styles.modalSubtitle}>Register your truck specifications</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={handleClose}
                activeOpacity={0.7}
              >
                <RedCrossIcon width={ms(16)} height={mvs(16)} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* API Error Banner */}
            {apiErrorMessage ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{apiErrorMessage}</Text>
              </View>
            ) : null}

            {/* Form Scroll Content */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
            >
              {/* 1. Vehicle Type Dropdown */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Vehicle Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.selectInputBox,
                    Boolean(formErrors.vehicleType) && styles.inputErrorBorder,
                  ]}
                  onPress={() => setIsVehicleTypePickerOpen(true)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.selectInputText,
                      !selectedVehicleType && styles.placeholderText,
                    ]}
                  >
                    {selectedVehicleType
                      ? selectedVehicleType.name
                      : isVehicleTypesLoading
                      ? 'Loading vehicle types...'
                      : 'Select vehicle type'}
                  </Text>
                  <DownArrowIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                </TouchableOpacity>
                {formErrors.vehicleType ? (
                  <Text style={styles.errorText}>{formErrors.vehicleType}</Text>
                ) : null}
              </View>

              {/* 2. Number of Trucks */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  No. of trucks <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.textInputBox,
                    Boolean(formErrors.fleetCount) && styles.inputErrorBorder,
                  ]}
                  value={fleetCount}
                  onChangeText={(val) => {
                    setFleetCount(val.replace(/[^0-9]/g, ''));
                    if (formErrors.fleetCount) {
                      setFormErrors((prev) => ({ ...prev, fleetCount: undefined }));
                    }
                  }}
                  placeholder="e.g. 10"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={5}
                />
                {formErrors.fleetCount ? (
                  <Text style={styles.errorText}>{formErrors.fleetCount}</Text>
                ) : null}
              </View>

              {/* 3. Dimensions (L, B, H in ft) */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Dimensions (ft) <Text style={styles.requiredStar}>*</Text>
                </Text>
                <View style={styles.dimensionsRow}>
                  {/* Length */}
                  <View style={styles.dimensionCol}>
                    <Text style={styles.dimensionMiniLabel}>L (Length)</Text>
                    <TextInput
                      style={[
                        styles.textInputBox,
                        Boolean(formErrors.dimensions) && styles.inputErrorBorder,
                      ]}
                      value={lengthFt}
                      onChangeText={(val) => {
                        setLengthFt(val.replace(/[^0-9.]/g, ''));
                        if (formErrors.dimensions) {
                          setFormErrors((prev) => ({ ...prev, dimensions: undefined }));
                        }
                      }}
                      placeholder="20"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      maxLength={5}
                    />
                  </View>

                  <Text style={styles.dimensionSeparator}>×</Text>

                  {/* Breadth */}
                  <View style={styles.dimensionCol}>
                    <Text style={styles.dimensionMiniLabel}>B (Breadth)</Text>
                    <TextInput
                      style={[
                        styles.textInputBox,
                        Boolean(formErrors.dimensions) && styles.inputErrorBorder,
                      ]}
                      value={breadthFt}
                      onChangeText={(val) => {
                        setBreadthFt(val.replace(/[^0-9.]/g, ''));
                        if (formErrors.dimensions) {
                          setFormErrors((prev) => ({ ...prev, dimensions: undefined }));
                        }
                      }}
                      placeholder="8"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      maxLength={5}
                    />
                  </View>

                  <Text style={styles.dimensionSeparator}>×</Text>

                  {/* Height */}
                  <View style={styles.dimensionCol}>
                    <Text style={styles.dimensionMiniLabel}>H (Height)</Text>
                    <TextInput
                      style={[
                        styles.textInputBox,
                        Boolean(formErrors.dimensions) && styles.inputErrorBorder,
                      ]}
                      value={heightFt}
                      onChangeText={(val) => {
                        setHeightFt(val.replace(/[^0-9.]/g, ''));
                        if (formErrors.dimensions) {
                          setFormErrors((prev) => ({ ...prev, dimensions: undefined }));
                        }
                      }}
                      placeholder="9"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      maxLength={5}
                    />
                  </View>
                </View>
                {formErrors.dimensions ? (
                  <Text style={styles.errorText}>{formErrors.dimensions}</Text>
                ) : null}
              </View>

              {/* 4. Service Radius Dropdown */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Service Radius <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.selectInputBox,
                    Boolean(formErrors.serviceRadius) && styles.inputErrorBorder,
                  ]}
                  onPress={() => setIsRadiusPickerOpen(true)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.selectInputText,
                      !selectedServiceRadius && styles.placeholderText,
                    ]}
                  >
                    {selectedServiceRadius
                      ? selectedServiceRadius.label
                      : isServiceRadiiLoading
                      ? 'Loading radius options...'
                      : 'Select service radius'}
                  </Text>
                  <DownArrowIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                </TouchableOpacity>
                {formErrors.serviceRadius ? (
                  <Text style={styles.errorText}>{formErrors.serviceRadius}</Text>
                ) : null}
              </View>

              {/* 5. Fleetronix GPS Installed? */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Fleetronix GPS Installed?</Text>
                <View style={styles.gpsSelectorRow}>
                  <TouchableOpacity
                    style={[
                      styles.gpsOptionPill,
                      hasGps && styles.gpsOptionPillActive,
                    ]}
                    onPress={() => setHasGps(true)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.radioDotOuter,
                        hasGps && styles.radioDotOuterActive,
                      ]}
                    >
                      {hasGps && <View style={styles.radioDotInner} />}
                    </View>
                    <Text
                      style={[
                        styles.gpsOptionText,
                        hasGps && styles.gpsOptionTextActive,
                      ]}
                    >
                      Yes, GPS Installed
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.gpsOptionPill,
                      !hasGps && styles.gpsOptionPillActive,
                    ]}
                    onPress={() => setHasGps(false)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.radioDotOuter,
                        !hasGps && styles.radioDotOuterActive,
                      ]}
                    >
                      {!hasGps && <View style={styles.radioDotInner} />}
                    </View>
                    <Text
                      style={[
                        styles.gpsOptionText,
                        !hasGps && styles.gpsOptionTextActive,
                      ]}
                    >
                      No GPS
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 6. Action Submit Button */}
              <View style={styles.btnWrapper}>
                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    addFleetMutation.isPending && styles.submitBtnDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={addFleetMutation.isPending}
                  activeOpacity={0.85}
                >
                  {addFleetMutation.isPending ? (
                    <View style={styles.btnLoadingRow}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.submitBtnText}>Adding to Fleet...</Text>
                    </View>
                  ) : (
                    <Text style={styles.submitBtnText}>+ Add to Fleet</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>

        {/* -------------------- Vehicle Type Picker Sheet -------------------- */}
        <Modal
          visible={isVehicleTypePickerOpen}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setIsVehicleTypePickerOpen(false)}
        >
          <View style={styles.pickerOverlay}>
            <TouchableWithoutFeedback
              onPress={() => setIsVehicleTypePickerOpen(false)}
            >
              <View style={styles.pickerBackdrop} />
            </TouchableWithoutFeedback>

            <View style={styles.pickerContent}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Select Vehicle Type</Text>
                <TouchableOpacity
                  onPress={() => setIsVehicleTypePickerOpen(false)}
                >
                  <RedCrossIcon width={ms(16)} height={mvs(16)} color="#64748B" />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.pickerSearchInput}
                placeholder="Search vehicle type..."
                placeholderTextColor="#94A3B8"
                value={vehicleSearchQuery}
                onChangeText={setVehicleSearchQuery}
              />

              <ScrollView
                style={styles.pickerList}
                showsVerticalScrollIndicator={false}
              >
                {filteredVehicleTypes.map((vt) => {
                  const isSelected = selectedVehicleType?.id === vt.id;
                  return (
                    <TouchableOpacity
                      key={vt.id}
                      style={[
                        styles.pickerItem,
                        isSelected && styles.pickerItemActive,
                      ]}
                      onPress={() => {
                        setSelectedVehicleType(vt);
                        if (formErrors.vehicleType) {
                          setFormErrors((prev) => ({
                            ...prev,
                            vehicleType: undefined,
                          }));
                        }
                        setIsVehicleTypePickerOpen(false);
                      }}
                    >
                      <View style={styles.pickerItemTextCol}>
                        <Text
                          style={[
                            styles.pickerItemName,
                            isSelected && styles.pickerItemNameActive,
                          ]}
                        >
                          {vt.name}
                        </Text>
                        {vt.description ? (
                          <Text style={styles.pickerItemDesc} numberOfLines={1}>
                            {vt.description}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <GreenCheckIcon width={ms(16)} height={mvs(16)} color="#CA1C24" />
                      )}
                    </TouchableOpacity>
                  );
                })}
                {filteredVehicleTypes.length === 0 && (
                  <View style={styles.pickerEmptyContainer}>
                    <Text style={styles.pickerEmptyText}>No vehicle types found.</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* -------------------- Service Radius Picker Sheet -------------------- */}
        <Modal
          visible={isRadiusPickerOpen}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setIsRadiusPickerOpen(false)}
        >
          <View style={styles.pickerOverlay}>
            <TouchableWithoutFeedback
              onPress={() => setIsRadiusPickerOpen(false)}
            >
              <View style={styles.pickerBackdrop} />
            </TouchableWithoutFeedback>

            <View style={styles.pickerContent}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Select Service Radius</Text>
                <TouchableOpacity onPress={() => setIsRadiusPickerOpen(false)}>
                  <RedCrossIcon width={ms(16)} height={mvs(16)} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.pickerList}
                showsVerticalScrollIndicator={false}
              >
                {serviceRadii.map((sr) => {
                  const isSelected = selectedServiceRadius?.id === sr.id;
                  return (
                    <TouchableOpacity
                      key={sr.id}
                      style={[
                        styles.pickerItem,
                        isSelected && styles.pickerItemActive,
                      ]}
                      onPress={() => {
                        setSelectedServiceRadius(sr);
                        if (formErrors.serviceRadius) {
                          setFormErrors((prev) => ({
                            ...prev,
                            serviceRadius: undefined,
                          }));
                        }
                        setIsRadiusPickerOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemName,
                          isSelected && styles.pickerItemNameActive,
                        ]}
                      >
                        {sr.label}
                      </Text>
                      {isSelected && (
                        <GreenCheckIcon width={ms(16)} height={mvs(16)} color="#CA1C24" />
                      )}
                    </TouchableOpacity>
                  );
                })}
                {serviceRadii.length === 0 && (
                  <View style={styles.pickerEmptyContainer}>
                    <Text style={styles.pickerEmptyText}>No radius options found.</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

export default AddFleetModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    overflow: 'hidden',
  },
  modalContent: {
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: Platform.OS === 'ios' ? mvs(32) : mvs(20),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  iconCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  modalSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: 1,
  },
  closeBtn: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: ms(8),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    marginTop: mvs(10),
  },
  errorBannerText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#DC2626',
  },
  formContent: {
    paddingTop: mvs(16),
    gap: mvs(14),
  },
  fieldGroup: {
    gap: mvs(6),
  },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#334155',
  },
  requiredStar: {
    color: '#DC2626',
  },
  textInputBox: {
    height: mvs(44),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    backgroundColor: '#F8FAFC',
    paddingHorizontal: ms(14),
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  selectInputBox: {
    height: mvs(44),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    backgroundColor: '#F8FAFC',
    paddingHorizontal: ms(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectInputText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
  },
  placeholderText: {
    color: '#94A3B8',
  },
  inputErrorBorder: {
    borderColor: '#DC2626',
    backgroundColor: '#FFF5F5',
  },
  errorText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#DC2626',
    marginTop: 2,
  },
  dimensionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  dimensionCol: {
    flex: 1,
    gap: mvs(4),
  },
  dimensionMiniLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  dimensionSeparator: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#94A3B8',
    marginTop: mvs(18),
  },
  gpsSelectorRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  gpsOptionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    paddingVertical: mvs(10),
    paddingHorizontal: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    backgroundColor: '#F8FAFC',
  },
  gpsOptionPillActive: {
    borderColor: '#CA1C24',
    backgroundColor: '#FDE8E9',
  },
  radioDotOuter: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioDotOuterActive: {
    borderColor: '#CA1C24',
  },
  radioDotInner: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: '#CA1C24',
  },
  gpsOptionText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
  },
  gpsOptionTextActive: {
    color: '#CA1C24',
    fontFamily: FontFamily.bold,
  },
  btnWrapper: {
    marginTop: mvs(10),
    paddingBottom: mvs(10),
  },
  submitBtn: {
    height: mvs(48),
    backgroundColor: '#CA1C24',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnDisabled: {
    opacity: 0.65,
  },
  submitBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
  },
  btnLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },

  // Picker Sheet Styles
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  pickerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerContent: {
    width: '100%',
    maxHeight: '75%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(18),
    padding: ms(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  pickerSearchInput: {
    height: mvs(40),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(8),
    backgroundColor: '#F8FAFC',
    paddingHorizontal: ms(12),
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
    marginVertical: mvs(10),
  },
  pickerList: {
    maxHeight: mvs(260),
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(11),
    paddingHorizontal: ms(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    borderRadius: ms(8),
  },
  pickerItemActive: {
    backgroundColor: '#FDE8E9',
  },
  pickerItemTextCol: {
    flex: 1,
    paddingRight: ms(8),
  },
  pickerItemName: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#1E293B',
  },
  pickerItemNameActive: {
    color: '#CA1C24',
    fontFamily: FontFamily.bold,
  },
  pickerItemDesc: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: 2,
  },
  pickerEmptyContainer: {
    paddingVertical: mvs(24),
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#94A3B8',
  },
});
