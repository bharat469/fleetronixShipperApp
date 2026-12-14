import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  DriverBadgeIcon,
  BuildingShipperIcon,
  WeightIcon,
  WarningTriangleIcon,
  PhoneIcon,
  StarIcon,
  PdfIcon,
  DocumentIcon,
} from '../../helpers';
import {
  CompletedShipmentViewModel,
  PODAttachment,
} from '../../api/types/shipments';

export interface CompletedShipmentCardProps {
  shipment: CompletedShipmentViewModel;
  onOpenDoc: (shipment: CompletedShipmentViewModel, docIndex: number) => void;
  onOpenGallery: (shipment: CompletedShipmentViewModel) => void;
  onCall?: (phone?: string, name?: string) => void;
  onDocuments?: (shipment: CompletedShipmentViewModel) => void;
  onReport?: (shipment: CompletedShipmentViewModel) => void;
  onFeedback?: (shipment: CompletedShipmentViewModel) => void;
  /** Hide the Proof of Delivery section (transporter Completed card per web/Figma) */
  showProofOfDelivery?: boolean;
  /** Hide the Feedback button / rating pill (transporter Completed card per web/Figma) */
  showFeedback?: boolean;
  /** Show the Documents action button (default true) */
  showDocuments?: boolean;
}

export const CompletedShipmentCard: React.FC<CompletedShipmentCardProps> = ({
  shipment,
  onOpenDoc,
  onOpenGallery,
  onCall,
  onDocuments,
  onReport,
  onFeedback,
  showProofOfDelivery = true,
  showFeedback = true,
  showDocuments = true,
}) => {
  const isDelayed = shipment.isDelayed;
  const statusLabel = shipment.status || 'Delivered';

  // Driver Call action
  const handleCallDriver = () => {
    if (onCall) {
      onCall(shipment.driver.phone, shipment.driver.name);
      return;
    }
    const phone = shipment.driver.phone;
    if (
      !phone ||
      phone.trim().length === 0 ||
      phone.includes('Not available')
    ) {
      Alert.alert(
        'Phone Unavailable',
        'No valid contact phone number is registered for this driver.',
      );
      return;
    }
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert(
        'Call Failed',
        'Unable to launch phone dialer on this device.',
      );
    });
  };

  const podList = shipment.podDocuments || [];
  const maxThumbnails = 2;
  const visibleThumbnails = podList.slice(0, maxThumbnails);
  const remainingCount = podList.length - maxThumbnails;

  return (
    <View style={styles.cardContainer}>
      {/* 1. Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.lrNumber}>{shipment.lrNumber}</Text>
          {shipment.category ? (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {shipment.category}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.headerRight}>
          <View
            style={[
              styles.statusBadge,
              isDelayed
                ? styles.statusBadgeDelayed
                : styles.statusBadgeDelivered,
            ]}
          >
            <WarningTriangleIcon
              width={ms(12)}
              height={mvs(12)}
              color={isDelayed ? '#DC2626' : '#10B981'}
            />
            <Text
              style={[
                styles.statusText,
                isDelayed
                  ? styles.statusTextDelayed
                  : styles.statusTextDelivered,
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Subtitle Row (Route and Status Message) */}
      <View style={styles.subtitleRow}>
        <Text style={styles.routeSubtitle} numberOfLines={1}>
          {shipment.routeSubtitle ||
            `${shipment.source} → ${shipment.destination}`}
        </Text>
        {shipment.delayText ? (
          <Text style={styles.delayText}>{shipment.delayText}</Text>
        ) : shipment.deliveryStatusText ? (
          <Text style={styles.deliveryStatusText}>
            {shipment.deliveryStatusText}
          </Text>
        ) : null}
      </View>

      {/* 2. Vertical Route Timeline */}
      <View style={styles.verticalTimelineContainer}>
        {/* Origin */}
        <View style={styles.timelineRow}>
          <View style={styles.verticalLineColumn}>
            <View style={styles.timelineDotRed} />
            <View style={styles.verticalConnectingLine} />
          </View>
          <View style={styles.timelineCityInfo}>
            <Text style={styles.timelineCityName}>{shipment.source}</Text>
            {shipment.pickupDateTime ? (
              <Text style={styles.timelineCityDate}>
                {shipment.pickupDateTime}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Destination */}
        <View style={styles.timelineRow}>
          <View style={styles.verticalLineColumn}>
            <View style={styles.timelineDotRed} />
          </View>
          <View style={styles.timelineCityInfo}>
            <Text style={styles.timelineCityName}>{shipment.destination}</Text>
            {shipment.deliveryDateTime ? (
              <Text style={styles.timelineCityDate}>
                {shipment.deliveryDateTime}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* 3. Details Grid (2 Columns) */}
      <View style={styles.detailsGrid}>
        {/* Left Column: Vehicle & Shipper */}
        <View style={styles.gridColumn}>
          {/* Vehicle Details */}
          <View style={styles.gridSection}>
            <View style={styles.sectionHeaderRow}>
              <TruckIcon width={ms(13)} height={mvs(13)} color="#64748B" />
              <Text style={styles.sectionHeaderTitle}>VEHICLE DETAILS</Text>
            </View>
            <Text style={styles.gridFieldValue}>
              <Text style={styles.gridFieldKey}>No: </Text>
              <Text style={styles.gridBoldValue}>
                {shipment.vehicle.number}{' '}
              </Text>
              {shipment.vehicle.additionalCount !== undefined &&
              shipment.vehicle.additionalCount > 0 ? (
                <Text style={styles.redCountBadge}>
                  +{shipment.vehicle.additionalCount}
                </Text>
              ) : null}
            </Text>
            <Text style={styles.gridFieldValue}>
              <Text style={styles.gridFieldKey}>Type: </Text>
              <Text style={styles.gridBoldValue}>
                {shipment.vehicle.fleetType}
              </Text>
            </Text>
          </View>

          {/* Shipper Details */}
          <View style={styles.gridSection}>
            <View style={styles.sectionHeaderRow}>
              <BuildingShipperIcon
                width={ms(13)}
                height={mvs(13)}
                color="#64748B"
              />
              <Text style={styles.sectionHeaderTitle}>SHIPPER DETAILS</Text>
            </View>
            <Text style={styles.gridFieldValue} numberOfLines={1}>
              <Text style={styles.gridFieldKey}>Co: </Text>
              <Text style={styles.gridBoldValue}>
                {shipment.shipper.company}
              </Text>
            </Text>
            {shipment.shipper.contactName ? (
              <Text style={styles.gridFieldValue} numberOfLines={1}>
                <Text style={styles.gridFieldKey}>Shipper: </Text>
                <Text style={styles.gridBoldValue}>
                  {shipment.shipper.contactName}
                </Text>
              </Text>
            ) : null}
          </View>
        </View>

        {/* Right Column: Driver & Load */}
        <View style={styles.gridColumn}>
          {/* Driver Details */}
          <View style={styles.gridSection}>
            <View style={styles.sectionHeaderRow}>
              <DriverBadgeIcon
                width={ms(13)}
                height={mvs(13)}
                color="#64748B"
              />
              <Text style={styles.sectionHeaderTitle}>DRIVER DETAILS</Text>
            </View>
            <Text style={styles.gridFieldValue} numberOfLines={1}>
              <Text style={styles.gridFieldKey}>Name: </Text>
              <Text style={styles.gridBoldValue}>{shipment.driver.name}</Text>
            </Text>
            {shipment.driver.phone ? (
              <Text style={styles.gridFieldValue}>
                <Text style={styles.gridBoldValue}>
                  {shipment.driver.phone}
                </Text>
              </Text>
            ) : null}
          </View>

          {/* Load Details */}
          <View style={styles.gridSection}>
            <View style={styles.sectionHeaderRow}>
              <WeightIcon width={ms(13)} height={mvs(13)} color="#64748B" />
              <Text style={styles.sectionHeaderTitle}>LOAD DETAILS</Text>
            </View>
            <Text style={styles.gridFieldValue} numberOfLines={1}>
              <Text style={styles.gridFieldKey}>Material: </Text>
              <Text style={styles.gridBoldValue}>{shipment.load.material}</Text>
            </Text>
            <Text style={styles.gridFieldValue}>
              <Text style={styles.gridFieldKey}>Load: </Text>
              <Text style={styles.gridBoldValue}>
                {shipment.load.totalLoad}
              </Text>
            </Text>
          </View>
        </View>
      </View>

      {/* 4. PROOF OF DELIVERY Section */}
      {showProofOfDelivery ? (
        <View style={styles.podSection} testID="completed-pod-section">
          <Text style={styles.podSectionTitle}>PROOF OF DELIVERY</Text>

          {shipment.hasPodUploaded ? (
            /* Available Thumbnails Row */
            <View style={styles.podThumbnailsRow}>
              {visibleThumbnails.map((doc, idx) => (
                <TouchableOpacity
                  key={doc.id || `pod-thumb-${idx}`}
                  style={styles.podThumbnailCard}
                  activeOpacity={0.8}
                  onPress={() => onOpenDoc(shipment, idx)}
                >
                  {doc.isImage ? (
                    <Image
                      source={{ uri: doc.url }}
                      style={styles.podThumbnailImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.podThumbnailPlaceholder}>
                      {doc.isPdf ? (
                        <PdfIcon
                          width={ms(22)}
                          height={mvs(22)}
                          color="#DC2626"
                        />
                      ) : (
                        <DocumentIcon
                          width={ms(22)}
                          height={mvs(22)}
                          color="#64748B"
                        />
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              ))}

              {remainingCount > 0 ? (
                /* +N Tile */
                <TouchableOpacity
                  style={styles.podMoreTile}
                  activeOpacity={0.8}
                  onPress={() => onOpenGallery(shipment)}
                >
                  <Text style={styles.podMoreTileText}>+{remainingCount}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            /* POD Pending State */
            <View style={styles.podPendingBox}>
              <Text style={styles.podPendingText}>POD Pending - no upload</Text>
            </View>
          )}
        </View>
      ) : null}

      {/* 5. Action Buttons (3-column row) */}
      <View style={styles.actionsRow}>
        {/* Call Driver */}
        <TouchableOpacity
          style={styles.actionBtnWhite}
          activeOpacity={0.7}
          onPress={handleCallDriver}
        >
          <PhoneIcon width={ms(14)} height={mvs(14)} color="#0F172A" />
          <Text style={styles.actionBtnTextDark}>Call</Text>
        </TouchableOpacity>

        {/* Documents */}
        {showDocuments ? (
          <TouchableOpacity
            style={styles.actionBtnWhite}
            activeOpacity={0.7}
            onPress={() => onDocuments?.(shipment)}
          >
            <DocumentIcon width={ms(14)} height={mvs(14)} color="#0F172A" />
            <Text style={styles.actionBtnTextDark}>Documents</Text>
          </TouchableOpacity>
        ) : null}

        {/* Feedback / Rating Pill */}
        {!showFeedback ? null : shipment.rating ? (
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingBadgeText}>
              {shipment.rating.toFixed(1)}
            </Text>
            <StarIcon width={ms(13)} height={mvs(13)} color="#F59E0B" />
          </View>
        ) : (
          <TouchableOpacity
            style={styles.actionBtnRed}
            activeOpacity={0.8}
            onPress={() => onFeedback?.(shipment)}
          >
            <StarIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
            <Text style={styles.actionBtnTextWhite}>Feedback</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default CompletedShipmentCard;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(14),
    marginBottom: mvs(14),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    flex: 1,
  },
  lrNumber: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(6),
  },
  categoryText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#475569',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  statusBadgeDelayed: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  statusBadgeDelivered: {
    backgroundColor: '#ECFDF5',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
  },
  statusTextDelayed: {
    color: '#DC2626',
  },
  statusTextDelivered: {
    color: '#10B981',
  },
  subtitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(4),
    marginBottom: mvs(12),
  },
  routeSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#475569',
    flex: 1,
  },
  delayText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#DC2626',
  },
  deliveryStatusText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  verticalTimelineContainer: {
    marginBottom: mvs(14),
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  verticalLineColumn: {
    alignItems: 'center',
    width: ms(16),
    marginRight: ms(8),
  },
  timelineDotRed: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
    marginTop: mvs(4),
  },
  verticalConnectingLine: {
    width: 2,
    height: mvs(22),
    backgroundColor: '#DC2626',
    marginVertical: mvs(2),
  },
  timelineCityInfo: {
    flex: 1,
  },
  timelineCityName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  timelineCityDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: ms(14),
    marginBottom: mvs(14),
  },
  gridColumn: {
    flex: 1,
    gap: mvs(10),
  },
  gridSection: {},
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    marginBottom: mvs(4),
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#64748B',
    letterSpacing: 0.5,
  },
  gridFieldValue: {
    fontSize: rf(11.5),
    lineHeight: mvs(16),
  },
  gridFieldKey: {
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  gridBoldValue: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  redCountBadge: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#DC2626',
  },
  podSection: {
    marginBottom: mvs(14),
  },
  podSectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: mvs(8),
  },
  podThumbnailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  podThumbnailCard: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(8),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
  },
  podThumbnailImg: {
    width: '100%',
    height: '100%',
  },
  podThumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  podMoreTile: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(8),
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  podMoreTileText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#FFFFFF',
  },
  podPendingBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: mvs(10),
    paddingHorizontal: ms(12),
  },
  podPendingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: ms(8),
  },
  actionBtnWhite: {
    flex: 1,
    height: mvs(36),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(5),
  },
  actionBtnTextDark: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  actionBtnRed: {
    flex: 1,
    height: mvs(36),
    backgroundColor: '#DC2626',
    borderRadius: ms(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(5),
  },
  actionBtnTextWhite: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#FFFFFF',
  },
  ratingBadge: {
    flex: 1,
    height: mvs(36),
    backgroundColor: '#FEFCE8',
    borderWidth: 1,
    borderColor: '#FEF08A',
    borderRadius: ms(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(4),
  },
  ratingBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#B45309',
  },
});
