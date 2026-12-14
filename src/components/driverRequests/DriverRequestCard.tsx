import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import {
  TruckIcon,
  NavigationPointerIcon,
  PinIcon,
  StarIcon,
  PhoneIcon,
} from '../../helpers/svgs';
import { formatSlashDate } from '../../helpers/dateUtils';
import {
  DriverRequestItem,
  DriverResponse,
  DriverResponseAction,
} from '../../types/driverRequest';

type StatusBadge = { text: string; bg: string; color: string };

const BADGE_PENDING: StatusBadge = { text: 'Pending', bg: '#FEF3C7', color: '#D97706' };
const BADGE_ACCEPTED: StatusBadge = { text: 'Accepted', bg: '#DCFCE7', color: '#16A34A' };
const BADGE_REJECTED: StatusBadge = { text: 'Rejected', bg: '#FEE2E2', color: '#DC2626' };

/**
 * Picks the driver response this card is about: the targeted driver for direct
 * requests, otherwise the most advanced response (accepted beats pending).
 */
const getRelevantResponse = (item: DriverRequestItem): DriverResponse | undefined => {
  const responses = item.driver_responses ?? [];
  if (responses.length === 0) return undefined;
  const targeted = item.target_driver_id
    ? responses.find((r) => r.driver_id === item.target_driver_id)
    : undefined;
  return (
    targeted ??
    responses.find((r) => r.status?.toLowerCase() === 'accepted') ??
    responses[0]
  );
};

/**
 * The driver response awaiting the transporter's Approve/Reject: the driver has
 * accepted and the transporter has not acted yet.
 */
export const getResponseAwaitingApproval = (
  item: DriverRequestItem
): DriverResponse | undefined => {
  const response = getRelevantResponse(item);
  if (
    response?.status?.toLowerCase() === 'accepted' &&
    (response.transporter_action ?? 'pending').toLowerCase() === 'pending'
  ) {
    return response;
  }
  return undefined;
};

/** True once the transporter has approved the driver (request contracted). */
export const isDriverApproved = (item: DriverRequestItem): boolean => {
  const rawStatus = (item.status || '').toLowerCase();
  if (rawStatus === 'contracted' || rawStatus === 'accepted') return true;
  const action = getRelevantResponse(item)?.transporter_action?.toLowerCase();
  return action === 'approved' || action === 'accepted';
};

/** Driver to hand to Trip Assignment: the approved response, else the targeted driver. */
export const getApprovedDriver = (
  item: DriverRequestItem
): { driverId?: string; driverName?: string; driverMobile?: string } => {
  const response = getRelevantResponse(item);
  return {
    driverId: response?.driver_id || item.contracted_driver_id || item.target_driver_id || item.driver_id,
    driverName: response?.driver_name || item.target_driver_name || item.driver_name,
    driverMobile: response?.driver_mobile || item.driver_phone,
  };
};

/**
 * The request-level `status` stays "pending" until the transporter acts, so the
 * driver's own answer in `driver_responses` decides what the badge shows.
 */
export const getDriverRequestStatusBadge = (item: DriverRequestItem): StatusBadge => {
  const rawStatus = (item.status || 'pending').toLowerCase();
  if (rawStatus === 'contracted' || rawStatus === 'accepted') return BADGE_ACCEPTED;
  if (rawStatus === 'rejected' || rawStatus === 'cancelled') return BADGE_REJECTED;

  const response = getRelevantResponse(item);
  if (response) {
    const action = response.transporter_action?.toLowerCase();
    const driverStatus = response.status?.toLowerCase();
    if (action === 'approved' || action === 'accepted') return BADGE_ACCEPTED;
    if (action === 'rejected') return BADGE_REJECTED;
    if (driverStatus === 'accepted') {
      // Driver said yes; amber because the transporter still has to approve
      return { text: 'Accepted', bg: '#FEF3C7', color: '#D97706' };
    }
    if (driverStatus === 'rejected' || driverStatus === 'declined') {
      return { text: 'Driver Declined', bg: '#FEE2E2', color: '#DC2626' };
    }
  }

  if (rawStatus === 'driver_requested' || rawStatus === 'requested') {
    return { text: 'Driver Requested', bg: '#EFF6FF', color: '#2563EB' };
  }
  return BADGE_PENDING;
};

interface DriverRequestCardProps {
  item: DriverRequestItem;
  onPress?: () => void;
  /** Called with the accepted driver's response when the transporter taps Approve/Reject */
  onRespond?: (action: DriverResponseAction, response: DriverResponse) => void;
  /** Which action is in flight for this card, to show a spinner and lock both buttons */
  respondingAction?: DriverResponseAction | null;
  /** Shown once the driver is approved; starts the trip assignment flow */
  onTripAssignment?: () => void;
}

export const DriverRequestCard: React.FC<DriverRequestCardProps> = ({
  item,
  onPress,
  onRespond,
  respondingAction = null,
  onTripAssignment,
}) => {
  // Format Request ID (e.g. DR20261009004)
  const requestId =
    item.request_number ||
    (item.id?.length > 12 ? `DR${item.id.slice(0, 10).toUpperCase()}` : item.id || 'DR-REQ');

  const { text: statusText, bg: badgeBg, color: badgeColor } = getDriverRequestStatusBadge(item);
  const driverName =
    item.driver_name || getRelevantResponse(item)?.driver_name || item.target_driver_name;
  const awaitingApproval = onRespond ? getResponseAwaitingApproval(item) : undefined;
  const isResponding = respondingAction !== null;
  const showTripAssignment = Boolean(onTripAssignment) && isDriverApproved(item);

  // Format Dates to DD/MM/YY e.g. 10/10/26
  const originDateDisplay = formatSlashDate(item.from_date);
  const destDateDisplay = formatSlashDate(item.to_date);

  // Vehicle type label
  const vehicleLabel = item.vehicle_type_name || item.vehicle_type || 'Commercial Vehicle';

  return (
    <TouchableOpacity
      style={styles.cardContainer}
      activeOpacity={onPress ? 0.8 : 1}
      onPress={onPress}
      testID={`driver-request-card-${item.id}`}
    >
      {/* Top Row: Request ID & Status Badge (driver name + phone when awaiting approval) */}
      <View style={styles.topRow}>
        {awaitingApproval ? (
          <View style={styles.approvalHeaderLeft}>
            <View style={styles.approvalNameRow}>
              <Text style={styles.approvalDriverName} numberOfLines={1}>
                {awaitingApproval.driver_name || driverName || 'Driver'}
              </Text>
              {awaitingApproval.driver_mobile ? (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => Linking.openURL(`tel:${awaitingApproval.driver_mobile}`)}
                  style={styles.phonePill}
                  testID={`driver-request-call-${item.id}`}
                >
                  <PhoneIcon width={ms(12)} height={ms(12)} color="#0F172A" />
                  <Text style={styles.phonePillText}>{awaitingApproval.driver_mobile}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Text style={styles.requestIdText}>{requestId}</Text>
          </View>
        ) : (
          <Text style={styles.requestIdText}>{requestId}</Text>
        )}
        <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.statusText, { color: badgeColor }]}>{statusText}</Text>
        </View>
      </View>

      {/* Middle Row: Route Path with Origin & Destination */}
      <View style={styles.routeRow}>
        {/* Origin Column */}
        <View style={styles.locationColLeft}>
          <Text numberOfLines={1} style={styles.cityName}>
            {item.origin || 'Origin'}
          </Text>
          <Text style={styles.dateText}>{originDateDisplay}</Text>
        </View>

        {/* Route Visualizer */}
        <View style={styles.routeVisualizer}>
          <View style={styles.pinCircle}>
            <NavigationPointerIcon width={ms(13)} height={mvs(13)} color="#0F172A" />
          </View>
          <View style={styles.routeLine} />
          <View style={styles.pinCircle}>
            <PinIcon width={ms(13)} height={mvs(13)} color="#0F172A" />
          </View>
        </View>

        {/* Destination Column */}
        <View style={styles.locationColRight}>
          <Text numberOfLines={1} style={styles.cityName}>
            {item.destination || 'Destination'}
          </Text>
          <Text style={styles.dateText}>{destDateDisplay}</Text>
        </View>
      </View>

      {/* Driver Info Row if present (Driver Requested Tab) */}
      {driverName && !awaitingApproval ? (
        <View style={styles.driverInfoRow}>
          <Text style={styles.driverNameLabel}>Driver: </Text>
          <Text style={styles.driverNameValue}>{driverName}</Text>
          {typeof item.rating === 'number' && item.rating > 0 ? (
            <View style={styles.ratingPill}>
              <StarIcon width={ms(10)} height={mvs(10)} color="#F59E0B" />
              <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
            </View>
          ) : null}
          {item.vehicle_number ? (
            <Text style={styles.vehicleNumberText}>{`(${item.vehicle_number})`}</Text>
          ) : null}
        </View>
      ) : null}

      {/* Bottom Row: Vehicle Type Pill */}
      <View style={styles.bottomRow}>
        <View style={styles.vehiclePill}>
          <TruckIcon width={ms(14)} height={mvs(14)} color="#16A34A" />
          <Text style={styles.vehiclePillText}>{vehicleLabel}</Text>
        </View>
      </View>

      {/* Approve / Reject for a driver who accepted */}
      {awaitingApproval && onRespond ? (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={isResponding}
            onPress={() => onRespond('reject', awaitingApproval)}
            style={[styles.rejectBtn, isResponding && styles.btnDisabled]}
            testID={`driver-request-reject-${item.id}`}
          >
            {respondingAction === 'reject' ? (
              <ActivityIndicator size="small" color="#0F172A" />
            ) : (
              <Text style={styles.rejectBtnText}>Reject</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={isResponding}
            onPress={() => onRespond('accept', awaitingApproval)}
            style={[styles.approveBtn, isResponding && styles.btnDisabled]}
            testID={`driver-request-approve-${item.id}`}
          >
            {respondingAction === 'accept' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.approveBtnText}>Approve</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      {showTripAssignment ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onTripAssignment}
          style={styles.tripAssignmentBtn}
          testID={`driver-request-trip-assignment-${item.id}`}
        >
          <Text style={styles.approveBtnText}>Trip Assignment</Text>
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
};

export default DriverRequestCard;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: mvs(14),
    borderWidth: 1,
    borderColor: '#FEE2E2',
    marginBottom: mvs(12),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1.5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  approvalHeaderLeft: {
    flex: 1,
    marginRight: ms(8),
  },
  approvalNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: ms(8),
    marginBottom: mvs(2),
  },
  approvalDriverName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    flexShrink: 1,
  },
  phonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#DCFCE7',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  phonePillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: ms(10),
    marginTop: mvs(12),
  },
  rejectBtn: {
    flex: 1,
    height: mvs(40),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#0F172A',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#0F172A',
  },
  approveBtn: {
    flex: 1,
    height: mvs(40),
    borderRadius: ms(8),
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  tripAssignmentBtn: {
    height: mvs(42),
    borderRadius: ms(8),
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(12),
  },
  btnDisabled: {
    opacity: 0.6,
  },
  requestIdText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
    letterSpacing: 0.2,
  },
  statusBadge: {
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  statusText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(14),
  },
  locationColLeft: {
    flex: 1,
    alignItems: 'flex-start',
    paddingRight: ms(6),
  },
  locationColRight: {
    flex: 1,
    alignItems: 'flex-end',
    paddingLeft: ms(6),
  },
  cityName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginBottom: mvs(2),
  },
  dateText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  routeVisualizer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1.2,
    justifyContent: 'center',
  },
  pinCircle: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#FCE8E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#FCE8E8',
    marginHorizontal: ms(4),
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(6),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    marginBottom: mvs(10),
    gap: ms(6),
  },
  driverNameLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  driverNameValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: ms(5),
    paddingVertical: mvs(2),
    borderRadius: ms(4),
    gap: ms(3),
  },
  ratingText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#B45309',
  },
  vehicleNumberText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(14),
    gap: ms(6),
  },
  vehiclePillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#16A34A',
  },
});
