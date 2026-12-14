import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';
import {
  PinIcon,
  TruckIcon,
  CalendarIcon,
  RedCrossIcon,
  GlobeIcon,
  ChevronDownIcon,
} from '../../helpers/svgs';
import { SelectionPickerItem } from '../common/SelectionPickerModal';
import { UserRole } from '../../types/role';

export interface PublicRequestModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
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
  }) => Promise<void> | void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  persona?: UserRole | 'shipper' | 'transporter';
  title?: string;
  message?: string;
  // Initial / current values from search form
  initialOrigin?: SelectionPickerItem | null;
  initialDestination?: SelectionPickerItem | null;
  initialVehicleType?: SelectionPickerItem | null;
  initialFromDate?: string;
  initialToDate?: string;
  initialLoadId?: string;
  // Pickers callbacks if user needs to select missing fields
  onOpenOriginPicker?: () => void;
  onOpenDestPicker?: () => void;
  onOpenVehiclePicker?: () => void;
  onOpenFromDatePicker?: () => void;
  onOpenToDatePicker?: () => void;
}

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

export const PublicRequestModal: React.FC<PublicRequestModalProps> = ({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  errorMessage = null,
  persona,
  title,
  message,
  initialOrigin = null,
  initialDestination = null,
  initialVehicleType = null,
  initialFromDate = '',
  initialToDate = '',
  initialLoadId,
  onOpenOriginPicker,
  onOpenDestPicker,
  onOpenVehiclePicker,
  onOpenFromDatePicker,
  onOpenToDatePicker,
}) => {
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset errors when modal is opened
  useEffect(() => {
    if (visible) {
      setValidationError(null);
    }
  }, [visible]);

  const originName = initialOrigin?.label || (initialOrigin as any)?.name || '';
  const destName = initialDestination?.label || (initialDestination as any)?.name || '';
  const vehicleName = initialVehicleType?.label || (initialVehicleType as any)?.name || '';

  const missingFields = useMemo(() => {
    const missing: string[] = [];
    if (!originName) missing.push('Origin City');
    if (!destName) missing.push('Destination City');
    if (!initialFromDate) missing.push('From Date');
    if (!initialToDate) missing.push('To Date');
    return missing;
  }, [originName, destName, initialFromDate, initialToDate]);

  const handleSubmit = () => {
    // Prevent duplicate calls
    if (isSubmitting) return;

    // Validate required fields
    if (!originName || !destName || !initialFromDate || !initialToDate) {
      setValidationError(
        `Please provide missing required details: ${missingFields.join(', ')}.`
      );
      return;
    }

    // Validate date format & range
    if (initialFromDate > initialToDate) {
      setValidationError('From Date cannot be later than To Date.');
      return;
    }

    setValidationError(null);

    const payload: {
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
    } = {
      origin: originName.trim(),
      destination: destName.trim(),
      from_date: initialFromDate.trim(),
      to_date: initialToDate.trim(),
    };

    if (initialOrigin?.id && initialOrigin.id.trim()) {
      payload.origin_id = initialOrigin.id.trim();
    }
    if (initialDestination?.id && initialDestination.id.trim()) {
      payload.destination_id = initialDestination.id.trim();
    }
    if (vehicleName && vehicleName.trim()) {
      payload.vehicle_type = vehicleName.trim();
    }
    if (initialVehicleType?.id && initialVehicleType.id.trim()) {
      payload.vehicle_type_id = initialVehicleType.id.trim();
    }
    if (initialLoadId && initialLoadId.trim()) {
      payload.load_id = initialLoadId.trim();
    }
    if (notes && notes.trim()) {
      payload.notes = notes.trim();
    }

    onSubmit(payload);
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isSubmitting ? undefined : onClose}
    >
      <TouchableWithoutFeedback onPress={isSubmitting ? undefined : onClose}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardContainer}
          >
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalCard}>
                {/* Header Badge & Title */}
                <View style={styles.header}>
                  <View style={styles.iconCircle}>
                    <GlobeIcon width={ms(26)} height={mvs(26)} color="#DC2626" />
                  </View>
                  <Text style={styles.title}>
                    {title || (persona === 'shipper' ? 'No Transporters Found' : 'No Drivers Found')}
                  </Text>
                  <Text style={styles.message}>
                    {message ||
                      (persona === 'shipper'
                        ? "We couldn't find any transporters matching your search. Would you like to make this load request public so transporters can quote?"
                        : "We couldn't find any drivers matching your search. Would you like to make this request public so eligible drivers can discover it?")}
                  </Text>
                </View>

                {/* Validation or API Error Banner */}
                {validationError || errorMessage ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>
                      {validationError || errorMessage}
                    </Text>
                  </View>
                ) : null}

                {/* Search Criteria Review & Missing Fields Input */}
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.summaryBox}>
                    <Text style={styles.summaryHeader}>Request Criteria</Text>

                    {/* Origin & Destination Row */}
                    <View style={styles.criteriaRow}>
                      <TouchableOpacity
                        style={[
                          styles.criteriaItem,
                          !originName && styles.criteriaItemMissing,
                        ]}
                        activeOpacity={0.7}
                        onPress={onOpenOriginPicker}
                        disabled={isSubmitting}
                      >
                        <View style={styles.criteriaIconWrapper}>
                          <PinIcon width={ms(14)} height={mvs(14)} color="#DC2626" />
                        </View>
                        <View style={styles.criteriaTextCol}>
                          <Text style={styles.criteriaLabel}>Origin</Text>
                          <Text
                            style={[
                              styles.criteriaValue,
                              !originName && styles.criteriaPlaceholder,
                            ]}
                            numberOfLines={1}
                          >
                            {originName || 'Select Origin *'}
                          </Text>
                        </View>
                        <ChevronDownIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.criteriaItem,
                          !destName && styles.criteriaItemMissing,
                        ]}
                        activeOpacity={0.7}
                        onPress={onOpenDestPicker}
                        disabled={isSubmitting}
                      >
                        <View style={styles.criteriaIconWrapper}>
                          <PinIcon width={ms(14)} height={mvs(14)} color="#0284C7" />
                        </View>
                        <View style={styles.criteriaTextCol}>
                          <Text style={styles.criteriaLabel}>Destination</Text>
                          <Text
                            style={[
                              styles.criteriaValue,
                              !destName && styles.criteriaPlaceholder,
                            ]}
                            numberOfLines={1}
                          >
                            {destName || 'Select Destination *'}
                          </Text>
                        </View>
                        <ChevronDownIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>

                    {/* Dates Row */}
                    <View style={styles.criteriaRow}>
                      <TouchableOpacity
                        style={[
                          styles.criteriaItem,
                          !initialFromDate && styles.criteriaItemMissing,
                        ]}
                        activeOpacity={0.7}
                        onPress={onOpenFromDatePicker}
                        disabled={isSubmitting}
                      >
                        <View style={styles.criteriaIconWrapper}>
                          <CalendarIcon width={ms(14)} height={mvs(14)} color="#475569" />
                        </View>
                        <View style={styles.criteriaTextCol}>
                          <Text style={styles.criteriaLabel}>From Date</Text>
                          <Text
                            style={[
                              styles.criteriaValue,
                              !initialFromDate && styles.criteriaPlaceholder,
                            ]}
                            numberOfLines={1}
                          >
                            {initialFromDate
                              ? formatDisplayDate(initialFromDate)
                              : 'Select date *'}
                          </Text>
                        </View>
                        <ChevronDownIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.criteriaItem,
                          !initialToDate && styles.criteriaItemMissing,
                        ]}
                        activeOpacity={0.7}
                        onPress={onOpenToDatePicker}
                        disabled={isSubmitting}
                      >
                        <View style={styles.criteriaIconWrapper}>
                          <CalendarIcon width={ms(14)} height={mvs(14)} color="#475569" />
                        </View>
                        <View style={styles.criteriaTextCol}>
                          <Text style={styles.criteriaLabel}>To Date</Text>
                          <Text
                            style={[
                              styles.criteriaValue,
                              !initialToDate && styles.criteriaPlaceholder,
                            ]}
                            numberOfLines={1}
                          >
                            {initialToDate
                              ? formatDisplayDate(initialToDate)
                              : 'Select date *'}
                          </Text>
                        </View>
                        <ChevronDownIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>

                    {/* Vehicle Type (Optional) */}
                    <TouchableOpacity
                      style={styles.criteriaFullRow}
                      activeOpacity={0.7}
                      onPress={onOpenVehiclePicker}
                      disabled={isSubmitting}
                    >
                      <View style={styles.criteriaIconWrapper}>
                        <TruckIcon width={ms(14)} height={mvs(14)} color="#475569" />
                      </View>
                      <View style={styles.criteriaTextCol}>
                        <Text style={styles.criteriaLabel}>Vehicle Type (Optional)</Text>
                        <Text
                          style={[
                            styles.criteriaValue,
                            !vehicleName && styles.criteriaPlaceholder,
                          ]}
                          numberOfLines={1}
                        >
                          {vehicleName || 'Any vehicle type'}
                        </Text>
                      </View>
                      <ChevronDownIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                    </TouchableOpacity>

                    {/* Additional Notes (Optional) */}
                    <View style={styles.notesContainer}>
                      <Text style={styles.notesLabel}>Notes / Instructions (Optional)</Text>
                      <TextInput
                        style={styles.notesInput}
                        placeholder="e.g. Handle with care – fragile goods"
                        placeholderTextColor="#94A3B8"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={2}
                        maxLength={200}
                        editable={!isSubmitting}
                      />
                    </View>
                  </View>
                </ScrollView>

                {/* Actions Footer */}
                <View style={styles.footerRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    activeOpacity={0.7}
                    onPress={onClose}
                    disabled={isSubmitting}
                    accessibilityLabel="Cancel request"
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.submitBtn,
                      isSubmitting && styles.submitBtnDisabled,
                    ]}
                    activeOpacity={0.8}
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    accessibilityLabel="Make It Public"
                  >
                    {isSubmitting ? (
                      <View style={styles.loadingRow}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.submitBtnText}>Publishing...</Text>
                      </View>
                    ) : (
                      <Text style={styles.submitBtnText}>Make It Public</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default PublicRequestModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(16),
  },
  keyboardContainer: {
    width: '100%',
    maxWidth: ms(420),
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(20),
    paddingTop: mvs(20),
    paddingBottom: mvs(16),
    paddingHorizontal: ms(18),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
    maxHeight: '90%',
  },
  header: {
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  iconCircle: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#0F172A',
    marginBottom: mvs(6),
    textAlign: 'center',
  },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(19),
    paddingHorizontal: ms(6),
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: ms(8),
    paddingVertical: mvs(8),
    paddingHorizontal: ms(12),
    marginBottom: mvs(10),
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#DC2626',
    textAlign: 'center',
  },
  scrollArea: {
    maxHeight: mvs(270),
  },
  scrollContent: {
    paddingVertical: mvs(4),
  },
  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(12),
    padding: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: mvs(10),
  },
  summaryHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  criteriaRow: {
    flexDirection: 'row',
    gap: ms(8),
  },
  criteriaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  criteriaItemMissing: {
    borderColor: '#F87171',
    backgroundColor: '#FFF7F7',
  },
  criteriaFullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  criteriaIconWrapper: {
    marginRight: ms(8),
  },
  criteriaTextCol: {
    flex: 1,
  },
  criteriaLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  criteriaValue: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#0F172A',
    marginTop: mvs(1),
  },
  criteriaPlaceholder: {
    color: '#DC2626',
    fontFamily: FontFamily.medium,
  },
  notesContainer: {
    marginTop: mvs(2),
  },
  notesLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#475569',
    marginBottom: mvs(4),
  },
  notesInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#0F172A',
    textAlignVertical: 'top',
    minHeight: mvs(48),
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    marginTop: mvs(16),
  },
  cancelBtn: {
    flex: 1,
    height: mvs(44),
    borderRadius: ms(10),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#475569',
  },
  submitBtn: {
    flex: 1.4,
    height: mvs(44),
    borderRadius: ms(10),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
});
