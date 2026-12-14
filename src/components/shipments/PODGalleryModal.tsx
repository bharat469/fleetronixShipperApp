import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  TouchableWithoutFeedback,
  FlatList,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  PdfIcon,
  DocumentIcon,
} from '../../helpers';
import { PODAttachment } from '../../api/types/shipments';

export interface PODGalleryModalProps {
  visible: boolean;
  documents: PODAttachment[];
  onClose: () => void;
  onSelectDocument: (index: number) => void;
}

export const PODGalleryModal: React.FC<PODGalleryModalProps> = ({
  visible,
  documents,
  onClose,
  onSelectDocument,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.sheetContainer}>
              <View style={styles.handle} />

              <View style={styles.header}>
                <Text style={styles.title}>Proof of Delivery Attachments</Text>
                <Text style={styles.countText}>{documents.length} files attached</Text>
              </View>

              <FlatList
                data={documents}
                keyExtractor={(item, index) => item.id || `pod-gallery-${index}`}
                numColumns={2}
                columnWrapperStyle={styles.columnWrapper}
                contentContainerStyle={styles.listContent}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    style={styles.attachmentCard}
                    activeOpacity={0.8}
                    onPress={() => onSelectDocument(index)}
                  >
                    {item.isImage ? (
                      <Image source={{ uri: item.url }} style={styles.thumbImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.docPlaceholder}>
                        {item.isPdf ? (
                          <PdfIcon width={ms(32)} height={mvs(32)} color="#DC2626" />
                        ) : (
                          <DocumentIcon width={ms(32)} height={mvs(32)} color="#64748B" />
                        )}
                        <Text style={styles.docTypeBadge}>{item.isPdf ? 'PDF' : 'DOC'}</Text>
                      </View>
                    )}

                    <View style={styles.cardInfo}>
                      <Text style={styles.fileName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.tapText}>Tap to preview</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />

              <TouchableOpacity style={styles.closeBtn} activeOpacity={0.8} onPress={onClose}>
                <Text style={styles.closeBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default PODGalleryModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(16),
    paddingTop: mvs(12),
    paddingBottom: mvs(32),
    maxHeight: '80%',
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#CBD5E1',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(14),
  },
  header: {
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  countText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
  },
  columnWrapper: {
    gap: ms(12),
    marginBottom: mvs(12),
  },
  listContent: {
    paddingBottom: mvs(16),
  },
  attachmentCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: mvs(110),
    backgroundColor: '#E2E8F0',
  },
  docPlaceholder: {
    width: '100%',
    height: mvs(110),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  docTypeBadge: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#64748B',
    marginTop: mvs(4),
  },
  cardInfo: {
    padding: ms(8),
  },
  fileName: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  tapText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#DC2626',
    marginTop: mvs(2),
  },
  closeBtn: {
    backgroundColor: '#0F172A',
    borderRadius: ms(8),
    height: mvs(42),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(8),
  },
  closeBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
