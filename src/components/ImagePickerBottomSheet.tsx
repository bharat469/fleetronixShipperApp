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
import { CameraIcon, GalleryIcon, DocumentIcon, FontFamily, ms, mvs, rf } from '../helpers';

interface ImagePickerBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectGallery: () => void;
  onSelectDocument?: () => void;
}

export const ImagePickerBottomSheet: React.FC<ImagePickerBottomSheetProps> = ({
  visible,
  onClose,
  onSelectCamera,
  onSelectGallery,
  onSelectDocument,
}) => {
  const handleCameraPress = () => {
    onClose();
    setTimeout(() => {
      onSelectCamera();
    }, 250);
  };

  const handleGalleryPress = () => {
    onClose();
    setTimeout(() => {
      onSelectGallery();
    }, 250);
  };

  const handleDocumentPress = () => {
    onClose();
    setTimeout(() => {
      onSelectDocument?.();
    }, 250);
  };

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

              {/* Header Title */}
              <Text style={styles.title}>Upload Document</Text>
              <Text style={styles.subtitle}>
                Select an option to capture or pick your compliance document
              </Text>

              {/* Option Buttons */}
              <View style={styles.optionsContainer}>
                {/* Camera Option */}
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={handleCameraPress}
                  activeOpacity={0.8}
                >
                  <View style={styles.iconCircle}>
                    <CameraIcon width={ms(22)} height={mvs(22)} color="#CA1C24" />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={styles.optionTitle}>Camera</Text>
                    <Text style={styles.optionSubText}>Take a clear picture of your document</Text>
                  </View>
                </TouchableOpacity>

                {/* Gallery Option */}
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={handleGalleryPress}
                  activeOpacity={0.8}
                >
                  <View style={styles.iconCircle}>
                    <GalleryIcon width={ms(22)} height={mvs(22)} color="#CA1C24" />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={styles.optionTitle}>Gallery</Text>
                    <Text style={styles.optionSubText}>Choose an existing image from photos</Text>
                  </View>
                </TouchableOpacity>

                {/* Document Option */}
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={handleDocumentPress}
                  activeOpacity={0.8}
                >
                  <View style={styles.iconCircle}>
                    <DocumentIcon width={ms(22)} height={mvs(22)} color="#CA1C24" />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={styles.optionTitle}>Document</Text>
                    <Text style={styles.optionSubText}>Pick a PDF or document file (PDF, PNG, JPG)</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Cancel Button */}
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ImagePickerBottomSheet;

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
  },
  dragHandle: {
    width: ms(40),
    height: mvs(4),
    borderRadius: ms(2),
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginBottom: mvs(16),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#2C3137',
    marginBottom: mvs(4),
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#7E8B99',
    marginBottom: mvs(20),
  },
  optionsContainer: {
    gap: mvs(12),
    marginBottom: mvs(18),
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ms(14),
    backgroundColor: '#FFF2F3',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: 'rgba(254, 218, 220, 0.8)',
  },
  iconCircle: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    backgroundColor: '#FDE4E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(14),
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#202020',
    marginBottom: mvs(2),
  },
  optionSubText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#7E8B99',
  },
  cancelButton: {
    height: mvs(44),
    backgroundColor: '#F5F5F5',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#5F6365',
  },
});

