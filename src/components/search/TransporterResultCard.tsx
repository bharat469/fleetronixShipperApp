import React, { memo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import { StarIcon, TruckIcon, BoxPackageIcon, GlobeIcon, LayersIcon } from '../../helpers/svgs';
import { DriverSearchResultItem } from '../../types/driverSearch';

const TRUCKS_IMAGE = require('../../assets/images/no_quotes_trucks.png');

export type QuoteRequestState = 'idle' | 'sending' | 'sent';

export interface TransporterResultCardProps {
  item: DriverSearchResultItem;
  quoteState?: QuoteRequestState;
  onSendQuote?: (transporter: DriverSearchResultItem) => void;
}

const firstDefined = (...values: any[]) =>
  values.find((v) => v !== undefined && v !== null && String(v).trim() !== '');

/** Arrays or comma strings → "a, b, c"; objects use their name/label */
const toListText = (value: any): string | undefined => {
  if (!value) return undefined;
  const list = Array.isArray(value)
    ? value.map((v) => (typeof v === 'string' ? v : v?.name || v?.label || v?.state)).filter(Boolean)
    : String(value).split(',').map((v) => v.trim()).filter(Boolean);
  return list.length > 0 ? list.join(', ') : undefined;
};

/** Field names vary by backend version, so read every known alias; missing → row hidden */
export const mapTransporterResult = (item: DriverSearchResultItem) => {
  const rating = Number(
    firstDefined(item.rating, item.average_rating, item.transporter_rating?.average)
  );
  return {
    id: String(firstDefined(item.transporter_id, item.id, item._id) ?? ''),
    name: String(
      firstDefined(
        item.company_name,
        item.transporter_company_name,
        item.transporter_name,
        item.full_name,
        item.name
      ) ?? 'Transporter'
    ),
    rating: Number.isFinite(rating) && rating > 0 ? rating : undefined,
    shipmentsDone: firstDefined(
      item.shipments_done,
      item.shipment_done,
      item.total_shipments,
      item.completed_shipments
    ),
    fleets: firstDefined(item.total_fleets, item.fleet_count, item.fleets_count, item.no_of_fleets),
    capacity: firstDefined(item.total_capacity, item.fleet_capacity, item.capacity),
    states: toListText(
      firstDefined(item.operating_states, item.operates_in, item.service_states, item.states)
    ),
    materials: toListText(
      firstDefined(item.material_types, item.materials, item.type_of_materials, item.types_of_material)
    ),
  };
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ icon, children }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIcon}>{icon}</View>
    <View style={styles.detailContent}>{children}</View>
  </View>
);

/** Expands long text (states/materials) in place instead of truncating it forever */
const ExpandableText: React.FC<{ text: string; lines: number }> = ({ text, lines }) => {
  const [expanded, setExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  return (
    <>
      <Text
        style={styles.detailText}
        numberOfLines={expanded ? undefined : lines}
        onTextLayout={(e) => {
          if (!expanded) setIsTruncated(e.nativeEvent.lines.length > lines);
        }}
      >
        {text}
      </Text>
      {isTruncated || expanded ? (
        <TouchableOpacity
          onPress={() => setExpanded((prev) => !prev)}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Text style={styles.moreText}>{expanded ? 'Show less' : 'Show more'}</Text>
        </TouchableOpacity>
      ) : null}
    </>
  );
};

const TransporterResultCardComponent: React.FC<TransporterResultCardProps> = ({
  item,
  quoteState = 'idle',
  onSendQuote,
}) => {
  const t = mapTransporterResult(item);
  const isSent = quoteState === 'sent';
  const isSending = quoteState === 'sending';
  const hasDetails = Boolean(
    t.fleets !== undefined || t.capacity !== undefined || t.states || t.materials
  );

  return (
    <View style={styles.card} testID={`transporter-card-${t.id}`}>
      {/* Header: company, shipments done, rating */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.companyName} numberOfLines={2}>
            {t.name}
          </Text>
          {t.shipmentsDone !== undefined ? (
            <View style={styles.shipmentsRow}>
              <Text style={styles.shipmentsCount}>{t.shipmentsDone}</Text>
              <Text style={styles.shipmentsLabel}>shipment done</Text>
            </View>
          ) : null}
        </View>
        {t.rating !== undefined ? (
          <View style={styles.ratingRow}>
            <Text style={styles.ratingText}>{t.rating.toFixed(2)}</Text>
            <StarIcon width={ms(15)} height={ms(15)} color="#F59E0B" />
          </View>
        ) : null}
      </View>

      {/* Details panel */}
      {hasDetails ? (
        <View style={styles.detailsPanel}>
          {t.fleets !== undefined ? (
            <DetailRow icon={<TruckIcon width={ms(16)} height={ms(16)} color="#0F172A" />}>
              <Text style={styles.detailText}>
                <Text style={styles.detailValue}>{t.fleets}</Text>  Fleets
              </Text>
            </DetailRow>
          ) : null}
          {t.capacity !== undefined ? (
            <DetailRow icon={<BoxPackageIcon width={ms(16)} height={ms(16)} color="#0F172A" />}>
              <Text style={styles.detailText}>
                <Text style={styles.detailValue}>{t.capacity}</Text>  capacity
              </Text>
            </DetailRow>
          ) : null}
          {t.states ? (
            <DetailRow icon={<GlobeIcon width={ms(16)} height={ms(16)} color="#0F172A" />}>
              <ExpandableText text={t.states} lines={3} />
            </DetailRow>
          ) : null}
          {t.materials ? (
            <DetailRow icon={<LayersIcon width={ms(16)} height={ms(16)} color="#0F172A" />}>
              <ExpandableText text={t.materials} lines={1} />
            </DetailRow>
          ) : null}
        </View>
      ) : null}

      <Image source={TRUCKS_IMAGE} style={styles.trucksImage} resizeMode="contain" />

      {/* Send Quote → Request Sent */}
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={isSent || isSending || !onSendQuote}
        onPress={() => onSendQuote?.(item)}
        style={[styles.quoteBtn, isSent && styles.quoteBtnSent]}
        testID={`transporter-send-quote-${t.id}`}
        accessibilityRole="button"
        accessibilityLabel={isSent ? 'Request Sent' : 'Send Quote'}
      >
        {isSending ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.quoteBtnText}>{isSent ? 'Request Sent' : 'Send Quote'}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

export const TransporterResultCard = memo(TransporterResultCardComponent);

export default TransporterResultCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(14),
    marginBottom: mvs(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1.5,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(10),
  },
  headerLeft: {
    flex: 1,
    marginRight: ms(10),
  },
  companyName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  shipmentsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: mvs(2),
    gap: ms(3),
  },
  shipmentsCount: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
  },
  shipmentsLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#334155',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(3),
  },
  ratingText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  detailsPanel: {
    backgroundColor: '#F5F5F5',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(10),
    gap: mvs(10),
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(10),
  },
  detailIcon: {
    width: ms(18),
    alignItems: 'center',
    paddingTop: mvs(2),
  },
  detailContent: {
    flex: 1,
  },
  detailText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#1E293B',
    lineHeight: mvs(19),
  },
  detailValue: {
    fontFamily: FontFamily.medium,
    color: '#0F172A',
  },
  moreText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#DC2626',
    marginTop: mvs(2),
  },
  trucksImage: {
    width: '100%',
    height: mvs(80),
    marginVertical: mvs(12),
  },
  quoteBtn: {
    height: mvs(46),
    borderRadius: ms(23),
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBtnSent: {
    backgroundColor: '#E07A72',
  },
  quoteBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#FFFFFF',
  },
});
