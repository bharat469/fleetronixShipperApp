import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
} from '../../helpers';
import { PaymentCardViewModel } from '../../api/types/payments';

export interface PaymentCardProps {
  payment: PaymentCardViewModel;
  onPress?: (payment: PaymentCardViewModel) => void;
  /** Transporter: approve a payment the shipper has initiated (shown only for initiated payments) */
  onApprove?: (payment: PaymentCardViewModel) => void;
  isApproving?: boolean;
}

/** A shipper-initiated payment awaiting the transporter: status "initiated" with an amount set */
export const isAwaitingTransporterApproval = (payment: PaymentCardViewModel): boolean =>
  String(payment.raw?.status || '').toLowerCase() === 'initiated' && payment.amount > 0;

export const PaymentCard: React.FC<PaymentCardProps> = ({
  payment,
  onPress,
  onApprove,
  isApproving = false,
}) => {
  const showApprove = Boolean(onApprove) && isAwaitingTransporterApproval(payment);
  const isCompleted = payment.isCompleted;
  const isPending = payment.statusType === 'pending';
  const isFailed = payment.statusType === 'failed';

  const badgeBg = isCompleted
    ? '#DCFCE7'
    : isPending
    ? '#FEF3C7'
    : isFailed
    ? '#FEE2E2'
    : '#F1F5F9';

  const badgeTextColor = isCompleted
    ? '#15803D'
    : isPending
    ? '#B45309'
    : isFailed
    ? '#B91C1C'
    : '#475569';

  const dotColor = isCompleted
    ? '#16A34A'
    : isPending
    ? '#D97706'
    : isFailed
    ? '#DC2626'
    : '#64748B';

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={onPress ? 0.85 : 1}
      onPress={() => onPress?.(payment)}
      disabled={!onPress}
    >
      {/* 1. Top Row: Load ID Badge on Left, Status Badge on Right */}
      <View style={styles.topRow}>
        <View style={styles.loadIdBadge}>
          <Text style={styles.loadIdText} numberOfLines={1}>
            {payment.loadNumber}
          </Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
          <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
          <Text style={[styles.statusText, { color: badgeTextColor }]}>
            {payment.status}
          </Text>
        </View>
      </View>

      {/* 2. Middle Row: Amount Paid on Left, Payment Mode on Right */}
      <View style={styles.middleRow}>
        <View style={styles.amountCol}>
          <Text style={styles.fieldLabel}>Amount Paid</Text>
          <Text style={styles.amountValue} numberOfLines={1}>
            {payment.formattedAmount}
          </Text>
        </View>

        <View style={styles.modeCol}>
          <Text style={[styles.fieldLabel, styles.alignRight]}>Payment Mode</Text>
          <Text style={[styles.modeValue, styles.alignRight]} numberOfLines={1}>
            {payment.paymentMode}
          </Text>
        </View>
      </View>

      {/* 3. Subtle Horizontal Divider */}
      <View style={styles.divider} />

      {/* 4. Bottom Row: Shipper on Left, Org on Right */}
      <View style={styles.bottomRow}>
        <View style={styles.shipperCol}>
          <Text style={styles.bottomLabel} numberOfLines={1}>
            Shipper:{' '}
            <Text style={styles.bottomValue}>{payment.shipperName}</Text>
          </Text>
        </View>

        <View style={styles.orgCol}>
          <Text style={[styles.bottomLabel, styles.alignRight]} numberOfLines={1}>
            Org:{' '}
            <Text style={styles.bottomValue}>{payment.organizationName}</Text>
          </Text>
        </View>
      </View>

      {/* 5. Approve a shipper-initiated payment (transporter) */}
      {showApprove ? (
        <TouchableOpacity
          style={[styles.approveBtn, isApproving && styles.approveBtnDisabled]}
          activeOpacity={0.85}
          disabled={isApproving}
          onPress={() => onApprove?.(payment)}
          testID={`payment-approve-${payment.id}`}
          accessibilityLabel="Approve payment"
        >
          {isApproving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.approveBtnText}>Approve Payment</Text>
          )}
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
};

export default PaymentCard;

const styles = StyleSheet.create({
  approveBtn: {
    marginTop: mvs(12),
    height: mvs(40),
    borderRadius: ms(8),
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtnDisabled: {
    opacity: 0.6,
  },
  approveBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(14),
    marginBottom: mvs(12),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  loadIdBadge: {
    backgroundColor: '#F1F5F9',
    borderRadius: ms(6),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
  },
  loadIdText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#334155',
    letterSpacing: 0.2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: ms(14),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3.5),
    gap: ms(5),
  },
  statusDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
  },
  statusText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
  },
  middleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  amountCol: {
    flex: 1,
    paddingRight: ms(8),
  },
  modeCol: {
    flex: 1,
    paddingLeft: ms(8),
    alignItems: 'flex-end',
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
    marginBottom: mvs(3),
  },
  amountValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  modeValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  alignRight: {
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: mvs(10),
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shipperCol: {
    flex: 1,
    marginRight: ms(8),
  },
  orgCol: {
    flex: 1,
    marginLeft: ms(8),
  },
  bottomLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  bottomValue: {
    fontFamily: FontFamily.medium,
    color: '#1E293B',
  },
});
