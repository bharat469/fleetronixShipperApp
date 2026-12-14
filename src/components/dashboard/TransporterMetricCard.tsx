import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  DocumentIcon,
  PaymentsIcon,
  UpArrowIcon,
  DownArrowIcon,
  EyeIcon,
} from '../../helpers';
import { TransporterMetricCardViewModel, MetricIconType } from '../../types/loads/transporterDashboard';

export interface TransporterMetricCardProps {
  card: TransporterMetricCardViewModel;
  isFirst?: boolean;
  isLast?: boolean;
  onPress?: () => void;
}

export const TransporterMetricCard: React.FC<TransporterMetricCardProps> = ({
  card,
  isFirst = false,
  isLast = false,
  onPress,
}) => {
  const isDriverExpense = card.iconType === 'driver_expense';

  const renderIcon = (type: MetricIconType, color: string) => {
    switch (type) {
      case 'fleet':
        return <TruckIcon width={ms(15)} height={mvs(15)} color={color} />;
      case 'quotation':
        return <DocumentIcon width={ms(14)} height={mvs(14)} color={color} />;
      case 'active_shipment':
        return <TruckIcon width={ms(15)} height={mvs(15)} color={color} />;
      case 'earning':
        return <PaymentsIcon width={ms(15)} height={mvs(15)} color={color} />;
      case 'driver_expense':
        return <PaymentsIcon width={ms(15)} height={mvs(15)} color={color} />;
      default:
        return <TruckIcon width={ms(15)} height={mvs(15)} color={color} />;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.75 : 1}
      onPress={onPress}
      style={[
        styles.cardContainer,
        {
          backgroundColor: card.backgroundColor,
          borderColor: card.borderColor,
          marginLeft: isFirst ? ms(16) : 0,
          marginRight: isLast ? ms(16) : ms(10),
        },
      ]}
    >
      {/* Top Header Row: Title (with optional Eye icon) & Circular Icon Badge */}
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {card.title}
          </Text>
          {isDriverExpense ? (
            <EyeIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
          ) : null}
        </View>
        <View style={styles.iconCircleBadge}>
          {renderIcon(card.iconType, card.accentColor)}
        </View>
      </View>

      {/* Bottom Metric Value Row with optional change indicator */}
      <View style={styles.bottomRow}>
        <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
          {card.formattedValue}
        </Text>

        {card.changeText ? (
          <View
            style={[
              styles.changeBadge,
              card.isPositive ? styles.positiveBadge : styles.negativeBadge,
            ]}
          >
            <Text
              style={
                card.isPositive ? styles.positiveBadgeText : styles.negativeBadgeText
              }
            >
              {card.changeText}
            </Text>
            {card.isPositive ? (
              <UpArrowIcon width={ms(9)} height={mvs(9)} color="#15803D" />
            ) : (
              <DownArrowIcon width={ms(9)} height={mvs(9)} color="#DC2626" />
            )}
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

export const TransporterMetricCardSkeleton: React.FC<{ isFirst?: boolean; isLast?: boolean }> = ({
  isFirst = false,
  isLast = false,
}) => (
  <View
    style={[
      styles.cardContainer,
      styles.skeletonCard,
      {
        marginLeft: isFirst ? ms(16) : 0,
        marginRight: isLast ? ms(16) : ms(10),
      },
    ]}
  >
    <View style={styles.topRow}>
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonIcon} />
    </View>
    <View style={styles.skeletonValue} />
  </View>
);

export default TransporterMetricCard;

const styles = StyleSheet.create({
  cardContainer: {
    width: ms(150),
    minWidth: ms(140),
    height: mvs(108),
    borderRadius: ms(14),
    borderWidth: 1,
    padding: ms(12),
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: ms(6),
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(3),
    flexWrap: 'nowrap',
  },
  cardTitle: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
    lineHeight: rf(16),
  },
  iconCircleBadge: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: ms(4),
  },
  metricValue: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(19),
    color: '#0F172A',
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(2),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(2),
    borderRadius: ms(8),
  },
  positiveBadge: {
    backgroundColor: '#DCFCE7',
  },
  negativeBadge: {
    backgroundColor: '#FEE2E2',
  },
  positiveBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#15803D',
  },
  negativeBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#DC2626',
  },
  skeletonCard: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  skeletonTitle: {
    width: ms(65),
    height: mvs(14),
    borderRadius: ms(4),
    backgroundColor: '#CBD5E1',
  },
  skeletonIcon: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#E2E8F0',
  },
  skeletonValue: {
    width: ms(80),
    height: mvs(22),
    borderRadius: ms(4),
    backgroundColor: '#CBD5E1',
  },
});
