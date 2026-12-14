import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  ReceiptDollarIcon,
  LayersIcon,
  DownloadIcon,
  SwapHorizontalIcon,
} from '../../helpers';
import {
  DriverEarningsSummaryViewModel,
  DriverEarningsRecordViewModel,
} from '../../types/loads/driverEarnings';
import { exportDriverExpenseToExcel } from '../../utils/excelExport';

export interface DriverExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  data?: DriverEarningsSummaryViewModel;
  isLoading?: boolean;
  isError?: boolean;
  error?: any;
  onRetry?: () => void;
}

export const DriverExpenseModal: React.FC<DriverExpenseModalProps> = ({
  visible,
  onClose,
  data,
  isLoading = false,
  isError = false,
  error,
  onRetry,
}) => {
  const [isExporting, setIsExporting] = useState(false);

  const records = data?.records || [];
  const totalExpenseStr = data?.formattedTotalExpense || '₹0';
  const tripCount = data?.tripCount ?? records.length;

  const handleExport = async () => {
    if (isExporting || records.length === 0) return;
    setIsExporting(true);
    try {
      await exportDriverExpenseToExcel({
        fileName: 'independent_driver_expense.xlsx',
        records,
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* 1. Header Row: Receipt Icon, Titles & Close Button */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.receiptIconWrapper}>
                <ReceiptDollarIcon width={ms(20)} height={mvs(20)} color="#DC2626" />
              </View>
              <View style={styles.headerTitleCol}>
                <Text style={styles.modalTitle}>Independent Driver Expense</Text>
                <Text style={styles.modalSubtitle}>Trip settlements & vehicle payouts</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* 2. Total Expense & Trips Count Summary Row */}
          <View style={styles.summaryRow}>
            <View style={styles.totalExpenseWrapper}>
              <Text style={styles.totalExpenseLabel}>Total Expense: </Text>
              <Text style={styles.totalExpenseValue}>{totalExpenseStr}</Text>
            </View>

            <View style={styles.tripsBadge}>
              <LayersIcon width={ms(14)} height={mvs(14)} color="#64748B" />
              <Text style={styles.tripsBadgeText}>{tripCount} Trips</Text>
            </View>
          </View>

          {/* 3. Horizontal Scroll Helper Banner */}
          <View style={styles.scrollHelperBanner}>
            <View style={styles.scrollHelperLeft}>
              <SwapHorizontalIcon width={ms(15)} height={mvs(15)} color="#B45309" />
              <Text style={styles.scrollHelperText}>
                Scroll horizontally to see Route & Dates
              </Text>
            </View>
            <View style={styles.swipeBadge}>
              <Text style={styles.swipeBadgeText}>SWIPE →</Text>
            </View>
          </View>

          {/* 4. Table Area */}
          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#DC2626" />
              <Text style={styles.stateText}>Loading driver earnings...</Text>
            </View>
          ) : isError ? (
            <View style={styles.stateContainer}>
              <Text style={styles.errorTitle}>Failed to load driver expenses</Text>
              <Text style={styles.errorSubtitle}>
                {error?.message || 'Unable to retrieve driver payout records.'}
              </Text>
              {onRetry && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onRetry}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>Retry</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : records.length === 0 ? (
            <View style={styles.stateContainer}>
              <Text style={styles.emptyTitle}>No driver expense records found</Text>
              <Text style={styles.emptySubtitle}>
                Completed trips and driver payout settlements will appear here.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={true}
              style={styles.tableScrollView}
            >
              <View>
                {/* Table Header Row */}
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.columnHeader, styles.colDriver]}>Driver</Text>
                  <Text style={[styles.columnHeader, styles.colMobile]}>Mobile</Text>
                  <Text style={[styles.columnHeader, styles.colEarning]}>Earning</Text>
                  <Text style={[styles.columnHeader, styles.colTrip]}>Trip Number</Text>
                  <Text style={[styles.columnHeader, styles.colLoad]}>Load Number</Text>
                  <Text style={[styles.columnHeader, styles.colVehicle]}>Vehicle</Text>
                  <Text style={[styles.columnHeader, styles.colRoute]}>Route</Text>
                  <Text style={[styles.columnHeader, styles.colCompleted]}>Completed At</Text>
                </View>

                {/* Table Data Rows */}
                <ScrollView
                  style={styles.tableRowsVerticalScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {records.map((item: DriverEarningsRecordViewModel, index: number) => (
                    <View
                      key={item.id || `driver-record-${index}`}
                      style={[
                        styles.tableDataRow,
                        index % 2 === 1 && styles.tableDataRowAlt,
                      ]}
                    >
                      {/* Driver Column */}
                      <View style={[styles.tableCell, styles.colDriver, styles.driverCell]}>
                        <View style={styles.driverAvatar}>
                          <Text style={styles.driverInitialsText}>{item.driverInitials}</Text>
                        </View>
                        <Text style={styles.driverNameText} numberOfLines={1}>
                          {item.driverName}
                        </Text>
                      </View>

                      {/* Mobile Column */}
                      <View style={[styles.tableCell, styles.colMobile]}>
                        <Text style={styles.cellText}>{item.mobile}</Text>
                      </View>

                      {/* Earning Column */}
                      <View style={[styles.tableCell, styles.colEarning]}>
                        <Text style={styles.earningText}>{item.formattedEarning}</Text>
                      </View>

                      {/* Trip Number Column */}
                      <View style={[styles.tableCell, styles.colTrip]}>
                        <Text style={styles.monoCellText} numberOfLines={1}>
                          {item.tripNumber}
                        </Text>
                      </View>

                      {/* Load Number Column */}
                      <View style={[styles.tableCell, styles.colLoad]}>
                        <Text style={styles.monoCellText} numberOfLines={1}>
                          {item.loadNumber}
                        </Text>
                      </View>

                      {/* Vehicle Column */}
                      <View style={[styles.tableCell, styles.colVehicle]}>
                        <View style={styles.vehiclePill}>
                          <Text style={styles.vehicleText} numberOfLines={1}>
                            {item.vehicle}
                          </Text>
                        </View>
                      </View>

                      {/* Route Column */}
                      <View style={[styles.tableCell, styles.colRoute]}>
                        <Text style={styles.routeText} numberOfLines={1}>
                          {item.route}
                        </Text>
                      </View>

                      {/* Completed At Column */}
                      <View style={[styles.tableCell, styles.colCompleted]}>
                        <Text style={styles.completedAtText} numberOfLines={1}>
                          {item.formattedCompletedAt || item.completedAt || '--'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </ScrollView>
          )}

          {/* 5. Footer Row: Record Count & Export Action */}
          <View style={styles.footerRow}>
            <Text style={styles.footerCountText}>
              Showing {records.length} driver {records.length === 1 ? 'record' : 'records'}
            </Text>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleExport}
              disabled={isExporting || records.length === 0}
              style={[
                styles.exportButton,
                (isExporting || records.length === 0) && styles.exportButtonDisabled,
              ]}
            >
              {isExporting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <DownloadIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
                  <Text style={styles.exportButtonText}>Export</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default DriverExpenseModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(24),
  },
  modalCard: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(20),
    padding: ms(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  receiptIconWrapper: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(10),
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleCol: {
    flex: 1,
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  modalSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  closeBtn: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: rf(13),
    color: '#64748B',
    fontWeight: 'bold',
  },

  /* Summary */
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(10),
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: mvs(10),
  },
  totalExpenseWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalExpenseLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#475569',
  },
  totalExpenseValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  tripsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  tripsBadgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#334155',
  },

  /* Helper Banner */
  scrollHelperBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    marginBottom: mvs(10),
  },
  scrollHelperLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    flex: 1,
  },
  scrollHelperText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#B45309',
  },
  swipeBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: ms(7),
    paddingVertical: mvs(2),
    borderRadius: ms(4),
  },
  swipeBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#92400E',
  },

  /* Table Container */
  tableScrollView: {
    maxHeight: mvs(320),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    backgroundColor: '#FFFFFF',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: mvs(9),
    paddingHorizontal: ms(8),
  },
  columnHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
  },
  tableRowsVerticalScroll: {
    maxHeight: mvs(260),
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: mvs(8),
    paddingHorizontal: ms(8),
  },
  tableDataRowAlt: {
    backgroundColor: '#FAFAFA',
  },
  tableCell: {
    justifyContent: 'center',
  },

  /* Column Widths */
  colDriver: {
    width: ms(135),
  },
  colMobile: {
    width: ms(115),
  },
  colEarning: {
    width: ms(95),
  },
  colTrip: {
    width: ms(165),
  },
  colLoad: {
    width: ms(135),
  },
  colVehicle: {
    width: ms(115),
  },
  colRoute: {
    width: ms(175),
  },
  colCompleted: {
    width: ms(160),
  },

  /* Driver Cell */
  driverCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  driverAvatar: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverInitialsText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#4F46E5',
  },
  driverNameText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
    flex: 1,
  },

  /* Text & Badges */
  cellText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#334155',
  },
  earningText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  monoCellText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  vehiclePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
  },
  vehicleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#334155',
  },
  routeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#0F172A',
  },
  completedAtText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
  },

  /* States */
  stateContainer: {
    paddingVertical: mvs(40),
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(8),
  },
  stateText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
  },
  errorTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#DC2626',
  },
  errorSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: ms(16),
  },
  retryBtn: {
    marginTop: mvs(8),
    paddingHorizontal: ms(16),
    paddingVertical: mvs(6),
    backgroundColor: '#DC2626',
    borderRadius: ms(8),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#334155',
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: ms(20),
  },

  /* Footer */
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(14),
    paddingTop: mvs(10),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  footerCountText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#151B2B',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
  },
  exportButtonDisabled: {
    opacity: 0.5,
  },
  exportButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#FFFFFF',
  },
});
