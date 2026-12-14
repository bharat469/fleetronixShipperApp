import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FontFamily, ms, mvs, rf, TruckIcon } from '../../helpers';
import { getTripTrackingMode } from '../../services/tripStatusGuard';
import { TripTopCardProps } from '../../types/map';

export const TripTopCard: React.FC<TripTopCardProps> = ({ shipment, onCardPress, style }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!shipment) return null;

  const { mode, statusLabel, isAwaitingStart } = getTripTrackingMode(shipment);

  const vehicleNo =
    shipment.vehicle?.number ||
    (shipment as any).vehicle_registration_no ||
    (shipment as any).vehicle_number ||
    'Vehicle Assigned';

  const categoryName = shipment.category || (shipment as any).material || 'Cargo';

  return (
    <View style={[styles.cardContainer, style]}>
      {/* Top Header Row: Trip ID + Vehicle Badge + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.idWrapper}>
          <Text style={styles.tripIdText} numberOfLines={1}>
            {shipment.lrNumber || shipment.id}
          </Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText} numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            isAwaitingStart
              ? styles.statusBadgeAwaiting
              : mode === 'live'
              ? styles.statusBadgeLive
              : styles.statusBadgeCompleted,
          ]}
        >
          {mode === 'live' ? <View style={styles.livePulseDot} /> : null}
          <Text
            style={[
              styles.statusText,
              isAwaitingStart
                ? styles.statusTextAwaiting
                : mode === 'live'
                ? styles.statusTextLive
                : styles.statusTextCompleted,
            ]}
          >
            {isAwaitingStart ? 'Awaiting Trip Start' : statusLabel}
          </Text>
        </View>
      </View>

      {/* Vehicle and Driver Info Strip */}
      <View style={styles.vehicleStrip}>
        <View style={styles.vehicleInfoLeft}>
          <TruckIcon width={ms(14)} height={mvs(14)} color="#475569" />
          <Text style={styles.vehicleNumberText}>{vehicleNo}</Text>
        </View>

        {shipment.driver?.name ? (
          <Text style={styles.driverText} numberOfLines={1}>
            Driver: <Text style={styles.driverNameBold}>{shipment.driver.name}</Text>
          </Text>
        ) : null}
      </View>

      {/* Route Addresses */}
      <View style={styles.routeContainer}>
        {/* Origin / Source */}
        <View style={styles.locationRow}>
          <View style={styles.pickupDot}>
            <Text style={styles.dotLetter}>S</Text>
          </View>
          <View style={styles.addressWrapper}>
            <Text style={styles.locationCityText} numberOfLines={1}>
              {shipment.source}
            </Text>
            {isExpanded && shipment.originDetail?.startedTime ? (
              <Text style={styles.timeText}>{shipment.originDetail.startedTime}</Text>
            ) : null}
          </View>
        </View>

        {/* Connecting Track Line */}
        <View style={styles.trackLine} />

        {/* Destination */}
        <View style={styles.locationRow}>
          <View style={styles.deliveryDot}>
            <Text style={styles.dotLetter}>D</Text>
          </View>
          <View style={styles.addressWrapper}>
            <Text style={styles.locationCityText} numberOfLines={1}>
              {shipment.destination}
            </Text>
            {isExpanded && shipment.destinationDetail?.eta ? (
              <Text style={styles.timeText}>{shipment.destinationDetail.eta}</Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* Expand / Collapse Button */}
      <TouchableOpacity
        style={styles.expandToggleRow}
        activeOpacity={0.7}
        onPress={() => {
          setIsExpanded(!isExpanded);
          onCardPress?.();
        }}
      >
        <Text style={styles.expandToggleText}>
          {isExpanded ? 'Show Less ▴' : 'Show More Details ▾'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default TripTopCard;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    paddingHorizontal: ms(14),
    paddingTop: mvs(12),
    paddingBottom: mvs(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(8),
  },
  idWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    flex: 1,
  },
  tripIdText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(6),
    paddingVertical: mvs(2),
    borderRadius: ms(4),
  },
  categoryText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#475569',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  statusBadgeAwaiting: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  statusBadgeLive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusBadgeCompleted: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  livePulseDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#10B981',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
  },
  statusTextAwaiting: {
    color: '#D97706',
  },
  statusTextLive: {
    color: '#059669',
  },
  statusTextCompleted: {
    color: '#475569',
  },
  vehicleStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(6),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
    marginBottom: mvs(10),
  },
  vehicleInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  vehicleNumberText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#334155',
  },
  driverText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  driverNameBold: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  routeContainer: {
    paddingLeft: ms(4),
    marginBottom: mvs(6),
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  pickupDot: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deliveryDot: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotLetter: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  trackLine: {
    width: 2,
    height: mvs(10),
    backgroundColor: '#CBD5E1',
    marginLeft: ms(9),
    marginVertical: mvs(2),
  },
  addressWrapper: {
    flex: 1,
  },
  locationCityText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#1E293B',
  },
  timeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#64748B',
    marginTop: mvs(1),
  },
  expandToggleRow: {
    alignItems: 'center',
    paddingVertical: mvs(4),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: mvs(4),
  },
  expandToggleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#DC2626',
  },
});
