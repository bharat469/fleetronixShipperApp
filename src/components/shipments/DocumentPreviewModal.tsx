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
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontFamily, ms, mvs, rf, PdfIcon, DocumentIcon, RedCrossIcon } from '../../helpers';
import { PickedFileInfo } from '../../helpers/blobHelper';

export interface DocumentPreviewModalProps {
  visible: boolean;
  document: PickedFileInfo | { uri?: string; url?: string; name?: string; type?: string; size?: number } | null;
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  visible,
  document,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const fileUri = document?.uri || (document as any)?.url || '';
  const fileName = document?.name || 'Document';

  React.useEffect(() => {
    if (visible) {
      setImageError(false);
      setImageLoading(true);
    }
  }, [visible, fileUri]);

  if (!visible || !document) return null;

  const isPdf =
    fileName.toLowerCase().endsWith('.pdf') ||
    document.type?.includes('pdf') ||
    document.type === 'application/pdf';

  const isImage =
    !isPdf &&
    (document.type?.includes('image') ||
      Boolean(fileName.match(/\.(jpg|jpeg|png|webp|gif|bmp)$/i)) ||
      fileUri.startsWith('data:image') ||
      fileUri.startsWith('content://') ||
      fileUri.startsWith('file://') ||
      fileUri.startsWith('http'));

  const handleOpenExternally = async () => {
    try {
      if (fileUri) {
        const supported = await Linking.canOpenURL(fileUri);
        if (supported) {
          await Linking.openURL(fileUri);
          return;
        }
      }
      Alert.alert('Document Viewer', `Viewing document: "${fileName}".`);
    } catch {
      Alert.alert('Viewer Error', 'Unable to open file in external viewer.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, mvs(16)),
            paddingBottom: Math.max(insets.bottom, mvs(16)),
          },
        ]}
      >
        {/* Header Bar */}
        <View style={styles.topBar}>
          <View style={styles.titleWrapper}>
            <Text style={styles.docTitle} numberOfLines={1}>
              {fileName}
            </Text>
            <Text style={styles.docMeta}>
              {document.size ? `${(document.size / (1024 * 1024)).toFixed(2)} MB • ` : ''}
              {isPdf ? 'PDF Document' : 'Image Preview'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            activeOpacity={0.7}
            onPress={onClose}
            accessibilityLabel="Close document preview"
          >
            <RedCrossIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <View style={styles.body}>
          {isImage && fileUri ? (
            <ScrollView
              contentContainerStyle={styles.imageScrollContainer}
              maximumZoomScale={4}
              minimumZoomScale={1}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              centerContent
            >
              {imageLoading && (
                <View style={styles.loaderCenter}>
                  <ActivityIndicator size="large" color="#DC2626" />
                </View>
              )}

              {imageError ? (
                <View style={styles.docCard}>
                  <DocumentIcon width={ms(52)} height={mvs(52)} color="#64748B" />
                  <Text style={styles.cardFileName} numberOfLines={2}>
                    {fileName}
                  </Text>
                  <Text style={styles.cardSubText}>Image attached successfully</Text>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    activeOpacity={0.8}
                    onPress={handleOpenExternally}
                  >
                    <Text style={styles.actionBtnText}>Open in Device Viewer</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Image
                  source={{ uri: fileUri }}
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
            <View style={styles.docCard}>
              <View style={styles.docIconCircle}>
                <PdfIcon width={ms(52)} height={mvs(52)} color="#DC2626" />
              </View>
              <Text style={styles.cardFileName} numberOfLines={2}>
                {fileName}
              </Text>
              <Text style={styles.cardSubText}>
                {document.size
                  ? `${(document.size / (1024 * 1024)).toFixed(2)} MB • PDF Document`
                  : 'PDF Document Ready'}
              </Text>
              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.8}
                onPress={handleOpenExternally}
              >
                <Text style={styles.actionBtnText}>Open in Device Viewer</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Footer Actions */}
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.bottomDoneBtn} activeOpacity={0.8} onPress={onClose}>
            <Text style={styles.bottomDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default DocumentPreviewModal;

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
    paddingHorizontal: ms(18),
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  titleWrapper: {
    flex: 1,
    marginRight: ms(12),
  },
  docTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
  },
  docMeta: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
    marginTop: mvs(2),
  },
  closeBtn: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(16),
  },
  imageScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: SCREEN_WIDTH,
    minHeight: SCREEN_HEIGHT * 0.65,
  },
  previewImage: {
    width: SCREEN_WIDTH - ms(32),
    height: SCREEN_HEIGHT * 0.65,
  },
  loaderCenter: {
    position: 'absolute',
    alignSelf: 'center',
  },
  docCard: {
    backgroundColor: '#1E293B',
    borderRadius: ms(16),
    padding: ms(24),
    alignItems: 'center',
    width: '88%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  docIconCircle: {
    width: ms(84),
    height: ms(84),
    borderRadius: ms(42),
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(16),
  },
  cardFileName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  cardSubText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#94A3B8',
    marginBottom: mvs(20),
  },
  actionBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(10),
    borderRadius: ms(8),
  },
  actionBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  bottomBar: {
    paddingHorizontal: ms(20),
    paddingTop: mvs(12),
  },
  bottomDoneBtn: {
    height: mvs(44),
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomDoneBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
});
