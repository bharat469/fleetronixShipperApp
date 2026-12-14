import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  PdfIcon,
  DocumentIcon,
} from '../../helpers';
import { PODAttachment } from '../../api/types/shipments';

export interface PODViewerModalProps {
  visible: boolean;
  documents: PODAttachment[];
  initialIndex?: number;
  onClose: () => void;
}

export const PODViewerModal: React.FC<PODViewerModalProps> = ({
  visible,
  documents,
  initialIndex = 0,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Sync index when initialIndex changes or modal opens
  React.useEffect(() => {
    if (visible) {
      setCurrentIndex(Math.min(Math.max(0, initialIndex), Math.max(0, documents.length - 1)));
      setImageError(false);
    }
  }, [visible, initialIndex, documents.length]);

  if (!visible || documents.length === 0) return null;

  const currentDoc = documents[currentIndex] || documents[0];
  const isImage = currentDoc.isImage;
  const isPdf = currentDoc.isPdf;

  const handleOpenExternally = async () => {
    try {
      const supported = await Linking.canOpenURL(currentDoc.url);
      if (supported) {
        await Linking.openURL(currentDoc.url);
      } else {
        Alert.alert('Cannot Open Document', 'No installed app can open this document URL directly.');
      }
    } catch {
      Alert.alert('Open Error', 'Unable to open file. Please check your internet connection.');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setImageError(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < documents.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setImageError(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: insets.top || mvs(16), paddingBottom: insets.bottom || mvs(16) }]}>
        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <View style={styles.titleWrapper}>
            <Text style={styles.docTitle} numberOfLines={1}>
              {currentDoc.name || 'Proof of Delivery'}
            </Text>
            {documents.length > 1 ? (
              <Text style={styles.pageCounter}>
                {currentIndex + 1} of {documents.length}
              </Text>
            ) : null}
          </View>

          <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={onClose} accessibilityLabel="Close viewer">
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <View style={styles.body}>
          {isImage ? (
            /* Image Preview with Native Pinch-To-Zoom */
            <ScrollView
              contentContainerStyle={styles.imageScrollContainer}
              maximumZoomScale={3}
              minimumZoomScale={1}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
            >
              {imageLoading && (
                <View style={styles.loaderCenter}>
                  <ActivityIndicator size="large" color="#DC2626" />
                </View>
              )}
              {imageError ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorIcon}>⚠️</Text>
                  <Text style={styles.errorText}>Unable to load image.</Text>
                  <TouchableOpacity style={styles.retryBtn} activeOpacity={0.8} onPress={handleOpenExternally}>
                    <Text style={styles.retryBtnText}>Open in Browser</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Image
                  source={{ uri: currentDoc.url }}
                  style={styles.previewImage}
                  resizeMode="contain"
                  onLoadStart={() => setImageLoading(true)}
                  onLoadEnd={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    setImageError(true);
                  }}
                />
              )}
            </ScrollView>
          ) : (
            /* Document / PDF Preview Screen */
            <View style={styles.docPreviewCard}>
              <View style={styles.docIconCircle}>
                {isPdf ? (
                  <PdfIcon width={ms(48)} height={mvs(48)} color="#DC2626" />
                ) : (
                  <DocumentIcon width={ms(48)} height={mvs(48)} color="#64748B" />
                )}
              </View>

              <Text style={styles.docFileName} numberOfLines={2}>
                {currentDoc.name}
              </Text>
              <Text style={styles.docMetaTag}>
                {isPdf ? 'PDF Document' : 'Proof of Delivery File'}
              </Text>

              <TouchableOpacity style={styles.openExternalBtn} activeOpacity={0.8} onPress={handleOpenExternally}>
                <Text style={styles.openExternalBtnText}>Open in Device Viewer</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Bottom Navigation Toolbar if multiple documents */}
        {documents.length > 1 ? (
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={[styles.navBtn, currentIndex === 0 && styles.navBtnDisabled]}
              disabled={currentIndex === 0}
              activeOpacity={0.7}
              onPress={handlePrev}
            >
              <Text style={styles.navBtnText}>‹ Previous</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navBtn, currentIndex === documents.length - 1 && styles.navBtnDisabled]}
              disabled={currentIndex === documents.length - 1}
              activeOpacity={0.7}
              onPress={handleNext}
            >
              <Text style={styles.navBtnText}>Next ›</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

export default PODViewerModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  titleWrapper: {
    flex: 1,
    marginRight: ms(12),
  },
  docTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  pageCounter: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
    marginTop: mvs(2),
  },
  closeBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: rf(15),
    fontWeight: 'bold',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: ms(340),
    height: mvs(480),
  },
  loaderCenter: {
    position: 'absolute',
    alignSelf: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    padding: ms(20),
  },
  errorIcon: {
    fontSize: rf(32),
    marginBottom: mvs(8),
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#FFFFFF',
    marginBottom: mvs(14),
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
  docPreviewCard: {
    backgroundColor: '#1E293B',
    borderRadius: ms(16),
    padding: ms(24),
    alignItems: 'center',
    width: '85%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  docIconCircle: {
    width: ms(80),
    height: ms(80),
    borderRadius: ms(40),
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(16),
  },
  docFileName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  docMetaTag: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#94A3B8',
    marginBottom: mvs(20),
  },
  openExternalBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(10),
    borderRadius: ms(8),
  },
  openExternalBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(12),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  navBtn: {
    paddingHorizontal: ms(16),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  navBtnDisabled: {
    opacity: 0.3,
  },
  navBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
});
