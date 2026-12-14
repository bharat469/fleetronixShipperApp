import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import {
  FontFamily,
  ms,
  mvs,
  rf,
} from '../../helpers';
import {
  ShipperPaymentSummaryViewModel,
  formatShortCurrency,
} from '../../services/shipperDashboardMapper';

interface PaymentsSectionProps {
  paymentSummary?: ShipperPaymentSummaryViewModel;
  isLoading?: boolean;
  /** Legend label for the settled amount; transporters receive rather than pay */
  paidLabel?: string;
}

// Dynamic Donut Chart using React Native SVG
const DynamicPaymentDonut: React.FC<{
  totalAmount: number;
  paidPercentage: number;
  hasData: boolean;
}> = ({ totalAmount, paidPercentage, hasData }) => {
  const size = ms(114);
  const strokeWidth = ms(16);
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Safe percentage between 0 and 100
  const validPercentage = isNaN(paidPercentage) ? 0 : Math.min(100, Math.max(0, paidPercentage));
  const paidDash = (validPercentage / 100) * circumference;

  const shortTotal = formatShortCurrency(totalAmount);

  return (
    <View style={styles.donutWrapper}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {/* Base Pending Ring (Light Blue) or Neutral Ring if empty */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={hasData ? '#60A5FA' : '#E2E8F0'}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Paid Segment Ring (Primary Blue) */}
          {hasData && validPercentage > 0 ? (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke="#2563EB"
              strokeWidth={strokeWidth}
              strokeDasharray={`${paidDash} ${circumference}`}
              strokeLinecap="round"
              fill="transparent"
            />
          ) : null}
        </G>
        <SvgText
          x={center}
          y={center - mvs(6)}
          textAnchor="middle"
          fontSize={rf(9)}
          fontFamily={FontFamily.bold}
          fill="#94A3B8"
          letterSpacing={0.5}
        >
          TOTAL
        </SvgText>
        <SvgText
          x={center}
          y={center + mvs(11)}
          textAnchor="middle"
          fontSize={rf(14.5)}
          fontFamily={FontFamily.bold}
          fill="#0F172A"
        >
          {hasData ? shortTotal : '₹0'}
        </SvgText>
      </Svg>
    </View>
  );
};

// Skeleton Placeholder for Payments Section
const PaymentsSkeleton: React.FC = () => (
  <View style={styles.paymentsRow}>
    <View style={styles.skeletonDonut} />
    <View style={styles.paymentsBreakdown}>
      <View style={styles.skeletonBreakdownRow} />
      <View style={styles.skeletonBreakdownRow} />
      <View style={styles.skeletonBreakdownRow} />
    </View>
  </View>
);

export const PaymentsSection: React.FC<PaymentsSectionProps> = ({
  paymentSummary,
  isLoading = false,
  paidLabel = 'Paid Amount',
}) => {
  const hasData = Boolean(paymentSummary?.hasPaymentData);

  return (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionHeaderTitle}>Payments</Text>

      <View style={styles.whiteCardContainer}>
        {isLoading ? (
          <PaymentsSkeleton />
        ) : hasData && paymentSummary ? (
          <View style={styles.paymentsRow}>
            {/* Left Donut Chart */}
            <DynamicPaymentDonut
              totalAmount={paymentSummary.totalAmount}
              paidPercentage={paymentSummary.paidPercentage}
              hasData={hasData}
            />

            {/* Right Legend & Dynamic Breakdown */}
            <View style={styles.paymentsBreakdown}>
              {/* Paid Amount (shipper) / Received Amount (transporter) */}
              <View style={styles.paymentBreakdownRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#2563EB' }]} />
                  <Text style={styles.paymentLegendLabel}>{paidLabel}</Text>
                </View>
                <Text style={styles.paymentValueText}>
                  {paymentSummary.formattedReceivedAmount}
                </Text>
              </View>

              {/* Pending */}
              <View style={styles.paymentBreakdownRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#60A5FA' }]} />
                  <Text style={styles.paymentLegendLabel}>Pending</Text>
                </View>
                <Text style={styles.paymentValueText}>
                  {paymentSummary.formattedPendingAmount}
                </Text>
              </View>

              {/* Total */}
              <View style={[styles.paymentBreakdownRow, styles.totalRow]}>
                <Text style={styles.paymentTotalLabel}>Total</Text>
                <Text style={styles.paymentValueText}>
                  {paymentSummary.formattedTotalAmount}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No payment data available</Text>
            <Text style={styles.emptySubtitle}>Payment transactions and settlements will appear here once processed.</Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default PaymentsSection;

const styles = StyleSheet.create({
  sectionContainer: {
    marginTop: mvs(18),
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    marginBottom: mvs(10),
  },
  whiteCardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  paymentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(4),
  },
  donutWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentsBreakdown: {
    flex: 1,
    marginLeft: ms(20),
    gap: mvs(8),
  },
  paymentBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalRow: {
    marginTop: mvs(4),
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
    paddingTop: mvs(6),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  legendDot: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
  },
  paymentLegendLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  paymentTotalLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#334155',
  },
  paymentValueText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },

  /* Empty State */
  emptyContainer: {
    paddingVertical: mvs(24),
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

  /* Skeleton */
  skeletonDonut: {
    width: ms(114),
    height: ms(114),
    borderRadius: ms(57),
    backgroundColor: '#F1F5F9',
  },
  skeletonBreakdownRow: {
    height: mvs(16),
    borderRadius: ms(4),
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
});
