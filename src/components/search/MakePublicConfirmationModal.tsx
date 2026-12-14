import React, { useState, useEffect } from 'react';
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
  GlobeIcon,
  RedCrossIcon,
  PinIcon,
  TruckIcon,
  CalendarIcon,
  BoxPackageIcon,
  ReceiptDollarIcon,
} from '../../helpers/svgs';

export interface MakePublicLoadDetails {
  sourceAddress: string;
  sourceCity: string;
  sourceState?: string;
  destinationAddress: string;
  destinationCity: string;
  destinationState?: string;
  materialType?: string;
  natureOfMaterial?: string;
  vehicleType?: string;
  maxPayload?: number | string;
  loadUnitLabel?: string;
  sourceDate?: string;
  estimatedDistanceKm?: number;
}

export interface MakePublicConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (additional: {
    shipperBudgetMax?: number;
    specialInstructions?: string;
  }) => void;
  isPending: boolean;
  errorMessage?: string | null;
  loadDetails: MakePublicLoadDetails;
}

export const MakePublicConfirmationModal: React.FC<MakePublicConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  isPending,
  errorMessage,
  loadDetails,
}) => {
  const [budgetInput, setBudgetInput] = useState<string>('');
  const [instructionsInput, setInstructionsInput] = useState<string>('');

  // Reset local optional inputs when modal opens
  useEffect(() => {
    if (visible) {
      setBudgetInput('');
      setInstructionsInput('');
    }
  }, [visible]);

  const handleConfirmPress = () => {
    if (isPending) return;

    let budgetNum: number | undefined;
    if (budgetInput.trim()) {
      const parsed = Number(budgetInput.trim().replace(/,/g, ''));
      if (!isNaN(parsed) && parsed > 0) {
        budgetNum = parsed;
      }
    }

    onConfirm({
      shipperBudgetMax: budgetNum,
      specialInstructions: instructionsInput.trim() || undefined,
    });
  };

  const formattedDate = loadDetails.sourceDate
    ? loadDetails.sourceDate.split('-').reverse().join('/')
    : 'Immediate';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isPending) onClose();
      }}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (!isPending) onClose();
        }}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoidContainer}
          >
            <TouchableWithoutFeedback>
              <View style={styles.dialogCard}>
                {/* Header with Icon and Close Button */}
                <View style={styles.headerRow}>
                  <View style={styles.titleWithIcon}>
                    <View style={styles.iconBadge}>
                      <GlobeIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
                    </View>
                    <View style={styles.headerTextContainer}>
                      <Text style={styles.headerTitle}>Make this load public?</Text>
                      <Text style={styles.headerSubtitle}>
                        No transporters were found for your current search. Make this load public so
                        it can be available through the app's existing public-load workflow.
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.closeButton, isPending && styles.disabledButton]}
                    onPress={() => {
                      if (!isPending) onClose();
                    }}
                    disabled={isPending}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Close confirmation modal"
                  >
                    <RedCrossIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {/* Error Banner if submission failed */}
                {Boolean(errorMessage) && (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerTitle}>Unable to Create Load</Text>
                    <Text style={styles.errorBannerMessage}>{errorMessage}</Text>
                    <Text style={styles.errorBannerHint}>
                      Please check the details and tap "Confirm & Make Public" to retry.
                    </Text>
                  </View>
                )}

                {/* Scrollable Summary and Inputs */}
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Route Summary */}
                  <View style={styles.routeCard}>
                    <View style={styles.routeTimeline}>
                      <View style={styles.originDot} />
                      <View style={styles.routeLine} />
                      <View style={styles.destDot} />
                    </View>

                    <View style={styles.routeDetails}>
                      {/* Origin */}
                      <View style={styles.routeStop}>
                        <Text style={styles.routeStopLabel}>PICKUP FROM</Text>
                        <Text style={styles.routeCity} numberOfLines={1}>
                          {`${loadDetails.sourceCity || 'Origin'}${loadDetails.sourceState ? `, ${loadDetails.sourceState}` : ''}`}
                        </Text>
                        <Text style={styles.routeAddress} numberOfLines={2}>
                          {loadDetails.sourceAddress || loadDetails.sourceCity}
                        </Text>
                      </View>

                      {/* Destination */}
                      <View style={[styles.routeStop, styles.destStop]}>
                        <Text style={styles.routeStopLabel}>DELIVER TO</Text>
                        <Text style={styles.routeCity} numberOfLines={1}>
                          {`${loadDetails.destinationCity || 'Destination'}${loadDetails.destinationState ? `, ${loadDetails.destinationState}` : ''}`}
                        </Text>
                        <Text style={styles.routeAddress} numberOfLines={2}>
                          {loadDetails.destinationAddress || loadDetails.destinationCity}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Attributes Grid */}
                  <View style={styles.attributesGrid}>
                    {Boolean(loadDetails.materialType) && (
                      <View style={styles.attributeItem}>
                        <BoxPackageIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                        <View style={styles.attributeTextCol}>
                          <Text style={styles.attributeLabel}>Material</Text>
                          <Text style={styles.attributeValue} numberOfLines={1}>
                            {`${loadDetails.materialType}${loadDetails.natureOfMaterial ? ` (${loadDetails.natureOfMaterial})` : ''}`}
                          </Text>
                        </View>
                      </View>
                    )}

                    {Boolean(loadDetails.vehicleType) && (
                      <View style={styles.attributeItem}>
                        <TruckIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                        <View style={styles.attributeTextCol}>
                          <Text style={styles.attributeLabel}>Vehicle Type</Text>
                          <Text style={styles.attributeValue} numberOfLines={1}>
                            {loadDetails.vehicleType}
                          </Text>
                        </View>
                      </View>
                    )}

                    {Boolean(loadDetails.maxPayload) && (
                      <View style={styles.attributeItem}>
                        <PinIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                        <View style={styles.attributeTextCol}>
                          <Text style={styles.attributeLabel}>Payload Capacity</Text>
                          <Text style={styles.attributeValue} numberOfLines={1}>
                            {`${loadDetails.maxPayload} ${loadDetails.loadUnitLabel || 'Ton'}`}
                          </Text>
                        </View>
                      </View>
                    )}

                    <View style={styles.attributeItem}>
                      <CalendarIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                      <View style={styles.attributeTextCol}>
                        <Text style={styles.attributeLabel}>Pickup Date</Text>
                        <Text style={styles.attributeValue} numberOfLines={1}>
                          {formattedDate}
                        </Text>
                      </View>
                    </View>

                    {Boolean(loadDetails.estimatedDistanceKm) && (
                      <View style={styles.attributeItem}>
                        <GlobeIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                        <View style={styles.attributeTextCol}>
                          <Text style={styles.attributeLabel}>Est. Distance</Text>
                          <Text style={styles.attributeValue} numberOfLines={1}>
                            {`${loadDetails.estimatedDistanceKm} km`}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Optional Customizer Fields */}
                  <View style={styles.inputsSection}>
                    {/* Max Budget */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>
                        Shipper's Max Budget (₹) <Text style={styles.optionalText}>(Optional)</Text>
                      </Text>
                      <View style={styles.textInputWrapper}>
                        <Text style={styles.currencyPrefix}>₹</Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="e.g. 50,000"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={budgetInput}
                          onChangeText={setBudgetInput}
                          editable={!isPending}
                        />
                      </View>
                    </View>

                    {/* Special Instructions */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>
                        Special Instructions <Text style={styles.optionalText}>(Optional)</Text>
                      </Text>
                      <View style={[styles.textInputWrapper, styles.multilineWrapper]}>
                        <TextInput
                          style={[styles.textInput, styles.multilineInput]}
                          placeholder="e.g. Handle with care, tarp required, delivery before 6 PM"
                          placeholderTextColor="#94A3B8"
                          multiline
                          numberOfLines={3}
                          value={instructionsInput}
                          onChangeText={setInstructionsInput}
                          editable={!isPending}
                        />
                      </View>
                    </View>
                  </View>
                </ScrollView>

                {/* Modal Footer Actions */}
                <View style={styles.actionsFooter}>
                  <TouchableOpacity
                    style={[styles.cancelBtn, isPending && styles.disabledButton]}
                    onPress={() => {
                      if (!isPending) onClose();
                    }}
                    disabled={isPending}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel making load public"
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.confirmBtn, isPending && styles.confirmBtnDisabled]}
                    onPress={handleConfirmPress}
                    disabled={isPending}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Confirm and make load public"
                  >
                    {isPending ? (
                      <View style={styles.loadingRow}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.confirmBtnTextLoading}>Publishing...</Text>
                      </View>
                    ) : (
                      <View style={styles.loadingRow}>
                        <GlobeIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
                        <Text style={styles.confirmBtnText}>Confirm & Make Public</Text>
                      </View>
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

export default MakePublicConfirmationModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(16),
  },
  keyboardAvoidContainer: {
    width: '100%',
    maxWidth: ms(500),
    maxHeight: '90%',
  },
  dialogCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(20),
    paddingTop: mvs(20),
    paddingBottom: mvs(16),
    paddingHorizontal: ms(18),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    maxHeight: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleWithIcon: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginRight: ms(10),
  },
  iconBadge: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(12),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
    marginTop: mvs(2),
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
    lineHeight: mvs(22),
    marginBottom: mvs(4),
  },
  headerSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    lineHeight: mvs(17),
  },
  closeButton: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  errorBanner: {
    marginTop: mvs(12),
    padding: ms(12),
    borderRadius: ms(10),
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorBannerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#991B1B',
    marginBottom: mvs(2),
  },
  errorBannerMessage: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#B91C1C',
    lineHeight: mvs(16),
  },
  errorBannerHint: {
    fontFamily: FontFamily.regularItalic || FontFamily.regular,
    fontSize: rf(11),
    color: '#7F1D1D',
    marginTop: mvs(4),
  },
  scrollArea: {
    marginTop: mvs(12),
    maxHeight: mvs(360),
  },
  scrollContent: {
    paddingBottom: mvs(8),
  },
  routeCard: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(12),
    padding: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: mvs(12),
  },
  routeTimeline: {
    width: ms(20),
    alignItems: 'center',
    paddingVertical: mvs(4),
  },
  originDot: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: '#16A34A',
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#CBD5E1',
    marginVertical: mvs(3),
  },
  destDot: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: '#DC2626',
  },
  routeDetails: {
    flex: 1,
    marginLeft: ms(8),
  },
  routeStop: {
    marginBottom: mvs(8),
  },
  destStop: {
    marginBottom: 0,
  },
  routeStopLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: mvs(1),
  },
  routeCity: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#1E293B',
  },
  routeAddress: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    lineHeight: mvs(15),
    marginTop: mvs(1),
  },
  attributesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginBottom: mvs(14),
  },
  attributeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(7),
    minWidth: '47%',
    flex: 1,
  },
  attributeTextCol: {
    marginLeft: ms(7),
    flex: 1,
  },
  attributeLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#64748B',
  },
  attributeValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
    marginTop: mvs(1),
  },
  inputsSection: {
    marginTop: mvs(4),
  },
  inputGroup: {
    marginBottom: mvs(12),
  },
  inputLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#334155',
    marginBottom: mvs(6),
  },
  optionalText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  textInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    height: mvs(44),
  },
  currencyPrefix: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#64748B',
    marginRight: ms(6),
  },
  textInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  multilineWrapper: {
    height: mvs(76),
    alignItems: 'flex-start',
    paddingVertical: mvs(8),
  },
  multilineInput: {
    height: '100%',
    textAlignVertical: 'top',
  },
  actionsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    marginTop: mvs(14),
    paddingTop: mvs(12),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    flex: 1,
    height: mvs(46),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#475569',
  },
  confirmBtn: {
    flex: 1.5,
    height: mvs(46),
    borderRadius: ms(12),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmBtnDisabled: {
    backgroundColor: '#F87171',
    shadowOpacity: 0,
    elevation: 0,
  },
  confirmBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
    marginLeft: ms(6),
  },
  confirmBtnTextLoading: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
    marginLeft: ms(8),
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
