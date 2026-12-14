import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  WarningTriangleIcon,
} from '../../helpers';

export interface TripNotStartedBottomSheetProps {
  visible: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  onViewTripDetails?: () => void;
}

export const TripNotStartedBottomSheet: React.FC<TripNotStartedBottomSheetProps> = ({
  visible,
  title = 'Trip Not Started',
  message,
  onClose,
  onViewTripDetails,
}) => {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.sheetContainer}>
              {/* Drag Handle */}
              <View style={styles.handle} />

              {/* Warning Icon Badge */}
              <View style={styles.iconBadge}>
                <WarningTriangleIcon width={ms(28)} height={mvs(28)} color="#DC2626" />
              </View>

              {/* Title */}
              <Text style={styles.title}>{title}</Text>

              {/* Explanatory Message */}
              <Text style={styles.message}>{message}</Text>

              {/* Action Buttons */}
              <View style={styles.buttonContainer}>
                {onViewTripDetails ? (
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      onClose();
                      onViewTripDetails();
                    }}
                  >
                    <Text style={styles.secondaryBtnText}>View Trip Details</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={styles.primaryBtn}
                  activeOpacity={0.8}
                  onPress={onClose}
                >
                  <Text style={styles.primaryBtnText}>Got It</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default TripNotStartedBottomSheet;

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
    paddingHorizontal: ms(20),
    paddingTop: mvs(12),
    paddingBottom: mvs(32),
    alignItems: 'center',
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(20),
  },
  iconBadge: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(16),
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: mvs(8),
  },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(20),
    paddingHorizontal: ms(8),
    marginBottom: mvs(24),
  },
  buttonContainer: {
    width: '100%',
    gap: mvs(10),
  },
  primaryBtn: {
    width: '100%',
    height: mvs(46),
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  secondaryBtn: {
    width: '100%',
    height: mvs(44),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#334155',
  },
});
