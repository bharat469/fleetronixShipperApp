import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  CompassTrackingIcon,
  WarningTriangleIcon,
  PlanHandoverIcon,
  DocumentIcon,
  CheckCircleIcon,
} from '../../helpers';
import { ActiveShipmentCardViewModel } from '../../api/types/shipments';
import { isCoordinateOrGarbageLocation } from '../../services/activeShipmentsMapper';
import { BreakdownBottomSheet } from './BreakdownBottomSheet';
import { HandoverBottomSheet } from './HandoverBottomSheet';

export type ShipmentModalActionType =
  | 'tracking'
  | 'breakdown'
  | 'handover'
  | 'documents'
  | null;

export interface ShipmentActionModalProps {
  visible: boolean;
  actionType: ShipmentModalActionType;
  shipment: ActiveShipmentCardViewModel | null;
  onClose: () => void;
  onSubmitBreakdown?: (shipmentId: string, notes: string) => void;
  onSubmitHandover?: (shipmentId: string, details: { newVehicle?: string; reason: string }) => void;
}

export const ShipmentActionModal: React.FC<ShipmentActionModalProps> = ({
  visible,
  actionType,
  shipment,
  onClose,
  onSubmitBreakdown,
  onSubmitHandover,
}) => {
  if (!shipment || !actionType) return null;

  if (actionType === 'breakdown') {
    return (
      <BreakdownBottomSheet
        visible={visible}
        shipment={shipment}
        breakdownReason="Accident"
        onClose={onClose}
      />
    );
  }

  if (actionType === 'handover') {
    return (
      <HandoverBottomSheet
        visible={visible}
        shipment={shipment}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.sheetContainer}>
              {/* Drag Handle */}
              <View style={styles.handle} />

              {/* Action: LIVE TRACKING */}
              {actionType === 'tracking' && (
                <View>
                  <View style={styles.headerRow}>
                    <CompassTrackingIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
                    <Text style={styles.title}>Live Tracking</Text>
                  </View>
                  <Text style={styles.subtitle}>LR: {shipment.lrNumber}</Text>

                  <View style={styles.contentBox}>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Route:</Text>
                      <Text style={styles.infoVal}>
                        {shipment.source} → {shipment.destination}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Current Status:</Text>
                      <Text style={[styles.infoVal, { color: shipment.isSos ? '#DC2626' : '#10B981' }]}>
                        {shipment.status}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Current Location:</Text>
                      <Text style={styles.infoVal}>
                        {!isCoordinateOrGarbageLocation(shipment.currentLocationText)
                          ? shipment.currentLocationText
                          : shipment.checkpoint?.title ||
                            (shipment.source && shipment.destination && shipment.source !== 'Route Pending' && shipment.destination !== 'Route Pending'
                              ? `En route (${shipment.source} → ${shipment.destination})`
                              : 'In Transit')}
                      </Text>
                    </View>
                    {shipment.destinationDetail?.eta ? (
                      <View style={styles.infoRow}>
                        <Text style={styles.infoKey}>ETA:</Text>
                        <Text style={styles.infoVal}>{shipment.destinationDetail.eta}</Text>
                      </View>
                    ) : null}
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Assigned Vehicle:</Text>
                      <Text style={styles.infoVal}>{shipment.vehicle.number}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Driver:</Text>
                      <Text style={styles.infoVal}>{shipment.driver.name}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Ship:</Text>
                      <Text style={styles.infoVal}>
                        {shipment.shipper?.company || shipment.shipper?.contactName || 'Consignment'}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={onClose}>
                    <Text style={styles.primaryBtnText}>Close Tracking</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Action: DOCUMENTS */}
              {actionType === 'documents' && (
                <View>
                  <View style={styles.headerRow}>
                    <DocumentIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
                    <Text style={styles.title}>Shipment Documents</Text>
                  </View>
                  <Text style={styles.subtitle}>LR: {shipment.lrNumber}</Text>

                  <ScrollView style={{ maxHeight: mvs(250) }}>
                    <View style={styles.docItem}>
                      <View style={styles.docLeft}>
                        <DocumentIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                        <View>
                          <Text style={styles.docName}>Lorry Receipt (LR Copy)</Text>
                          <Text style={styles.docMeta}>Generated at pickup</Text>
                        </View>
                      </View>
                      <View style={styles.docBadge}>
                        <CheckCircleIcon width={ms(14)} height={mvs(14)} color="#10B981" />
                        <Text style={styles.docBadgeText}>Available</Text>
                      </View>
                    </View>

                    <View style={styles.docItem}>
                      <View style={styles.docLeft}>
                        <DocumentIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                        <View>
                          <Text style={styles.docName}>E-Way Bill</Text>
                          <Text style={styles.docMeta}>Tax & transit compliance</Text>
                        </View>
                      </View>
                      <View style={styles.docBadge}>
                        <CheckCircleIcon width={ms(14)} height={mvs(14)} color="#10B981" />
                        <Text style={styles.docBadgeText}>Available</Text>
                      </View>
                    </View>

                    <View style={styles.docItem}>
                      <View style={styles.docLeft}>
                        <DocumentIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                        <View>
                          <Text style={styles.docName}>Proof of Delivery (POD)</Text>
                          <Text style={styles.docMeta}>Pending delivery sign-off</Text>
                        </View>
                      </View>
                      <View style={[styles.docBadge, { backgroundColor: '#F1F5F9' }]}>
                        <Text style={[styles.docBadgeText, { color: '#64748B' }]}>Pending</Text>
                      </View>
                    </View>
                  </ScrollView>

                  <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={onClose}>
                    <Text style={styles.primaryBtnText}>Done</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ShipmentActionModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(20),
    paddingTop: mvs(12),
    paddingBottom: mvs(32),
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(16),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
    marginBottom: mvs(16),
  },
  contentBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(14),
    gap: mvs(8),
    marginBottom: mvs(18),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoKey: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  infoVal: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
    textAlign: 'right',
  },
  formGroup: {
    marginBottom: mvs(14),
  },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#334155',
    marginBottom: mvs(6),
  },
  input: {
    height: mvs(40),
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
  },
  textArea: {
    height: mvs(76),
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    paddingTop: mvs(8),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    textAlignVertical: 'top',
  },
  btnRow: {
    flexDirection: 'row',
    gap: ms(10),
    marginTop: mvs(6),
  },
  cancelBtn: {
    flex: 0.6,
    height: mvs(42),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#475569',
  },
  primaryBtn: {
    height: mvs(42),
    backgroundColor: '#0F172A',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(8),
  },
  primaryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  docItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(12),
    marginBottom: mvs(8),
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  docName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
  },
  docMeta: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  docBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#ECFDF5',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  docBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#10B981',
  },
});
