import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { FontFamily, ms, mvs, rf, EyeIcon } from '../../helpers';
import {
  CompletedShipmentViewModel,
  ActiveShipmentCardViewModel,
  ActiveShipmentViewModel,
  PODAttachment,
} from '../../api/types/shipments';

export interface EwayDocumentsModalProps {
  visible: boolean;
  shipment:
    | CompletedShipmentViewModel
    | ActiveShipmentCardViewModel
    | ActiveShipmentViewModel
    | any
    | null;
  onClose: () => void;
  onViewDocument: (doc: PODAttachment, index: number, allDocs: PODAttachment[]) => void;
}

export const EwayDocumentsModal: React.FC<EwayDocumentsModalProps> = ({
  visible,
  shipment,
  onClose,
  onViewDocument,
}) => {
  if (!visible || !shipment) return null;

  // Extract E-way bill / ebay files, falling back to any available documents if needed
  const ewayDocs: PODAttachment[] =
    shipment.ewayDocuments && shipment.ewayDocuments.length > 0
      ? shipment.ewayDocuments
      : shipment.documents && shipment.documents.length > 0
      ? shipment.documents
      : shipment.podDocuments && shipment.podDocuments.length > 0
      ? shipment.podDocuments
      : [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.card}>
              {/* 1. Header with Title and Close 'X' Button */}
              <View style={styles.header}>
                <Text style={styles.title}>Documents</Text>
                <TouchableOpacity
                  style={styles.closeBtn}
                  activeOpacity={0.7}
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close documents modal"
                >
                  <Svg width={ms(18)} height={ms(18)} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M6 6L18 18M18 6L6 18"
                      stroke="#4B5563"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </TouchableOpacity>
              </View>

              {/* 2. Table Column Headers */}
              <View style={styles.tableHeaderRow}>
                <Text style={styles.tableHeaderLeft}>File Name</Text>
                <Text style={styles.tableHeaderRight}>View E-way Bill</Text>
              </View>

              <View style={styles.headerDivider} />

              {/* 3. Document Rows or Empty State */}
              {ewayDocs.length > 0 ? (
                <ScrollView
                  style={styles.listScrollView}
                  contentContainerStyle={styles.listScrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  {ewayDocs.map((doc, index) => (
                    <View key={doc.id || `eway-doc-${index}`} style={styles.row}>
                      {/* File Name */}
                      <View style={styles.fileNameContainer}>
                        <Text style={styles.fileNameText} numberOfLines={1}>
                          {doc.name || `image_${index + 1}.png`}
                        </Text>
                      </View>

                      {/* View Action with Blue Eye Icon */}
                      <TouchableOpacity
                        style={styles.viewActionBtn}
                        activeOpacity={0.7}
                        onPress={() => onViewDocument(doc, index, ewayDocs)}
                        hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                        accessibilityLabel={`View ${doc.name}`}
                      >
                        <EyeIcon width={ms(20)} height={mvs(20)} color="#2563EB" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    No E-way bill documents uploaded for this shipment.
                  </Text>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default EwayDocumentsModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(20),
  },
  card: {
    width: '100%',
    maxWidth: ms(400),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    paddingTop: mvs(20),
    paddingBottom: mvs(20),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    marginBottom: mvs(16),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  closeBtn: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    paddingBottom: mvs(12),
  },
  tableHeaderLeft: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  tableHeaderRight: {
    width: ms(130),
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    textAlign: 'center',
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    width: '100%',
  },
  listScrollView: {
    maxHeight: mvs(260),
  },
  listScrollContent: {
    paddingHorizontal: ms(20),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  fileNameContainer: {
    flex: 1,
    marginRight: ms(12),
  },
  fileNameText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },
  viewActionBtn: {
    width: ms(130),
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(4),
  },
  emptyContainer: {
    paddingHorizontal: ms(20),
    paddingVertical: mvs(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
  },
});
