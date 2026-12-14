import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';
import { ActiveShipmentViewModel } from '../../api/types/shipments';
import { ShipmentPeriod } from '../../helpers/dateUtils';
import ShipmentProgressTracker from './ShipmentProgressTracker';

export interface ActiveShipmentsSectionProps {
  shipments?: ActiveShipmentViewModel[];
  isLoading?: boolean;
  selectedPeriod?: ShipmentPeriod;
  onPeriodChange?: (period: ShipmentPeriod) => void;
  onShipmentPress?: (shipment: ActiveShipmentViewModel) => void;
}

export const ActiveShipmentsSection: React.FC<ActiveShipmentsSectionProps> = ({
  shipments = [],
  isLoading = false,
  selectedPeriod = 'this_month',
  onPeriodChange,
  onShipmentPress,
}) => {
  return (
    <View style={styles.cardContainer}>
      {/* Section Header with Underline Tab and Legend */}
      <View style={styles.headerRow}>
        <View style={styles.activeTabTitleWrapper}>
          <Text style={styles.cardHeaderTitle}>Active Shipments</Text>
          <View style={styles.activeTabUnderline} />
        </View>
        <View style={styles.legendRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPeriodChange?.('this_month')}
            style={[
              styles.legendItem,
              selectedPeriod === 'this_month' && styles.legendItemActive,
            ]}
          >
            <View
              style={[
                styles.legendDot,
                { backgroundColor: selectedPeriod === 'this_month' ? '#0F172A' : '#CBD5E1' },
              ]}
            />
            <Text
              style={[
                styles.legendText,
                selectedPeriod === 'this_month' && styles.legendTextActive,
              ]}
            >
              This month
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPeriodChange?.('last_month')}
            style={[
              styles.legendItem,
              selectedPeriod === 'last_month' && styles.legendItemActive,
            ]}
          >
            <View
              style={[
                styles.legendDot,
                { backgroundColor: selectedPeriod === 'last_month' ? '#0F172A' : '#CBD5E1' },
              ]}
            />
            <Text
              style={[
                styles.legendText,
                selectedPeriod === 'last_month' && styles.legendTextActive,
              ]}
            >
              Last month
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Loading Skeleton State */}
      {isLoading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2].map((key) => (
            <View key={`active-skeleton-${key}`} style={styles.skeletonCard}>
              <View style={styles.skeletonRow}>
                <View style={styles.skeletonLrBox} />
                <View style={styles.skeletonPill} />
              </View>
              <View style={styles.skeletonRouteBox} />
              <View style={styles.skeletonProgressLine} />
            </View>
          ))}
        </View>
      ) : shipments.length > 0 ? (
        /* Real Shipment List */
        shipments.map((shipment, index) => {
          const isDelayed = shipment.isDelayed;

          return (
            <TouchableOpacity
              key={`${shipment.id || 'active'}-${index}`}
              activeOpacity={0.8}
              onPress={() => onShipmentPress?.(shipment)}
              style={styles.shipmentCardItem}
            >
              {/* Top Row: LR Number & Material/Shipper + Status Pill */}
              <View style={styles.shipmentTopRow}>
                <View style={styles.titleCol}>
                  <Text style={styles.lrTitle}>{shipment.lrNumber}</Text>
                  {shipment.shipperName || shipment.material ? (
                    <Text style={styles.materialText} numberOfLines={1}>
                      {shipment.shipperName || shipment.material}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.statusPillCol}>
                  <View
                    style={[
                      styles.statusPill,
                      isDelayed ? styles.delayedPill : styles.onTimePill,
                    ]}
                  >
                    <Text style={isDelayed ? styles.delayedText : styles.onTimeText}>
                      {isDelayed ? '⚠️ Delayed' : '🕒 On time'}
                    </Text>
                  </View>
                  {shipment.eta ? (
                    <Text style={styles.etaText}>ETA: {shipment.eta}</Text>
                  ) : null}
                </View>
              </View>

              {/* Route & Distance Row */}
              <View style={styles.routeRow}>
                <Text style={styles.routeCities} numberOfLines={1}>
                  {shipment.source} → {shipment.destination}
                </Text>
                {shipment.distance ? (
                  <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>{shipment.distance}</Text>
                  </View>
                ) : null}
              </View>

              {/* Data-Driven Dynamic Tracking Progress Bar */}
              <ShipmentProgressTracker
                progress={shipment.progress}
                stage={shipment.stage}
                progressSource={shipment.progressSource}
                originActive={shipment.originActive}
                truckActive={shipment.truckActive}
                destinationActive={shipment.destinationActive}
              />
            </TouchableOpacity>
          );
        })
      ) : (
        /* Empty State */
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            {selectedPeriod === 'last_month'
              ? 'No active shipments for last month'
              : 'No active shipments'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {selectedPeriod === 'last_month'
              ? 'Consignments recorded in the previous month period will be displayed here.'
              : 'Active consignments in transit will be displayed here in real time.'}
          </Text>
        </View>
      )}
    </View>
  );
};

export default ActiveShipmentsSection;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(14),
    marginTop: mvs(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  activeTabTitleWrapper: {
    position: 'relative',
    paddingBottom: mvs(6),
  },
  cardHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  activeTabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    height: mvs(2.5),
    backgroundColor: '#EF4444',
    borderRadius: ms(2),
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(3),
    borderRadius: ms(8),
  },
  legendItemActive: {
    backgroundColor: '#F1F5F9',
  },
  legendDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
  },
  legendText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  legendTextActive: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },

  /* Shipment Card */
  shipmentCardItem: {
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: ms(12),
    padding: ms(12),
    marginBottom: mvs(12),
    backgroundColor: '#FAFAFA',
  },
  shipmentTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(6),
  },
  titleCol: {
    flex: 1,
    marginRight: ms(8),
  },
  lrTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  materialText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  statusPillCol: {
    alignItems: 'flex-end',
  },
  statusPill: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  onTimePill: {
    backgroundColor: '#DCFCE7',
  },
  onTimeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#15803D',
  },
  delayedPill: {
    backgroundColor: '#FEE2E2',
  },
  delayedText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#DC2626',
  },
  etaText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
    marginTop: mvs(3),
  },

  /* Route Row */
  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: mvs(6),
  },
  routeCities: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    marginRight: ms(8),
  },
  distanceBadge: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderStyle: 'dashed',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(12),
  },
  distanceText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#EF4444',
  },

  /* Empty State */
  emptyContainer: {
    paddingVertical: mvs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: mvs(4),
    paddingHorizontal: ms(16),
  },

  /* Skeleton Loading */
  skeletonContainer: {
    gap: mvs(10),
  },
  skeletonCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(12),
    padding: ms(12),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: mvs(10),
  },
  skeletonLrBox: {
    width: ms(100),
    height: mvs(14),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
  },
  skeletonPill: {
    width: ms(60),
    height: mvs(16),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(8),
  },
  skeletonRouteBox: {
    width: '70%',
    height: mvs(12),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
    marginBottom: mvs(10),
  },
  skeletonProgressLine: {
    width: '100%',
    height: mvs(6),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(3),
  },
});
