import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  PinIcon,
  DocumentIcon,
  PdfIcon,
  WarningTriangleIcon,
  CompassTrackingIcon,
  PlanHandoverIcon,
  DriverBadgeIcon,
  BuildingShipperIcon,
  WeightIcon,
  NavigationOriginIcon,
  StorefrontIcon,
} from '../../helpers';
import {
  ActiveShipmentCardViewModel,
  PODAttachment,
} from '../../api/types/shipments';
import { isCoordinateOrGarbageLocation } from '../../services/activeShipmentsMapper';
import { useReverseGeocode } from '../../services/geocodingService';
import { extractShipmentCoordinates } from '../../services/getShipmentProgress';
import { useUserRole } from '../../hooks/user/useUserRole';

export interface ShipmentCardProps {
  shipment: ActiveShipmentCardViewModel;
  onLiveTracking?: (shipment: ActiveShipmentCardViewModel) => void;
  onReportBreakdown?: (shipment: ActiveShipmentCardViewModel) => void;
  onPlanHandover?: (shipment: ActiveShipmentCardViewModel) => void;
  onDocuments?: (shipment: ActiveShipmentCardViewModel) => void;
  onOpenDoc?: (shipment: ActiveShipmentCardViewModel, docIndex: number) => void;
  onOpenGallery?: (shipment: ActiveShipmentCardViewModel) => void;
  /** Show the "Proof of Delivery & Documents" section (default true) */
  showProofOfDelivery?: boolean;
  /** Show the Documents action button (default true) */
  showDocuments?: boolean;
}

export const ShipmentCard: React.FC<ShipmentCardProps> = ({
  shipment,
  onLiveTracking,
  onReportBreakdown,
  onPlanHandover,
  onDocuments,
  onOpenDoc,
  onOpenGallery,
  showProofOfDelivery = true,
  showDocuments = true,
}) => {
  const role = useUserRole();
  const isShipper = role === 'shipper';
  const isSos = shipment.isSos;
  const statusLabel = shipment.status || 'In Transit';
  const progress =
    typeof shipment.progress === 'number' ? shipment.progress : 0;
  const hasLiveTripStarted = progress > 0;
  const progressPercent = Math.min(100, Math.max(0, progress * 100));
  const truckLeftPercent = Math.min(88, Math.max(0, progress * 100));

  const coords = extractShipmentCoordinates(shipment.raw || shipment);
  const geocodedLocation = useReverseGeocode(
    coords?.curLat,
    coords?.curLng,
    shipment.currentLocationText,
  );

  // Documents & Proof of Delivery mapping
  const docList: PODAttachment[] =
    shipment.podDocuments && shipment.podDocuments.length > 0
      ? shipment.podDocuments
      : shipment.documents && shipment.documents.length > 0
      ? shipment.documents
      : [];
  const hasDocsUploaded = Boolean(
    shipment.hasPodUploaded ||
      shipment.hasDocumentsUploaded ||
      docList.length > 0,
  );
  const visibleThumbnails = docList.slice(0, 2);
  const remainingCount = docList.length - 2;

  return (
    <View style={styles.cardContainer}>
      {/* 1. Header: LR Number + Category badge + Status badge + Last updated */}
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
              isSos ? styles.statusBadgeSos : styles.statusBadgeTransit,
            ]}
          >
            {isSos ? <View style={styles.sosDot} /> : null}
            <Text
              style={[
                styles.statusText,
                isSos ? styles.statusTextSos : styles.statusTextTransit,
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Subtitle: Route & Last Updated */}
      <View style={styles.subtitleRow}>
        <Text style={styles.routeSubtitle} numberOfLines={1}>
          {shipment.routeSubtitle ||
            `${shipment.source} → ${shipment.destination}`}
        </Text>
        {shipment.lastUpdatedText ? (
          <Text style={styles.lastUpdatedText}>{shipment.lastUpdatedText}</Text>
        ) : null}
      </View>

      {/* 2. Breakdown / SOS Warning Box (Conditionally Rendered) */}
      {isSos && shipment.sosDetails ? (
        <View style={styles.sosWarningBox}>
          <View style={styles.sosContentRow}>
            <View style={styles.sosIconWrapper}>
              <WarningTriangleIcon
                width={ms(18)}
                height={mvs(18)}
                color="#DC2626"
              />
            </View>
            <View style={styles.sosTextWrapper}>
              <Text style={styles.sosMessageText}>
                {shipment.sosDetails.message}
              </Text>
              {shipment.sosDetails.reportedTime ? (
                <Text style={styles.sosTimeText}>
                  {shipment.sosDetails.reportedTime}
                </Text>
              ) : null}
            </View>
          </View>

          {!isShipper && (
            <TouchableOpacity
              style={styles.sosHandoverBtn}
              activeOpacity={0.8}
              onPress={() => onPlanHandover?.(shipment)}
            >
              <PlanHandoverIcon
                width={ms(15)}
                height={mvs(15)}
                color="#DC2626"
              />
              <Text style={styles.sosHandoverBtnText}>
                Handover Fleet or Driver
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      {/* 3. Current Location Banner (Only if available) */}
      {(() => {
        const rawLoc = geocodedLocation || shipment.currentLocationText;
        const displayLocation = !isCoordinateOrGarbageLocation(rawLoc)
          ? rawLoc
          : shipment.checkpoint?.title ||
            (shipment.source &&
            shipment.destination &&
            shipment.source !== 'Route Pending' &&
            shipment.destination !== 'Route Pending'
              ? `En route (${shipment.source} → ${shipment.destination})`
              : shipment.source && shipment.source !== 'Route Pending'
              ? `Near ${shipment.source}`
              : 'In Transit');

        return displayLocation ? (
          <View style={styles.locationBanner}>
            <PinIcon width={ms(14)} height={mvs(14)} color="#0284C7" />
            <Text style={styles.locationBannerLabel}>
              Current Location :{' '}
              <Text style={styles.locationBannerCity}>{displayLocation}</Text>
            </Text>
          </View>
        ) : null;
      })()}

      {/* 4. Route Summary & Timeline */}
      <View
        style={[
          styles.routeSummaryContainer,
          shipment.checkpoint ? styles.routeSummaryWithCheckpoint : null,
        ]}
      >
        {/* Origin & Destination Labels */}
        <View style={styles.citiesRow}>
          <View style={styles.originCol}>
            <Text style={styles.cityName} numberOfLines={1}>
              {shipment.source}
            </Text>
            {shipment.originDetail?.dateTime ? (
              <Text style={styles.cityDate}>
                {shipment.originDetail.dateTime}
              </Text>
            ) : null}
            {shipment.originDetail?.startedTime ? (
              <Text style={styles.citySubDate}>
                {shipment.originDetail.startedTime}
              </Text>
            ) : null}
          </View>

          <View style={styles.destCol}>
            <Text
              style={[styles.cityName, styles.alignRight]}
              numberOfLines={1}
            >
              {shipment.destination}
            </Text>
            {shipment.destinationDetail?.dateTime ? (
              <Text style={[styles.cityDate, styles.alignRight]}>
                {shipment.destinationDetail.dateTime}
              </Text>
            ) : null}
            {shipment.destinationDetail?.eta ? (
              <Text style={[styles.citySubDate, styles.alignRight]}>
                {shipment.destinationDetail.eta}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Timeline Graphic */}
        <View style={styles.timelineGraphicWrapper}>
          {/* Base Track Line (Grey) */}
          <View style={styles.timelineBaseLine} />

          {/* Traveled / Active Progress Line (Red - only shown if trip has started) */}
          {hasLiveTripStarted ? (
            <View
              style={[
                styles.timelineProgressLine,
                { width: `${progressPercent}%` },
              ]}
            />
          ) : null}

          {/* Left Origin Marker */}
          <View style={styles.timelineOriginMarker}>
            <NavigationOriginIcon
              width={ms(12)}
              height={mvs(12)}
              color="#DC2626"
            />
          </View>

          {/* Optional Checkpoint Marker */}
          {shipment.checkpoint ? (
            <View style={styles.checkpointMarkerWrapper}>
              <View style={styles.checkpointMarkerCircle}>
                <StorefrontIcon
                  width={ms(12)}
                  height={mvs(12)}
                  color="#FFFFFF"
                />
              </View>
              <View style={styles.checkpointInfoCard}>
                {shipment.checkpoint.title ? (
                  <Text style={styles.checkpointTitleText} numberOfLines={1}>
                    {shipment.checkpoint.title}
                  </Text>
                ) : null}
                {shipment.checkpoint.dateTime ? (
                  <Text style={styles.checkpointDateText}>
                    {shipment.checkpoint.dateTime}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Moving Truck Marker (Sitting at initial state 0% if trip not started, or along path if started) */}
          <View
            style={[
              styles.timelineTruckMarker,
              { left: hasLiveTripStarted ? `${truckLeftPercent}%` : 0 },
            ]}
          >
            <TruckIcon width={ms(13)} height={mvs(13)} color="#FFFFFF" />
          </View>

          {/* Right Destination Marker */}
          <View style={styles.timelineDestMarker}>
            <PinIcon width={ms(12)} height={mvs(12)} color="#64748B" />
          </View>
        </View>
      </View>

      {/* 5. Shipment Information Panel */}
      <View style={styles.infoPanel}>
        {/* Section A: Vehicle Details */}
        <View style={styles.infoSection}>
          <View style={styles.infoSectionHeader}>
            <TruckIcon width={ms(14)} height={mvs(14)} color="#64748B" />
            <Text style={styles.sectionTitle}>Vehicle Details</Text>
            {shipment.vehicle.additionalCount !== undefined &&
            shipment.vehicle.additionalCount > 0 ? (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  +{shipment.vehicle.additionalCount}
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.infoSectionRow}>
            <Text style={styles.infoField}>
              <Text style={styles.infoLabel}>Number: </Text>
              <Text style={styles.infoValue}>{shipment.vehicle.number}</Text>
            </Text>
            <Text style={styles.infoField}>
              <Text style={styles.infoLabel}>Fleet Type: </Text>
              <Text style={styles.infoValue}>{shipment.vehicle.fleetType}</Text>
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        {/* Section B: Driver Details */}
        <View style={styles.infoSection}>
          <View style={styles.infoSectionHeader}>
            <DriverBadgeIcon width={ms(14)} height={mvs(14)} color="#64748B" />
            <Text style={styles.sectionTitle}>Driver Details</Text>
          </View>
          <View style={styles.infoSectionRow}>
            <Text style={styles.infoField}>
              <Text style={styles.infoLabel}>Name: </Text>
              <Text style={styles.infoValue}>{shipment.driver.name}</Text>
            </Text>
            {shipment.driver.phone ? (
              <Text style={styles.infoField}>
                <Text style={styles.infoLabel}>Phone: </Text>
                <Text style={styles.infoValue}>{shipment.driver.phone}</Text>
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.infoDivider} />

        {/* Section C: Shipper Details */}
        <View style={styles.infoSection}>
          <View style={styles.infoSectionHeader}>
            <BuildingShipperIcon
              width={ms(14)}
              height={mvs(14)}
              color="#64748B"
            />
            <Text style={styles.sectionTitle}>Shipper Details</Text>
          </View>
          <View style={styles.infoSectionRow}>
            <Text style={styles.infoField}>
              <Text style={styles.infoLabel}>Company: </Text>
              <Text style={styles.infoValue}>{shipment.shipper.company}</Text>
            </Text>
            {shipment.shipper.contactName ? (
              <Text style={styles.infoField}>
                <Text style={styles.infoLabel}>Shipper: </Text>
                <Text style={styles.infoValue}>
                  {shipment.shipper.contactName}
                </Text>
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.infoDivider} />

        {/* Section D: Load Details */}
        <View style={styles.infoSection}>
          <View style={styles.infoSectionHeader}>
            <WeightIcon width={ms(14)} height={mvs(14)} color="#64748B" />
            <Text style={styles.sectionTitle}>Load Details</Text>
          </View>
          <View style={styles.infoSectionRow}>
            <Text style={[styles.infoField, { flex: 1.2 }]} numberOfLines={1}>
              <Text style={styles.infoLabel}>Material: </Text>
              <Text style={styles.infoValue}>{shipment.load.material}</Text>
            </Text>
            <Text style={[styles.infoField, { flex: 0.8 }]}>
              <Text style={styles.infoLabel}>Total Load: </Text>
              <Text style={styles.infoValue}>{shipment.load.totalLoad}</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* 5.5 PROOF OF DELIVERY & DOCUMENTS Section */}
      {showProofOfDelivery ? (
        <View style={styles.podSection} testID="active-pod-section">
          <Text style={styles.podSectionTitle}>
            PROOF OF DELIVERY & DOCUMENTS
          </Text>

          {hasDocsUploaded ? (
            /* Available Thumbnails Row */
            <View style={styles.podThumbnailsRow}>
              {visibleThumbnails.map((doc, idx) => (
                <TouchableOpacity
                  key={doc.id || `active-doc-${idx}`}
                  style={styles.podThumbnailCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    onOpenDoc
                      ? onOpenDoc(shipment, idx)
                      : onDocuments?.(shipment)
                  }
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
                  onPress={() =>
                    onOpenGallery
                      ? onOpenGallery(shipment)
                      : onDocuments?.(shipment)
                  }
                >
                  <Text style={styles.podMoreTileText}>+{remainingCount}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            /* Pending Box */
            <View style={styles.podPendingBox}>
              <Text style={styles.podPendingText}>
                Documents Pending - in transit
              </Text>
            </View>
          )}
        </View>
      ) : null}

      {/* 5.6 PICKUP & DELIVERY CODES (Exclusively for Shipper Persona when returned by backend) */}
      {isShipper && (shipment.pickupCode || shipment.deliveryCode) ? (
        <View style={styles.securityCodesSection}>
          <Text style={styles.securityCodesSectionTitle}>
            VERIFICATION CODES
          </Text>
          <View style={styles.securityCodesRow}>
            {shipment.pickupCode ? (
              <View style={styles.securityCodeCard}>
                <Text style={styles.securityCodeLabel}>Pickup Code</Text>
                <View style={styles.securityCodeBadge}>
                  <Text style={styles.securityCodeValue}>
                    {shipment.pickupCode}
                  </Text>
                </View>
              </View>
            ) : null}

            {shipment.deliveryCode ? (
              <View style={styles.securityCodeCard}>
                <Text style={styles.securityCodeLabel}>Delivery Code</Text>
                <View style={styles.securityCodeBadge}>
                  <Text style={styles.securityCodeValue}>
                    {shipment.deliveryCode}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* 6. Shipment Actions */}
      <View style={styles.actionsGrid}>
        {isShipper ? (
          /* Shipper Persona: Only Live Tracking & Documents (Report Breakdown and Plan Handover completely hidden) */
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.7}
              onPress={() => onLiveTracking?.(shipment)}
            >
              <CompassTrackingIcon
                width={ms(16)}
                height={mvs(16)}
                color="#0F172A"
              />
              <Text style={styles.actionButtonText}>Live Tracking</Text>
            </TouchableOpacity>

            {showDocuments ? (
              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.7}
                onPress={() => onDocuments?.(shipment)}
              >
                <DocumentIcon width={ms(16)} height={mvs(16)} color="#0F172A" />
                <Text style={styles.actionButtonText}>Documents</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          /* Transporter Persona: Preserves Report Breakdown & Plan Handover */
          <>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.7}
                onPress={() => onLiveTracking?.(shipment)}
              >
                <CompassTrackingIcon
                  width={ms(16)}
                  height={mvs(16)}
                  color="#0F172A"
                />
                <Text style={styles.actionButtonText}>Live Tracking</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.7}
                onPress={() => onReportBreakdown?.(shipment)}
              >
                <WarningTriangleIcon
                  width={ms(16)}
                  height={mvs(16)}
                  color="#F59E0B"
                />
                <Text style={styles.actionButtonText}>Report Breakdown</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.7}
                onPress={() => onPlanHandover?.(shipment)}
              >
                <PlanHandoverIcon
                  width={ms(16)}
                  height={mvs(16)}
                  color="#0F172A"
                />
                <Text style={styles.actionButtonText}>Plan Handover</Text>
              </TouchableOpacity>

              {showDocuments ? (
                <TouchableOpacity
                  style={styles.actionButton}
                  activeOpacity={0.7}
                  onPress={() => onDocuments?.(shipment)}
                >
                  <DocumentIcon
                    width={ms(16)}
                    height={mvs(16)}
                    color="#0F172A"
                  />
                  <Text style={styles.actionButtonText}>Documents</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        )}
      </View>
    </View>
  );
};

export default ShipmentCard;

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
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  statusBadgeTransit: {
    backgroundColor: '#ECFDF5',
  },
  statusBadgeSos: {
    backgroundColor: '#FEF2F2',
  },
  sosDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#DC2626',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
  },
  statusTextTransit: {
    color: '#10B981',
  },
  statusTextSos: {
    color: '#DC2626',
  },
  subtitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(4),
    marginBottom: mvs(8),
  },
  routeSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#475569',
    flex: 1,
  },
  lastUpdatedText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#94A3B8',
  },
  sosWarningBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: ms(8),
    padding: ms(10),
    marginBottom: mvs(10),
  },
  sosContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(8),
  },
  sosIconWrapper: {
    marginTop: mvs(2),
  },
  sosTextWrapper: {
    flex: 1,
  },
  sosMessageText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#B91C1C',
    lineHeight: mvs(16),
  },
  sosTimeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#EF4444',
    marginTop: mvs(2),
  },
  sosHandoverBtn: {
    marginTop: mvs(8),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: ms(6),
    paddingVertical: mvs(7),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(6),
  },
  sosHandoverBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#DC2626',
  },
  locationBanner: {
    backgroundColor: '#F0F9FF',
    borderColor: '#E0F2FE',
    borderWidth: 1,
    borderRadius: ms(8),
    paddingVertical: mvs(7),
    paddingHorizontal: ms(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    marginBottom: mvs(12),
  },
  locationBannerLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  locationBannerCity: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  routeSummaryContainer: {
    marginBottom: mvs(14),
  },
  routeSummaryWithCheckpoint: {
    marginBottom: mvs(36),
  },
  citiesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(12),
  },
  originCol: {
    flex: 1,
  },
  destCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  cityName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  cityDate: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#475569',
    marginTop: mvs(2),
  },
  citySubDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#94A3B8',
    marginTop: mvs(1),
  },
  alignRight: {
    textAlign: 'right',
  },
  timelineGraphicWrapper: {
    position: 'relative',
    height: mvs(28),
    justifyContent: 'center',
    paddingHorizontal: ms(4),
  },
  timelineBaseLine: {
    position: 'absolute',
    left: ms(12),
    right: ms(12),
    height: 2,
    backgroundColor: '#E2E8F0',
  },
  timelineProgressLine: {
    position: 'absolute',
    left: ms(12),
    height: 2.5,
    backgroundColor: '#DC2626',
    zIndex: 1,
  },
  timelineOriginMarker: {
    position: 'absolute',
    left: 0,
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#FFF1F2',
    borderWidth: 2,
    borderColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  checkpointMarkerWrapper: {
    position: 'absolute',
    left: '42%',
    marginLeft: ms(-13),
    alignItems: 'center',
    zIndex: 2,
  },
  checkpointMarkerCircle: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  checkpointInfoCard: {
    position: 'absolute',
    top: mvs(28),
    alignItems: 'center',
    width: ms(150),
  },
  checkpointTitleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#0F172A',
    textAlign: 'center',
  },
  checkpointDateText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9),
    color: '#64748B',
    textAlign: 'center',
    marginTop: mvs(1),
  },
  timelineTruckMarker: {
    position: 'absolute',
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  timelineDestMarker: {
    position: 'absolute',
    right: 0,
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  infoPanel: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    marginBottom: mvs(14),
  },
  infoSection: {
    paddingVertical: mvs(4),
  },
  infoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    marginBottom: mvs(4),
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#334155',
  },
  countBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: ms(5),
    paddingVertical: mvs(1),
    borderRadius: ms(4),
  },
  countBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#DC2626',
  },
  infoSectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: ms(20),
  },
  infoField: {
    flex: 1,
  },
  infoLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  infoValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: mvs(4),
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
  actionsGrid: {
    gap: mvs(8),
  },
  securityCodesSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    padding: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: mvs(12),
  },
  securityCodesSectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: mvs(8),
  },
  securityCodesRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  securityCodeCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    padding: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  securityCodeLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#64748B',
    marginBottom: mvs(4),
  },
  securityCodeBadge: {
    backgroundColor: '#EFF6FF',
    paddingVertical: mvs(4),
    paddingHorizontal: ms(8),
    borderRadius: ms(6),
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  securityCodeValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#1D4ED8',
    letterSpacing: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  actionButton: {
    flex: 1,
    height: mvs(38),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(6),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 0.5,
  },
  actionButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
});
