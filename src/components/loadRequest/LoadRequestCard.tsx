import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, ms, mvs, rf, Radius } from '../../helpers';
import { LoadRequest } from '../../types/loadRequest';
import RequestStatusBadge from './RequestStatusBadge';
import RouteIndicator from './RouteIndicator';
import RequestInfoChip from './RequestInfoChip';
import QuoteForm from './QuoteForm';

interface LoadRequestCardProps {
  item: LoadRequest;
  onSendQuote?: (requestId: string, remark: string, price: string) => void;
}

export const LoadRequestCard: React.FC<LoadRequestCardProps> = ({ item, onSendQuote }) => {
  return (
    <View style={styles.cardContainer}>
      {/* Top Header Row: Avatar, Name, ID, Status Badge */}
      <View style={styles.headerRow}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarInitials}>{item.initials}</Text>
        </View>

        <View style={styles.shipperMeta}>
          <Text style={styles.shipperName}>{item.shipperName}</Text>
          <Text style={styles.requestId}>{item.id}</Text>
        </View>

        <RequestStatusBadge status={item.status} />
      </View>

      {/* Route & Distance Indicator */}
      <RouteIndicator
        origin={item.origin}
        originDate={item.originDate}
        destination={item.destination}
        destinationDate={item.destinationDate}
        distance={item.distance}
      />

      {/* Info Tags / Chips */}
      <View style={styles.chipsContainer}>
        {item.tags.map((tag, index) => (
          <RequestInfoChip key={`${tag.label}-${index}`} tag={tag} />
        ))}
      </View>

      {/* Quote Form or Approx Estimate Section */}
      {item.allowQuote ? (
        <QuoteForm
          onSendQuote={(remark, price) => {
            if (onSendQuote) {
              onSendQuote(item.id, remark, price);
            }
          }}
        />
      ) : item.approximateEstimate !== undefined ? (
        <View style={styles.estimateContainer}>
          <View style={styles.estimateDivider} />
          <View style={styles.estimateRow}>
            <Text style={styles.estimateLabel}>APPROX ESTIMATE</Text>
            <Text style={styles.estimateValue}>Rs. {item.approximateEstimate}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

export default LoadRequestCard;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    backgroundColor: '#EAECEF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  avatarInitials: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#5F6365',
  },
  shipperMeta: {
    flex: 1,
  },
  shipperName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#151B2B',
  },
  requestId: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#697386',
    marginTop: mvs(1),
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginVertical: mvs(4),
  },
  estimateContainer: {
    marginTop: mvs(12),
  },
  estimateDivider: {
    height: 1,
    backgroundColor: '#F0F1F4',
    marginBottom: mvs(12),
  },
  estimateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  estimateLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#7E8B99',
    letterSpacing: 0.5,
  },
  estimateValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#151B2B',
  },
});
