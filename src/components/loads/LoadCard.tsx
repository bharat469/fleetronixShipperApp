import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  WeightIcon,
  ChatBubbleIcon,
  LeafIcon,
  BoxPackageIcon,
  PinIcon,
} from '../../helpers';
import {
  LoadCardViewModel,
  LoadStatusType,
} from '../../types/loads/browseLoads';

interface LoadCardProps {
  item: LoadCardViewModel;
  isLoadRequest?: boolean;
  // Header shows the shipper's company, contact name and masked mobile (transporter Loads Requested)
  showShipperDetails?: boolean;
  onPress?: (item: LoadCardViewModel) => void;
  onChatPress?: (item: LoadCardViewModel) => void;
  onSendQuotePress?: (item: LoadCardViewModel) => void;
  onApproveQuote?: (item: LoadCardViewModel) => void;
  onRejectQuote?: (item: LoadCardViewModel) => void;
  onApprovePayment?: (item: LoadCardViewModel) => void;
  // Transporter Loads Requested: Approve on an accepted quote (shown only when given)
  onApproveLoad?: (item: LoadCardViewModel) => void;
  isApprovingLoad?: boolean;
  // Transporter Public Listing: new → Send Quote; quoted → Send Message; accepted → Approve + Send Message
  publicQuoteState?: 'new' | 'quoted' | 'accepted' | 'none';
  // Accepted cards outside Loads Requested (transporter Accepted tab) also get Send Message
  showSendMessageOnAccepted?: boolean;
  onTripAssignmentPress?: (item: LoadCardViewModel) => void;
  /** Shipper persona: replaces the Trip Assignment button on accepted loads */
  onPayNowPress?: (item: LoadCardViewModel) => void;
  onCancelTripPress?: (item: LoadCardViewModel) => void;
  isApproving?: boolean;
  isRejecting?: boolean;
  isApprovingPayment?: boolean;
}

export const LoadCard: React.FC<LoadCardProps> = ({
  item,
  isLoadRequest = false,
  showShipperDetails = false,
  onPress,
  onChatPress,
  onSendQuotePress,
  onApproveQuote,
  onRejectQuote,
  onApprovePayment,
  onApproveLoad,
  isApprovingLoad = false,
  publicQuoteState,
  showSendMessageOnAccepted = false,
  onTripAssignmentPress,
  onPayNowPress,
  onCancelTripPress,
  isApproving = false,
  isRejecting = false,
  isApprovingPayment = false,
}) => {
  const getStatusBadgeStyle = (statusType: LoadStatusType) => {
    switch (statusType) {
      case 'accepted':
        return { container: styles.acceptedBg, text: styles.acceptedText };
      case 'open':
        return { container: styles.openBg, text: styles.openText };
      case 'requested':
        return { container: styles.requestedBg, text: styles.requestedText };
      case 'rejected':
        return { container: styles.rejectedBg, text: styles.rejectedText };
      default:
        return { container: styles.openBg, text: styles.openText };
    }
  };

  const statusStyle = getStatusBadgeStyle(item.statusType);

  // Check if material is agricultural or general for icon
  const isAgricultural =
    item.material.toLowerCase().includes('agri') ||
    item.material.toLowerCase().includes('produce') ||
    item.material.toLowerCase().includes('grain') ||
    item.material.toLowerCase().includes('food');

  // Check if this load is in accepted state
  const isAccepted =
    item.statusType === 'accepted' ||
    item.status?.toLowerCase().includes('accept') ||
    item.status?.toLowerCase().includes('confirm');

  // Determine whether to show the lower request details & actions section
  const showDetailsSection =
    isLoadRequest ||
    isAccepted ||
    Boolean(item.exactLocationStatus) ||
    item.quotedAmount !== undefined ||
    item.counterAmount !== undefined ||
    Boolean(item.canApprovePayment) ||
    Boolean(item.canApproveQuote) ||
    Boolean(item.needsQuote);

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      onPress={() => onPress && onPress(item)}
      style={styles.cardContainer}
    >
      {/* 1. TOP HEADER SECTION */}
      <View style={styles.headerRow}>
        {/* Shipper Avatar */}
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{item.companyInitials}</Text>
        </View>

        {/* Company & Load Number */}
        <View style={styles.companyMeta}>
          <Text style={styles.companyName} numberOfLines={1}>
            {showShipperDetails
              ? item.shipperCompanyName || item.companyName
              : item.transporter_company_name || item.companyName}
          </Text>
          <Text style={styles.loadNumber} numberOfLines={1}>
            #{item.loadNumber}
          </Text>
        </View>

        {/* Header Right Column */}
        {isAccepted ? (
          <View style={styles.headerRightCol}>
            {item.contactPerson ? (
              <View style={styles.contactBadge}>
                <Text style={styles.contactBadgeIcon}>👤</Text>
                <Text style={styles.contactBadgeText} numberOfLines={1}>
                  {item.contactPerson}
                </Text>
              </View>
            ) : (
              <View style={[styles.statusBadge, statusStyle.container]}>
                <Text style={[styles.statusText, statusStyle.text]}>
                  {item.status}
                </Text>
              </View>
            )}
          </View>
        ) : isLoadRequest ? (
          <View style={styles.headerRightCol}>
            {showShipperDetails ? (
              <>
                {item.shipperContactName ? (
                  <Text style={styles.contactName} numberOfLines={1} testID={`load-shipper-name-${item.id}`}>
                    {item.shipperContactName}
                  </Text>
                ) : null}
                {item.shipperMobileMasked ? (
                  <Text style={styles.contactName} numberOfLines={1} testID={`load-shipper-mobile-${item.id}`}>
                    {item.shipperMobileMasked}
                  </Text>
                ) : null}
              </>
            ) : item.contactPerson ? (
              <Text style={styles.contactName} numberOfLines={1}>
                {item.contactPerson}
              </Text>
            ) : null}
            <View style={[styles.statusBadge, statusStyle.container]}>
              <Text style={[styles.statusText, statusStyle.text]}>
                {item.status}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.headerRightCol}>
            <View style={[styles.statusBadge, statusStyle.container]}>
              <Text style={[styles.statusText, statusStyle.text]}>
                {item.status}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onChatPress && onChatPress(item)}
              style={styles.chatButton}
            >
              <ChatBubbleIcon width={ms(14)} height={mvs(14)} color="#DC2626" />
              <Text style={styles.chatText}>Open Chat</Text>
              {typeof item.chatCount === 'number' && item.chatCount > 0 ? (
                <View style={styles.chatBadge}>
                  <Text style={styles.chatBadgeText}>{item.chatCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 2. MIDDLE ROUTE SECTION (Vertical hierarchy matching screenshot) */}
      <View style={styles.routeSection}>
        {/* Origin */}
        <View style={styles.locationBlock}>
          <Text style={styles.locationTitle} numberOfLines={1}>
            {item.origin}
          </Text>
          <Text style={styles.dateTimeText}>{item.originDate}</Text>
        </View>

        {/* Vertical connector with inline Distance Badge */}
        <View style={styles.connectorWrapper}>
          <View style={styles.verticalDashedLine} />
          <View style={styles.distancePill}>
            <TruckIcon width={ms(12)} height={mvs(12)} color="#DC2626" />
            <Text style={styles.distanceText}>{item.distance}</Text>
          </View>
          <View style={styles.verticalDashedLine} />
        </View>

        {/* Destination */}
        <View style={styles.locationBlock}>
          <Text style={styles.locationTitle} numberOfLines={1}>
            {item.destination}
          </Text>
          <Text style={styles.dateTimeText}>{item.destinationDate}</Text>
        </View>
      </View>

      {/* 3. BOTTOM TAGS SECTION (Minty green chips) */}
      <View style={styles.tagsRow}>
        {/* Material Badge */}
        <View style={styles.tagBadge}>
          {isAgricultural ? (
            <LeafIcon width={ms(13)} height={mvs(13)} color="#16A34A" />
          ) : (
            <BoxPackageIcon width={ms(13)} height={mvs(13)} color="#16A34A" />
          )}
          <Text style={styles.tagText} numberOfLines={1}>
            {item.material}
          </Text>
        </View>

        {/* Vehicle Type Badge */}
        <View style={styles.tagBadge}>
          <TruckIcon width={ms(13)} height={mvs(13)} color="#16A34A" />
          <Text style={styles.tagText} numberOfLines={1}>
            {item.vehicleType}
          </Text>
        </View>

        {/* Weight / Payload Badge */}
        <View style={styles.tagBadge}>
          <WeightIcon width={ms(13)} height={mvs(13)} color="#16A34A" />
          <Text style={styles.tagText} numberOfLines={1}>
            {item.weight}
          </Text>
        </View>
      </View>

      {/* 4. LOAD REQUEST & ACCEPTED DETAILS */}
      {showDetailsSection && (
        <View style={styles.requestDetailsContainer}>
          <View style={styles.cardDivider} />

          {/* Exact Location Status Banner */}
          {item.exactLocationStatus ? (
            <View style={styles.exactLocationBanner}>
              <PinIcon width={ms(13)} height={mvs(13)} color="#047857" />
              <Text style={styles.exactLocationText}>
                {item.exactLocationStatus.toUpperCase()}
              </Text>
            </View>
          ) : null}

          {/* If accepted load: render Quoted / Received / Remaining and Trip Assignment button */}
          {isAccepted ? (
            <View style={styles.acceptedSection}>
              {/* Amounts breakdown card */}
              <View style={styles.acceptedAmountsCard}>
                <View style={styles.acceptedAmountRow}>
                  <Text style={styles.acceptedAmountLabel}>Quoted Amount</Text>
                  <View style={styles.greenAmountPill}>
                    <Text style={styles.greenAmountText}>
                      Rs.{' '}
                      {typeof item.quotedAmount === 'number'
                        ? item.quotedAmount.toLocaleString('en-IN')
                        : item.quotedAmount || '0'}
                    </Text>
                  </View>
                </View>

                <View style={styles.acceptedDivider} />

                <View style={styles.acceptedAmountRow}>
                  <Text style={styles.acceptedAmountLabel}>
                    Amount Received
                  </Text>
                  <View style={styles.pinkAmountPill}>
                    <Text style={styles.pinkAmountText}>
                      Rs.{' '}
                      {typeof item.amountReceived === 'number'
                        ? item.amountReceived.toLocaleString('en-IN')
                        : item.amountReceived || '0'}
                    </Text>
                  </View>
                </View>

                <View style={styles.acceptedDivider} />

                <View style={styles.acceptedAmountRow}>
                  <Text style={styles.acceptedAmountLabel}>
                    Remaining Amount
                  </Text>
                  <View style={styles.peachAmountPill}>
                    <Text style={styles.peachAmountText}>
                      Rs.{' '}
                      {typeof item.remainingAmount === 'number'
                        ? item.remainingAmount.toLocaleString('en-IN')
                        : item.remainingAmount ||
                          (typeof item.quotedAmount === 'number'
                            ? item.quotedAmount.toLocaleString('en-IN')
                            : item.quotedAmount || '0')}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Primary Button: Pay Now (shipper) or Trip Assignment (transporter); only when a handler is given */}
              {onPayNowPress || onTripAssignmentPress ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() =>
                    onPayNowPress
                      ? onPayNowPress(item)
                      : onTripAssignmentPress?.(item)
                  }
                  style={styles.tripAssignmentButton}
                  testID={
                    onPayNowPress
                      ? `load-pay-now-${item.id}`
                      : `load-trip-assignment-${item.id}`
                  }
                >
                  <Text style={styles.tripAssignmentButtonText}>
                    {onPayNowPress ? 'Pay Now' : 'Trip Assignment'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {/* Loads Requested (and transporter Accepted tab): accepted cards can still open the chat */}
              {isLoadRequest || showSendMessageOnAccepted ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    onSendQuotePress
                      ? onSendQuotePress(item)
                      : onChatPress && onChatPress(item)
                  }
                  style={styles.primaryActionButton}
                  testID={`load-send-message-${item.id}`}
                >
                  <Text style={styles.primaryActionButtonText}>Send Message</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <>
              {/* Quoted and Counter Amounts */}
              {item.quotedAmount !== undefined ||
              item.counterAmount !== undefined ? (
                <View style={styles.amountsContainer}>
                  {item.quotedAmount !== undefined ? (
                    <View style={styles.amountRow}>
                      <Text style={styles.amountLabel}>Quoted amount:</Text>
                      <Text style={styles.amountValue}>
                        ₹
                        {typeof item.quotedAmount === 'number'
                          ? item.quotedAmount.toLocaleString('en-IN')
                          : item.quotedAmount}
                      </Text>
                    </View>
                  ) : null}

                  {item.counterAmount !== undefined ? (
                    <View style={styles.amountRow}>
                      <Text style={styles.amountLabel}>Counter amount:</Text>
                      <Text style={styles.amountValue}>
                        ₹
                        {typeof item.counterAmount === 'number'
                          ? item.counterAmount.toLocaleString('en-IN')
                          : item.counterAmount}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Accepted quote in Loads Requested: Approve (POST /loads/{id}/approve-payment) */}
              {onApproveLoad && item.isQuoteAccepted ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isApprovingLoad}
                  onPress={() => onApproveLoad(item)}
                  style={[styles.primaryActionButton, styles.approveLoadButton, isApprovingLoad && styles.actionButtonDisabled]}
                  testID={`load-approve-${item.id}`}
                >
                  {isApprovingLoad ? (
                    <View style={styles.buttonLoadingRow}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.primaryActionButtonText}>Approving...</Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryActionButtonText}>Approve</Text>
                  )}
                </TouchableOpacity>
              ) : null}

              {/* Action Buttons */}
              {item.canApprovePayment ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isApprovingPayment}
                  onPress={() => onApprovePayment && onApprovePayment(item)}
                  style={[
                    styles.primaryActionButton,
                    isApprovingPayment && styles.actionButtonDisabled,
                  ]}
                >
                  {isApprovingPayment ? (
                    <View style={styles.buttonLoadingRow}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.primaryActionButtonText}>
                        Approving Payment...
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryActionButtonText}>
                      Approve Payment
                    </Text>
                  )}
                </TouchableOpacity>
              ) : item.canApproveQuote ? (
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isApproving || isRejecting}
                    onPress={() => onApproveQuote && onApproveQuote(item)}
                    style={[
                      styles.approveButton,
                      (isApproving || isRejecting) &&
                        styles.actionButtonDisabled,
                    ]}
                  >
                    {isApproving ? (
                      <View style={styles.buttonLoadingRow}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.approveButtonText}>
                          Approving...
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.approveButtonText}>Approve</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isApproving || isRejecting}
                    onPress={() => onRejectQuote && onRejectQuote(item)}
                    style={[
                      styles.rejectButton,
                      (isApproving || isRejecting) &&
                        styles.actionButtonDisabled,
                    ]}
                  >
                    {isRejecting ? (
                      <View style={styles.buttonLoadingRow}>
                        <ActivityIndicator size="small" color="#DC2626" />
                        <Text style={styles.rejectButtonText}>
                          Rejecting...
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.rejectButtonText}>Reject</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : !publicQuoteState && (isLoadRequest || item.needsQuote) ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    onSendQuotePress
                      ? onSendQuotePress(item)
                      : onChatPress && onChatPress(item)
                  }
                  style={styles.primaryActionButton}
                >
                  <Text style={styles.primaryActionButtonText}>
                    {isLoadRequest ? 'Send Message' : 'Send Quote →'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      )}

      {/* Transporter Public Listing actions */}
      {publicQuoteState && publicQuoteState !== 'none' ? (
        <View style={styles.publicActions}>
          {publicQuoteState === 'accepted' && onApproveLoad ? (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isApprovingLoad}
              onPress={() => onApproveLoad(item)}
              style={[styles.primaryActionButton, styles.approveLoadButton, isApprovingLoad && styles.actionButtonDisabled]}
              testID={`load-approve-${item.id}`}
            >
              {isApprovingLoad ? (
                <View style={styles.buttonLoadingRow}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.primaryActionButtonText}>Approving...</Text>
                </View>
              ) : (
                <Text style={styles.primaryActionButtonText}>Approve</Text>
              )}
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => (onSendQuotePress ? onSendQuotePress(item) : onChatPress?.(item))}
            style={styles.primaryActionButton}
            testID={`load-${publicQuoteState === 'new' ? 'send-quote' : 'send-message'}-${item.id}`}
          >
            <Text style={styles.primaryActionButtonText}>
              {publicQuoteState === 'new' ? 'Send Quote →' : 'Send Message'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

export default LoadCard;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(6),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },

  /* Header Row */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#475569',
  },
  companyMeta: {
    flex: 1,
    marginRight: ms(8),
  },
  companyName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#0F172A',
  },
  loadNumber: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },

  /* Header Right Column */
  headerRightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: mvs(4),
  },
  contactName: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#64748B',
    marginBottom: mvs(2),
  },

  /* Status Badges */
  statusBadge: {
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
    borderRadius: ms(10),
    alignSelf: 'flex-end',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
  },
  acceptedBg: {
    backgroundColor: '#EFF6FF',
  },
  acceptedText: {
    color: '#2563EB',
  },
  openBg: {
    backgroundColor: '#F1F5F9',
  },
  openText: {
    color: '#475569',
  },
  requestedBg: {
    backgroundColor: '#FEF3C7',
  },
  requestedText: {
    color: '#D97706',
  },
  rejectedBg: {
    backgroundColor: '#FEE2E2',
  },
  rejectedText: {
    color: '#DC2626',
  },

  /* Chat Action */
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingVertical: mvs(2),
    marginTop: mvs(4),
  },
  chatText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#DC2626',
  },
  chatBadge: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: ms(2),
  },
  chatBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
  },

  /* Route Section */
  routeSection: {
    marginTop: mvs(10),
    marginBottom: mvs(10),
  },
  locationBlock: {
    paddingVertical: mvs(2),
  },
  locationTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  dateTimeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(2),
  },
  connectorWrapper: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginVertical: mvs(2),
    marginLeft: ms(6),
  },
  verticalDashedLine: {
    width: 1,
    height: mvs(10),
    borderLeftWidth: 1,
    borderLeftColor: '#FECDD3',
    borderStyle: 'dashed',
    marginLeft: ms(4),
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFE4E6',
    borderRadius: ms(12),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    marginVertical: mvs(2),
  },
  distanceText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#DC2626',
  },

  /* Tags Row */
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginTop: mvs(2),
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
  },
  tagText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#16A34A',
  },

  /* Load Request Details Section */
  requestDetailsContainer: {
    marginTop: mvs(10),
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: mvs(10),
  },
  exactLocationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    marginBottom: mvs(10),
  },
  exactLocationText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#047857',
    letterSpacing: 0.5,
  },

  /* Amounts Container */
  amountsContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    padding: ms(10),
    marginBottom: mvs(12),
    gap: mvs(6),
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  amountValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },

  /* Primary Action Button (Send Quote / Approve Payment) */
  primaryActionButton: {
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    paddingVertical: mvs(11),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(4),
  },
  primaryActionButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },

  publicActions: {
    marginTop: mvs(12),
  },
  approveLoadButton: {
    backgroundColor: '#B91C1C',
    marginBottom: mvs(8),
  },

  /* Side-by-side Approve / Reject Buttons */
  actionButtonsRow: {
    flexDirection: 'row',
    gap: ms(10),
    marginTop: mvs(4),
  },
  approveButton: {
    flex: 1,
    backgroundColor: '#16A34A',
    borderRadius: ms(10),
    paddingVertical: mvs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: ms(10),
    paddingVertical: mvs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#DC2626',
  },

  actionButtonDisabled: {
    opacity: 0.6,
  },
  buttonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },

  /* Header Contact Badge (Matching screenshot 1) */
  contactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: ms(20),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    gap: ms(4),
  },
  contactBadgeIcon: {
    fontSize: rf(11),
  },
  contactBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#065F46',
  },

  /* Accepted Load Section */
  acceptedSection: {
    marginTop: mvs(2),
  },
  acceptedAmountsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(12),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(10),
    marginBottom: mvs(14),
  },
  acceptedAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(4),
  },
  acceptedAmountLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },
  acceptedDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: mvs(2),
  },
  greenAmountPill: {
    backgroundColor: '#DCFCE7',
    borderRadius: ms(14),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
  },
  greenAmountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#15803D',
  },
  pinkAmountPill: {
    backgroundColor: '#FEE2E2',
    borderRadius: ms(14),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
  },
  pinkAmountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#B91C1C',
  },
  peachAmountPill: {
    backgroundColor: '#FFEDD5',
    borderRadius: ms(14),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
  },
  peachAmountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#C2410C',
  },

  /* Trip Assignment Primary Red Button */
  tripAssignmentButton: {
    backgroundColor: '#B91C1C',
    borderRadius: ms(10),
    paddingVertical: mvs(13),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#B91C1C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tripAssignmentButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  /* Cancel Trip Link */
  cancelTripButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: mvs(10),
    paddingBottom: mvs(4),
  },
  cancelTripText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#334155',
    textDecorationLine: 'underline',
  },
});
