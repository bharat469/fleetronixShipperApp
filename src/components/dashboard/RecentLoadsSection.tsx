import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  ClockIcon,
  CheckmarkSmallIcon,
} from '../../helpers';
import { ShipperLoadItemViewModel } from '../../services/shipperDashboardMapper';

interface RecentLoadsSectionProps {
  loads?: ShipperLoadItemViewModel[];
  isLoading?: boolean;
  onViewAll?: () => void;
  onLoadPress?: (load: ShipperLoadItemViewModel) => void;
  /** Show the load capacity (max payload) badge next to the material */
  showCapacity?: boolean;
}

// Outlined / Styled Status Badge
const LoadStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const normalized = (status || '').trim().toLowerCase();

  if (normalized.includes('quote') || normalized.includes('approval') || normalized.includes('pending')) {
    const isApproval = normalized.includes('approval');
    return (
      <View style={[styles.statusPill, styles.statusPillAmber]}>
        <ClockIcon width={ms(11)} height={mvs(11)} color="#D97706" />
        <Text style={styles.statusTextAmber}>
          {isApproval ? 'Pending Approval' : 'Pending Quote'}
        </Text>
      </View>
    );
  }

  if (normalized === 'completed' || normalized === 'delivered') {
    return (
      <View style={[styles.statusPill, styles.statusPillGreen]}>
        <CheckmarkSmallIcon width={ms(12)} height={mvs(12)} color="#16A34A" />
        <Text style={styles.statusTextGreen}>Completed</Text>
      </View>
    );
  }

  if (normalized.includes('accept')) {
    return (
      <View style={[styles.statusPill, styles.statusPillGreen]}>
        <CheckmarkSmallIcon width={ms(12)} height={mvs(12)} color="#16A34A" />
        <Text style={styles.statusTextGreen}>Accepted</Text>
      </View>
    );
  }

  if (normalized.includes('reject') || normalized.includes('cancel')) {
    return (
      <View style={[styles.statusPill, styles.statusPillRed]}>
        <Text style={styles.statusTextRed}>{status}</Text>
      </View>
    );
  }

  // Default fallback for other API statuses
  return (
    <View style={[styles.statusPill, styles.statusPillDefault]}>
      <Text style={styles.statusTextDefault}>{status}</Text>
    </View>
  );
};

// Priority Badge Component
const LoadPriorityBadge: React.FC<{ priority?: string }> = ({ priority }) => {
  if (!priority) return null;

  const upper = priority.toUpperCase();
  let bg = '#475569';
  if (upper === 'HIGH') bg = '#DC2626';
  else if (upper === 'LOW') bg = '#94A3B8';

  return (
    <View style={[styles.priorityTag, { backgroundColor: bg }]}>
      <Text style={styles.priorityTagText}>{upper}</Text>
    </View>
  );
};

// Skeleton Placeholder Card for Loading State
const RecentLoadSkeletonCard: React.FC = () => (
  <View style={styles.loadItemContainer}>
    <View style={styles.loadHeaderRow}>
      <View style={styles.skeletonLineShort} />
      <View style={styles.skeletonPill} />
    </View>
    <View style={styles.loadCategoryRow}>
      <View style={styles.skeletonBadge} />
      <View style={styles.skeletonDate} />
    </View>
    <View style={styles.routeRow}>
      <View style={styles.skeletonRoute} />
      <View style={styles.skeletonBadge} />
    </View>
  </View>
);


export const RecentLoadsSection: React.FC<RecentLoadsSectionProps> = ({
  loads = [],
  isLoading = false,
  onViewAll,
  onLoadPress,
  showCapacity = false,
}) => {

  return (
    <View style={styles.sectionContainer}>
      {/* Header Row: Title & View All */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeaderTitle}>Recent Loads</Text>
        {onViewAll && (
          <TouchableOpacity onPress={onViewAll} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content Container */}
      <View style={styles.whiteCardContainer}>
        {isLoading ? (
          <>
            <RecentLoadSkeletonCard />
            <RecentLoadSkeletonCard />
            <RecentLoadSkeletonCard />
          </>
        ) : loads.length > 0 ? (
          loads.map((load, index) => {
            const isLast = index === loads.length - 1;
            return (
              <TouchableOpacity
                key={`${load.id || 'load'}-${index}`}
                style={[styles.loadItemContainer, isLast && styles.noBottomBorder]}
                activeOpacity={onLoadPress ? 0.7 : 1}
                onPress={() => onLoadPress?.(load)}
                disabled={!onLoadPress}
              >
                {/* Top Row: LR Number + Priority Tag + Status Pill */}
                <View style={styles.loadHeaderRow}>
                  <View style={styles.lrTagRow}>
                    <Text style={styles.lrTitle} numberOfLines={1} ellipsizeMode="tail">
                      {load.lrNumber}
                    </Text>
                    {load.priority ? <LoadPriorityBadge priority={load.priority} /> : null}
                  </View>
                  <LoadStatusBadge status={load.status} />
                </View>

                {/* Subtext Row: Material + Capacity Badges (if available) + Date (if available) */}
                {(load.material || load.date || (showCapacity && load.maxPayload)) ? (
                  <View style={styles.loadCategoryRow}>
                    <View style={styles.badgeGroup}>
                      {load.material ? (
                        <View style={styles.categoryBadge}>
                          <Text style={styles.categoryBadgeText} numberOfLines={1}>
                            {load.material}
                          </Text>
                        </View>
                      ) : null}
                      {showCapacity && load.maxPayload ? (
                        <View style={styles.categoryBadge} testID={`recent-load-capacity-${load.id}`}>
                          <Text style={styles.categoryBadgeText} numberOfLines={1}>
                            {load.maxPayload}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {load.date ? <Text style={styles.loadDate}>{load.date}</Text> : null}
                  </View>
                ) : null}

                {/* Route Row: Origin ➔ Destination + Distance Badge (if available) */}
                <View style={styles.routeRow}>
                  {load.source !== '--' || load.destination !== '--' ? (
                    <Text style={styles.routeCities} numberOfLines={1} ellipsizeMode="tail">
                      {load.source} <Text style={styles.arrowText}>→</Text> {load.destination}
                    </Text>
                  ) : (
                    <Text style={[styles.routeCities, { color: '#94A3B8', fontFamily: FontFamily.regular }]}>
                      Route Pending
                    </Text>
                  )}
                  {load.distance ? (
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceText}>{load.distance}</Text>
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No recent loads found</Text>
            <Text style={styles.emptySubtitle}>Your new load requests and active consignments will appear here.</Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default RecentLoadsSection;

const styles = StyleSheet.create({
  sectionContainer: {
    marginTop: mvs(18),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  viewAllText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#DC2626',
  },
  whiteCardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    paddingHorizontal: ms(16),
    paddingVertical: mvs(6),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  loadItemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: mvs(12),
  },
  noBottomBorder: {
    borderBottomWidth: 0,
  },
  loadHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(6),
  },
  lrTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    flex: 1,
    marginRight: ms(8),
  },
  lrTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  priorityTag: {
    paddingHorizontal: ms(5),
    paddingVertical: mvs(1.5),
    borderRadius: ms(4),
  },
  priorityTagText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3.5),
    borderRadius: ms(14),
    borderWidth: 1,
  },
  statusPillAmber: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FDE68A',
  },
  statusTextAmber: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#D97706',
  },
  statusPillGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  statusTextGreen: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#16A34A',
  },
  statusPillRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusTextRed: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#DC2626',
  },
  statusPillDefault: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  statusTextDefault: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  loadCategoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(6),
  },
  badgeGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    marginRight: ms(8),
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(6),
    maxWidth: '65%',
  },
  categoryBadgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#64748B',
  },
  loadDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(2),
  },
  routeCities: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
    marginRight: ms(8),
  },
  arrowText: {
    color: '#64748B',
    fontFamily: FontFamily.regular,
  },
  distanceBadge: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderStyle: 'dashed',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2.5),
    borderRadius: ms(12),
  },
  distanceText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#EF4444',
  },

  /* Empty State */
  emptyContainer: {
    paddingVertical: mvs(28),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(16),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginBottom: mvs(4),
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#94A3B8',
    textAlign: 'center',
  },

  /* Skeleton Loaders */
  skeletonLineShort: {
    width: ms(90),
    height: mvs(14),
    borderRadius: ms(4),
    backgroundColor: '#F1F5F9',
  },
  skeletonPill: {
    width: ms(80),
    height: mvs(20),
    borderRadius: ms(10),
    backgroundColor: '#F1F5F9',
  },
  skeletonBadge: {
    width: ms(60),
    height: mvs(16),
    borderRadius: ms(6),
    backgroundColor: '#F8FAFC',
  },
  skeletonDate: {
    width: ms(50),
    height: mvs(12),
    borderRadius: ms(4),
    backgroundColor: '#F8FAFC',
  },
  skeletonRoute: {
    width: ms(150),
    height: mvs(14),
    borderRadius: ms(4),
    backgroundColor: '#F1F5F9',
  },
});
