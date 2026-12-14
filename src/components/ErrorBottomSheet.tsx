import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { RedCrossIcon, FontFamily, ms, mvs, rf, formatErrorMessage } from '../helpers';

interface ErrorBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  errorMessage: any;
}

export const ErrorBottomSheet: React.FC<ErrorBottomSheetProps> = ({
  visible,
  onClose,
  title = 'Operation Failed',
  errorMessage,
}) => {
  const displayMessage = formatErrorMessage(errorMessage, 'An unexpected error occurred.');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.bottomSheetContainer}>
              {/* Top Drag Handle Indicator */}
              <View style={styles.dragHandle} />

              {/* Error Icon Header */}
              <View style={styles.iconCircle}>
                <RedCrossIcon width={ms(28)} height={mvs(28)} color="#CA1C24" />
              </View>

              {/* Error Title */}
              <Text style={styles.title}>{title}</Text>

              {/* Error Message */}
              <Text style={styles.subtitle}>{displayMessage}</Text>

              {/* Try Again Button */}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onClose}
                activeOpacity={0.85}
              >
                <Text style={styles.actionText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ErrorBottomSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 13, 17, 0.55)',
    justifyContent: 'flex-end',
  },
  bottomSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    paddingHorizontal: ms(24),
    paddingTop: mvs(12),
    paddingBottom: Platform.OS === 'ios' ? mvs(36) : mvs(24),
    alignItems: 'center',
  },
  dragHandle: {
    width: ms(40),
    height: mvs(4),
    borderRadius: ms(2),
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginBottom: mvs(16),
  },
  iconCircle: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#FFF2F3',
    borderWidth: 1,
    borderColor: 'rgba(254, 218, 220, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#2C3137',
    marginBottom: mvs(6),
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#5F6365',
    textAlign: 'center',
    lineHeight: mvs(19),
    paddingHorizontal: ms(8),
    marginBottom: mvs(24),
  },
  actionButton: {
    width: '100%',
    height: mvs(44),
    backgroundColor: '#CA1C24',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  actionText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
});
