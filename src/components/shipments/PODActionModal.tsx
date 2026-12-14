import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { FontFamily, ms, mvs, rf } from '../../helpers';

export interface PODActionModalProps {
  visible: boolean;
  actionType: 'approve' | 'reject' | null;
  loadId: string;
  initialRemark?: string;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: (action: 'approve' | 'reject', remark?: string) => void;
}

export const PODActionModal: React.FC<PODActionModalProps> = ({
  visible,
  actionType,
  loadId,
  initialRemark = '',
  isPending = false,
  onClose,
  onConfirm,
}) => {
  const [remark, setRemark] = useState(initialRemark);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setRemark(initialRemark);
      setErrorMessage(null);
    }
  }, [visible, initialRemark]);

  if (!visible || !actionType) return null;

  const isApprove = actionType === 'approve';

  const handleConfirm = () => {
    if (!isApprove && !remark.trim()) {
      setErrorMessage('Please enter a rejection remark.');
      return;
    }
    setErrorMessage(null);
    onConfirm(actionType, remark.trim() || undefined);
  };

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
        <View style={styles.backdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoid}
          >
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.card}>
                {/* 1. Header Icon */}
                <View
                  style={[
                    styles.iconCircle,
                    isApprove ? styles.approveCircle : styles.rejectCircle,
                  ]}
                >
                  {isApprove ? (
                    <Svg width={ms(28)} height={ms(28)} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M5 13L9.5 17.5L19 7"
                        stroke="#FFFFFF"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  ) : (
                    <Svg width={ms(28)} height={ms(28)} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M6 6L18 18M18 6L6 18"
                        stroke="#FFFFFF"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  )}
                </View>

                {/* 2. Modal Title */}
                <Text style={styles.title}>
                  {isApprove ? 'Approve POD' : 'Reject POD'}
                </Text>

                {/* 3. Confirmation Message */}
                <Text style={styles.message}>
                  {`Are you sure you want to ${
                    isApprove ? 'approve' : 'reject'
                  } the POD for `}
                  <Text style={styles.boldLoadId}>{loadId}</Text>?
                </Text>

                {/* 4. Rejection Remark Input */}
                {!isApprove && (
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>
                      Rejection Reason <Text style={styles.requiredStar}>*</Text>
                    </Text>
                    <TextInput
                      style={[styles.textInput, errorMessage ? styles.textInputError : null]}
                      placeholder="Enter reason for rejection..."
                      placeholderTextColor="#9CA3AF"
                      value={remark}
                      onChangeText={(val) => {
                        setRemark(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      multiline
                      numberOfLines={3}
                      editable={!isPending}
                    />
                    {errorMessage ? (
                      <Text style={styles.errorText}>{errorMessage}</Text>
                    ) : null}
                  </View>
                )}

                {/* 5. Action Buttons (Yes / No) */}
                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[
                      styles.confirmBtn,
                      isApprove ? styles.approveBtn : styles.rejectBtn,
                      isPending && styles.btnDisabled,
                    ]}
                    activeOpacity={0.8}
                    onPress={handleConfirm}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmBtnText}>Yes</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.cancelBtn, isPending && styles.btnDisabled]}
                    activeOpacity={0.7}
                    onPress={onClose}
                    disabled={isPending}
                  >
                    <Text style={styles.cancelBtnText}>No</Text>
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

export default PODActionModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(20),
  },
  keyboardAvoid: {
    width: '100%',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: ms(360),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    paddingHorizontal: ms(24),
    paddingTop: mvs(28),
    paddingBottom: mvs(24),
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  iconCircle: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(16),
  },
  approveCircle: {
    backgroundColor: '#16A34A', // Solid green matching reference screenshot
  },
  rejectCircle: {
    backgroundColor: '#DC2626',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#111827',
    textAlign: 'center',
    marginBottom: mvs(8),
  },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: rf(14),
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: mvs(21),
    paddingHorizontal: ms(8),
  },
  boldLoadId: {
    fontFamily: FontFamily.bold,
    color: '#111827',
  },
  inputContainer: {
    width: '100%',
    marginTop: mvs(16),
  },
  inputLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#374151',
    marginBottom: mvs(6),
  },
  requiredStar: {
    color: '#DC2626',
  },
  textInput: {
    width: '100%',
    minHeight: mvs(72),
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: ms(8),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(10),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#111827',
    textAlignVertical: 'top',
  },
  textInputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#DC2626',
    marginTop: mvs(4),
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: mvs(24),
    gap: ms(12),
  },
  confirmBtn: {
    flex: 1,
    height: mvs(44),
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtn: {
    backgroundColor: '#16A34A', // Green action button matching screenshot
  },
  rejectBtn: {
    backgroundColor: '#DC2626',
  },
  confirmBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  cancelBtn: {
    flex: 1,
    height: mvs(44),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#374151',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
