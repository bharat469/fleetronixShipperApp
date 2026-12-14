import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  PhoneIcon,
  WarningTriangleIcon,
  PlanHandoverIcon,
  DocumentIcon,
} from '../../helpers';
import { ActiveShipmentCardViewModel, ActiveShipmentViewModel } from '../../api/types/shipments';
import { TripDetailsBottomSheetProps } from '../../types/map';
import { useUserRole } from '../../hooks/user/useUserRole';

export const TripDetailsBottomSheet: React.FC<TripDetailsBottomSheetProps> = ({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  onReportBreakdown,
  onPlanHandover,
  onDocuments,
}) => {
  const role = useUserRole();
  const isShipper = role === 'shipper';
  const [isExpanded, setIsExpanded] = useState(false);

  if (!shipments || shipments.length === 0) return null;

  const selectedShipment =
    shipments.find((s) => s.id === selectedShipmentId) || shipments[0];

  const handleCallDriver = (phone?: string) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {});
    }
  };

  return (
    <View style={[styles.container, isExpanded ? styles.containerExpanded : styles.containerCollapsed]}>
      {/* Drag / Toggle Handle */}
      <TouchableOpacity
        style={styles.handleTouch}
        activeOpacity={0.8}
        onPress={() => setIsExpanded(!isExpanded)}
      >
        <View style={styles.handle} />
        <View style={styles.sheetHeaderRow}>
          <View style={styles.titleWithCountRow}>
            <Text style={styles.sheetTitle}>Active Fleet Trips</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{shipments.length}</Text>
            </View>
          </View>
          <Text style={styles.toggleText}>{isExpanded ? 'Collapse ▾' : 'Details ▴'}</Text>
        </View>
      </TouchableOpacity>

      {/* Horizontal Carousel of Trip Cards (Always visible) */}
      {shipments.length > 0 && (
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
          >
            {shipments.map((item: ActiveShipmentCardViewModel | ActiveShipmentViewModel | any, index: number) => {
              const isSelected = item.id === selectedShipment?.id;
              const vNum =
                item.vehicle?.number ||
                item.vehicle_registration_no ||
                item.vehicle_number ||
                '--';
              const cat = item.category || item.material || 'Cargo';
              const driverName = item.driver?.name || 'Driver Assigned';
              const companyName = item.shipper?.company || item.company || 'Consignment';

              return (
                <TouchableOpacity
                  key={`${item.id || 'trip'}-${item.lrNumber || ''}-${index}`}
                  style={[styles.tripCardItem, isSelected ? styles.tripCardSelected : null]}
                  activeOpacity={0.85}
                  onPress={() => onSelectShipment(item)}
                >
                  {/* Top Header: Trip ID + Truck Icon */}
                  <View style={styles.tripCardTopRow}>
                    <Text style={[styles.tripCardLr, isSelected ? styles.tripCardLrSelected : null]} numberOfLines={1}>
                      {item.lrNumber || item.id}
                    </Text>
                    <TruckIcon width={ms(15)} height={mvs(15)} color={isSelected ? '#DC2626' : '#64748B'} />
                  </View>

                  {/* Material + Vehicle Number */}
                  <View style={styles.tripCardMetaRow}>
                    <Text style={styles.tripCardCategory} numberOfLines={1}>
                      {cat}
                    </Text>
                    <Text style={styles.tripCardVehicle} numberOfLines={1}>
                      {vNum}
                    </Text>
                  </View>

                  {/* Route Items (Origin + Destination) */}
                  <View style={styles.tripCardRoute}>
                    {/* Origin */}
                    <View style={styles.routeItem}>
                      <View style={[styles.routeDot, { backgroundColor: '#10B981' }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeCityText} numberOfLines={1}>
                          {item.source}
                        </Text>
                        {item.originDetail?.dateTime ? (
                          <Text style={styles.routeSubText} numberOfLines={1}>
                            {item.originDetail.dateTime}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {/* Destination */}
                    <View style={styles.routeItem}>
                      <View style={[styles.routeDot, { backgroundColor: '#DC2626' }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.routeCityText} numberOfLines={1}>
                          {item.destination}
                        </Text>
                        {item.destinationDetail?.eta ? (
                          <Text style={styles.routeSubText} numberOfLines={1}>
                            {item.destinationDetail.eta}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  {/* Driver & Shipper Details */}
                  <View style={styles.driverShipperRow}>
                    <Text style={styles.tripCardDriver} numberOfLines={1}>
                      {driverName}
                    </Text>
                    <Text style={styles.tripCardShipper} numberOfLines={1}>
                      Ship: {companyName}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Expanded Detailed Information Sections */}
      {isExpanded && selectedShipment ? (
        <ScrollView
          style={styles.detailsScrollView}
          contentContainerStyle={styles.detailsScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Driver & Contact Card */}
          <View style={styles.detailsSectionBox}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Driver & Contact</Text>
              {selectedShipment.driver?.phone ? (
                <TouchableOpacity
                  style={styles.callDriverBtn}
                  activeOpacity={0.7}
                  onPress={() => handleCallDriver(selectedShipment.driver?.phone)}
                >
                  <PhoneIcon width={ms(12)} height={mvs(12)} color="#FFFFFF" />
                  <Text style={styles.callDriverText}>Call Driver</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.sectionGrid}>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Driver Name:</Text>
                <Text style={styles.fieldVal}>{selectedShipment.driver?.name || 'Assigned Driver'}</Text>
              </View>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Contact No:</Text>
                <Text style={styles.fieldVal}>{selectedShipment.driver?.phone || '--'}</Text>
              </View>
            </View>
          </View>

          {/* Vehicle Information Card */}
          <View style={styles.detailsSectionBox}>
            <Text style={styles.sectionTitle}>Vehicle Specifications</Text>
            <View style={styles.sectionGrid}>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Registration No:</Text>
                <Text style={styles.fieldVal}>
                  {selectedShipment.vehicle?.number ||
                    (selectedShipment as any).vehicle_registration_no ||
                    (selectedShipment as any).vehicle_number ||
                    '--'}
                </Text>
              </View>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Vehicle Model / Type:</Text>
                <Text style={styles.fieldVal}>
                  {selectedShipment.vehicle?.model || (selectedShipment as any).vehicle_type || 'Commercial Truck'}
                </Text>
              </View>
            </View>
          </View>

          {/* Consignment & Cargo Details */}
          <View style={styles.detailsSectionBox}>
            <Text style={styles.sectionTitle}>Consignment Details</Text>
            <View style={styles.sectionGrid}>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Ship:</Text>
                <Text style={styles.fieldVal}>
                  {selectedShipment.shipper?.company ||
                    selectedShipment.shipper?.contactName ||
                    (selectedShipment as any).company ||
                    'Consignment'}
                </Text>
              </View>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Material:</Text>
                <Text style={styles.fieldVal}>{selectedShipment.load?.material || 'General Cargo'}</Text>
              </View>
            </View>
            <View style={[styles.sectionGrid, { marginTop: mvs(6) }]}>
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Total Load:</Text>
                <Text style={styles.fieldVal}>{selectedShipment.load?.totalLoad || '--'}</Text>
              </View>
            </View>

            {/* Verification Codes for Shipper Persona */}
            {isShipper && (selectedShipment.pickupCode || selectedShipment.deliveryCode) ? (
              <View style={[styles.sectionGrid, { marginTop: mvs(10), paddingTop: mvs(8), borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                {selectedShipment.pickupCode ? (
                  <View style={styles.gridCol}>
                    <Text style={styles.fieldLabel}>Pickup Code:</Text>
                    <Text style={[styles.fieldVal, { color: '#1D4ED8', fontFamily: FontFamily.bold }]}>
                      {selectedShipment.pickupCode}
                    </Text>
                  </View>
                ) : null}
                {selectedShipment.deliveryCode ? (
                  <View style={styles.gridCol}>
                    <Text style={styles.fieldLabel}>Delivery Code:</Text>
                    <Text style={[styles.fieldVal, { color: '#1D4ED8', fontFamily: FontFamily.bold }]}>
                      {selectedShipment.deliveryCode}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </ScrollView>
      ) : null}

      {/* Action Buttons Row */}
      <View style={styles.actionsRow}>
        {isShipper ? (
          /* Shipper Persona: Only Documents Action */
          <TouchableOpacity
            style={[styles.actionBtn, { flex: 1 }]}
            activeOpacity={0.7}
            onPress={() => onDocuments?.(selectedShipment)}
          >
            <DocumentIcon width={ms(16)} height={mvs(16)} color="#0F172A" />
            <Text style={styles.actionBtnText}>Documents</Text>
          </TouchableOpacity>
        ) : (
          /* Transporter Persona: Preserves Report Breakdown & Plan Handover */
          <>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnWarning]}
              activeOpacity={0.7}
              onPress={() => onReportBreakdown?.(selectedShipment)}
            >
              <WarningTriangleIcon width={ms(15)} height={mvs(15)} color="#D97706" />
              <Text style={styles.actionBtnWarningText}>Report Breakdown</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => onPlanHandover?.(selectedShipment)}
            >
              <PlanHandoverIcon width={ms(15)} height={mvs(15)} color="#0F172A" />
              <Text style={styles.actionBtnText}>Plan Handover</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => onDocuments?.(selectedShipment)}
            >
              <DocumentIcon width={ms(15)} height={mvs(15)} color="#0F172A" />
              <Text style={styles.actionBtnText}>Documents</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

export default TripDetailsBottomSheet;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(22),
    borderTopRightRadius: ms(22),
    paddingTop: mvs(8),
    paddingBottom: mvs(24),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 12,
  },
  containerCollapsed: {
    maxHeight: mvs(245),
  },
  containerExpanded: {
    maxHeight: mvs(490),
  },
  handleTouch: {
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingBottom: mvs(6),
  },
  handle: {
    width: ms(38),
    height: mvs(4),
    backgroundColor: '#CBD5E1',
    borderRadius: ms(2),
    marginBottom: mvs(8),
  },
  sheetHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  sheetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  countBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(6),
    paddingVertical: mvs(1.5),
    borderRadius: ms(10),
  },
  countBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#475569',
  },
  toggleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#DC2626',
  },
  carouselContainer: {
    marginVertical: mvs(6),
  },
  carouselContent: {
    paddingHorizontal: ms(14),
    gap: ms(10),
  },
  tripCardItem: {
    width: ms(195),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: ms(12),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tripCardSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DC2626',
    borderWidth: 2,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  tripCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(3),
  },
  tripCardLr: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  tripCardLrSelected: {
    color: '#DC2626',
  },
  tripCardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(8),
  },
  tripCardCategory: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  tripCardVehicle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#334155',
  },
  tripCardRoute: {
    gap: mvs(6),
    marginBottom: mvs(8),
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    padding: ms(6),
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(6),
  },
  routeDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    marginTop: mvs(3),
  },
  routeCityText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#1E293B',
  },
  routeSubText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#64748B',
  },
  driverShipperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: mvs(6),
  },
  tripCardDriver: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#0F172A',
    flex: 1,
  },
  tripCardShipper: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#64748B',
    textAlign: 'right',
    flex: 1,
    marginLeft: ms(4),
  },
  detailsScrollView: {
    maxHeight: mvs(210),
    marginHorizontal: ms(14),
    marginBottom: mvs(10),
  },
  detailsScrollContent: {
    gap: mvs(8),
  },
  detailsSectionBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(12),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(8),
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
    marginBottom: mvs(4),
  },
  callDriverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#10B981',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  callDriverText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#FFFFFF',
  },
  sectionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
  },
  fieldLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#64748B',
  },
  fieldVal: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
    marginTop: mvs(1),
  },
  actionsRow: {
    flexDirection: 'row',
    paddingHorizontal: ms(14),
    gap: ms(8),
    marginTop: mvs(6),
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(5),
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: mvs(38),
  },
  actionBtnWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  actionBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#0F172A',
  },
  actionBtnWarningText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#D97706',
  },
});
