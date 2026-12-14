import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  PhoneIcon,
  UserIcon,
} from '../../helpers';
import { CompletedShipmentViewModel } from '../../api/types/shipments';

export interface PODShipmentCardProps {
  shipment: CompletedShipmentViewModel;
  onApprove: (shipment: CompletedShipmentViewModel, remark?: string) => void;
  onReject: (shipment: CompletedShipmentViewModel, remark?: string) => void;
  onOpenDoc: (shipment: CompletedShipmentViewModel, docIndex: number) => void;
  onCall?: (phone?: string, name?: string) => void;
  /** Whose details show under the POD image: the transporter (shipper app) or the shipper (transporter app) */
  partyRole?: 'transporter' | 'shipper';
}

const ImageIconPlaceholder: React.FC<{ size?: number; color?: string }> = ({
  size = ms(24),
  color = '#9CA3AF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="3" stroke={color} strokeWidth="1.6" />
    <Circle cx="8.5" cy="8.5" r="1.5" fill={color} />
    <Path
      d="M21 15L16 10L6 20"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const PODShipmentCard: React.FC<PODShipmentCardProps> = ({
  shipment,
  onApprove,
  onReject,
  onOpenDoc,
  onCall,
  partyRole = 'transporter',
}) => {
  const [cardRemark, setCardRemark] = useState('');

  // Extract shipment fields with fallbacks
  // Show human-readable numbers (load_number, trip_number), not database ids. shipment.loadId /
  // tripId stay ids because the POD approve/reject actions need them.
  const loadId = shipment.raw?.load_number || shipment.lrNumber || shipment.loadId || shipment.id;
  const tripId =
    shipment.raw?.trip_number ||
    shipment.raw?.sub_trips?.[0]?.trip_number ||
    shipment.tripId ||
    shipment.raw?.trip_id;
  const category = shipment.category || shipment.load?.material || 'Cement';
  const vehicleNumber = shipment.vehicle.number !== 'Not assigned' ? shipment.vehicle.number : 'Vehicle';
  const fleetType = shipment.vehicle.fleetType || 'Truck';
  const driverName = shipment.driver.name !== 'Not assigned' ? shipment.driver.name : null;
  const driverPhone = shipment.driver.phone;

  // On the transporter app the party is the load's shipper (from this POD's own record)
  const transporterName =
    partyRole === 'shipper'
      ? shipment.raw?.shipper_name || shipment.shipper?.contactName || shipment.shipper?.company || '--'
      : shipment.transporter?.name || 'Vaishali Chandna';
  const transporterRole =
    partyRole === 'shipper'
      ? shipment.raw?.shipper_company_name || shipment.shipper?.company || 'Shipper'
      : shipment.transporter?.role || 'Local Aggregator';

  const rawStatus = (shipment.podStatus || shipment.status || 'Pending').trim();
  const isApproved = rawStatus.toLowerCase().includes('approve');
  const isRejected = rawStatus.toLowerCase().includes('reject');
  const isPending = !isApproved && !isRejected;

  const statusLabel = isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending';
  const podRemark = shipment.podRemark || shipment.raw?.approval_remark || shipment.raw?.remark || shipment.raw?.rejection_reason;

  // Documents
  const podDocs = shipment.podDocuments || [];
  const firstDoc = podDocs[0];
  const hasThumbnail = Boolean(firstDoc?.thumbnailUrl || (firstDoc?.isImage && firstDoc?.url));

  const handleCall = useCallback(() => {
    if (onCall) {
      onCall(driverPhone, driverName || undefined);
      return;
    }
    if (!driverPhone || driverPhone.trim().length === 0) {
      Alert.alert('Phone Unavailable', 'No valid contact phone number is registered.');
      return;
    }
    const cleanPhone = driverPhone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert('Call Failed', 'Unable to launch phone dialer.');
    });
  }, [onCall, driverPhone, driverName]);

  const handleThumbnailPress = useCallback(() => {
    if (podDocs.length > 0) {
      onOpenDoc(shipment, 0);
    } else {
      Alert.alert('No Document', 'No Proof of Delivery document has been uploaded for this shipment.');
    }
  }, [podDocs, onOpenDoc, shipment]);

  return (
    <View style={styles.card}>
      {/* 1. Top Section: Load ID, Category, Vehicle Badge, and Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.topLeftGroup}>
          <Text style={styles.loadIdText} numberOfLines={1}>
            {loadId}
          </Text>

          {/* Material / Category Badge (e.g. Cement) */}
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText} numberOfLines={1}>
              {category}
            </Text>
          </View>

          {/* Vehicle Registration & Fleet Type Pill */}
          <View style={styles.vehiclePill}>
            <TruckIcon width={ms(12)} height={mvs(12)} color="#15803D" />
            <Text style={styles.vehiclePillText} numberOfLines={1}>
              {`${vehicleNumber} · ${fleetType}`}
            </Text>
          </View>
        </View>

        {/* Status Badge */}
        <View style={styles.topRightGroup}>
          <View
            style={[
              styles.statusBadge,
              isApproved
                ? styles.statusApproved
                : isRejected
                ? styles.statusRejected
                : styles.statusPending,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isApproved
                  ? styles.statusTextApproved
                  : isRejected
                  ? styles.statusTextRejected
                  : styles.statusTextPending,
              ]}
            >
              {statusLabel}
            </Text>
          </View>
          {/* Confirmed Remark underneath status if processed */}
          {podRemark ? (
            <Text style={styles.confirmedRemarkText} numberOfLines={1}>
              {podRemark}
            </Text>
          ) : null}
        </View>
      </View>

      {/* 2. Second Row: Trip ID + Driver & Phone Badges */}
      <View style={styles.tripDriverRow}>
        {tripId ? (
          <Text style={styles.tripIdText} numberOfLines={1}>
            {tripId}
          </Text>
        ) : null}

        {driverName ? (
          <View style={styles.driverPill}>
            <UserIcon width={ms(12)} height={mvs(12)} color="#166534" />
            <Text style={styles.driverPillText} numberOfLines={1}>
              {driverName}
            </Text>
          </View>
        ) : null}

        {driverPhone ? (
          <TouchableOpacity
            style={styles.phonePill}
            activeOpacity={0.7}
            onPress={handleCall}
          >
            <PhoneIcon width={ms(11)} height={mvs(11)} color="#166534" />
            <Text style={styles.phonePillText} numberOfLines={1}>
              {driverPhone}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 3. Route Visualization Container */}
      <View style={styles.routeContainer}>
        {/* Source Location & Pickup Time */}
        <View style={styles.routeLocationBox}>
          <Text style={styles.locationTitle} numberOfLines={1}>
            {shipment.source || 'Origin'}
          </Text>
          <Text style={styles.locationDateTime} numberOfLines={1}>
            {shipment.pickupDateTime || 'Pickup Pending'}
          </Text>
        </View>

        {/* Center Connecting Route Line with Truck Icon */}
        <View style={styles.routeCenterIndicator}>
          <View style={styles.routeRedCircle}>
            <TruckIcon width={ms(13)} height={mvs(13)} color="#FFFFFF" />
          </View>
        </View>

        {/* Destination Location & Delivery Time */}
        <View style={[styles.routeLocationBox, styles.routeLocationRight]}>
          <Text style={styles.locationTitle} numberOfLines={1}>
            {shipment.destination || 'Destination'}
          </Text>
          <Text style={styles.locationDateTime} numberOfLines={1}>
            {shipment.deliveryDateTime || 'Delivered'}
          </Text>
        </View>
      </View>

      {/* 4. Transporter and Proof of Delivery Section */}
      <View style={styles.bottomSection}>
        <View style={styles.transporterInfoRow}>
          {/* POD Thumbnail */}
          <TouchableOpacity
            style={styles.thumbnailBox}
            activeOpacity={0.8}
            onPress={handleThumbnailPress}
          >
            {hasThumbnail ? (
              <Image
                source={{ uri: firstDoc.thumbnailUrl || firstDoc.url }}
                style={styles.thumbnailImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.thumbnailPlaceholder}>
                <ImageIconPlaceholder size={ms(22)} color="#9CA3AF" />
              </View>
            )}
          </TouchableOpacity>

          {/* Transporter Details */}
          <View style={styles.transporterDetails}>
            <Text style={styles.transporterName} numberOfLines={1}>
              {transporterName}
            </Text>
            <Text style={styles.transporterRole} numberOfLines={1}>
              {transporterRole}
            </Text>
          </View>
        </View>

        {/* 5. Approve / Reject Action Area (Displayed only for Pending PODs) */}
        {isPending ? (
          <View style={styles.actionArea}>
            <TextInput
              style={styles.cardRemarkInput}
              placeholder="Enter Remark *"
              placeholderTextColor="#9CA3AF"
              value={cardRemark}
              onChangeText={setCardRemark}
            />

            <View style={styles.actionButtonsRow}>
              <TouchableOpacity
                style={styles.rejectBtn}
                activeOpacity={0.7}
                onPress={() => onReject(shipment, cardRemark)}
              >
                <Text style={styles.rejectBtnText}>Reject</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.approveBtn}
                activeOpacity={0.8}
                onPress={() => onApprove(shipment, cardRemark)}
              >
                <Text style={styles.approveBtnText}>Approve</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default PODShipmentCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    padding: ms(16),
    marginBottom: mvs(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  topLeftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: ms(6),
    marginRight: ms(8),
  },
  loadIdText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginRight: ms(2),
  },
  categoryPill: {
    backgroundColor: '#E0F2FE', // Soft light blue
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
  },
  categoryPillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#0284C7',
  },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F9E8', // Soft light green
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
    gap: ms(4),
  },
  vehiclePillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#15803D',
  },
  topRightGroup: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3.5),
    borderRadius: ms(12),
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusApproved: {
    backgroundColor: '#DCFCE7',
  },
  statusRejected: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
  },
  statusTextPending: {
    color: '#D97706',
  },
  statusTextApproved: {
    color: '#16A34A',
  },
  statusTextRejected: {
    color: '#DC2626',
  },
  confirmedRemarkText: {
    fontFamily: FontFamily.regular,
    fontStyle: 'italic',
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(3),
  },
  tripDriverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: ms(6),
    marginTop: mvs(8),
  },
  tripIdText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
    marginRight: ms(4),
  },
  driverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F9E8',
    paddingHorizontal: ms(7),
    paddingVertical: mvs(2.5),
    borderRadius: ms(6),
    gap: ms(4),
  },
  driverPillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#166534',
  },
  phonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F9E8',
    paddingHorizontal: ms(7),
    paddingVertical: mvs(2.5),
    borderRadius: ms(6),
    gap: ms(4),
  },
  phonePillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#166534',
  },
  routeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#FECACA', // Soft reddish dashed border matching desktop reference
    borderRadius: ms(16),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(10),
    marginTop: mvs(12),
    backgroundColor: '#FFFBFB',
  },
  routeLocationBox: {
    flex: 1,
  },
  routeLocationRight: {
    alignItems: 'flex-end',
  },
  locationTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#1E293B',
  },
  locationDateTime: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  routeCenterIndicator: {
    paddingHorizontal: ms(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeRedCircle: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#CA1C24', // Red circular badge matching design
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSection: {
    marginTop: mvs(12),
    paddingTop: mvs(10),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  transporterInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnailBox: {
    width: ms(46),
    height: ms(46),
    borderRadius: ms(8),
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  transporterDetails: {
    marginLeft: ms(10),
    flex: 1,
  },
  transporterName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#1E293B',
  },
  transporterRole: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(1),
  },
  actionArea: {
    marginTop: mvs(10),
    flexDirection: 'column',
    gap: mvs(8),
  },
  cardRemarkInput: {
    height: mvs(36),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(6),
    paddingHorizontal: ms(10),
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: ms(8),
  },
  rejectBtn: {
    paddingHorizontal: ms(16),
    paddingVertical: mvs(7),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#374151',
  },
  approveBtn: {
    paddingHorizontal: ms(18),
    paddingVertical: mvs(7),
    borderRadius: ms(6),
    backgroundColor: '#CA1C24', // Red button matching screenshot
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
});
