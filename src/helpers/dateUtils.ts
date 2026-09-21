/**
 * Date Utility Helpers
 * Formats dates safely for API queries and UI presentation.
 */

export type ShipmentPeriod = 'this_month' | 'last_month';

export interface ShipmentDateRange {
  from_date: string;
  to_date: string;
}

/**
 * Returns a date formatted as YYYY-MM-DD using the device's local timezone.
 * Uses getFullYear(), getMonth() + 1, and getDate() to guarantee accurate local date representations.
 *
 * @param date - Optional Date object, defaults to current time (new Date())
 * @returns Date string formatted as 'YYYY-MM-DD'
 *
 * Example:
 * If local date is September 21, 2026 -> '2026-09-21'
 */
export const getDeviceLocalDate = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Computes dynamic from_date and to_date for Active Shipments based on period selection:
 *
 * For 'this_month':
 * - to_date: Current device local date (e.g. '2026-09-21')
 * - from_date: Last day of previous month (e.g. '2026-08-31')
 *
 * For 'last_month':
 * - to_date: The previous from_date (e.g. '2026-08-31')
 * - from_date: One month before that (e.g. '2026-07-31')
 */
export const getActiveShipmentsDateRange = (
  period: ShipmentPeriod = 'this_month',
  referenceDate: Date = new Date()
): ShipmentDateRange => {
  const currentLocalDate = getDeviceLocalDate(referenceDate);

  // Last day of previous month (end of last month / start of current window)
  const prevMonthEnd = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 0);
  const prevMonthEndStr = getDeviceLocalDate(prevMonthEnd);

  // Last day of two months ago (start of last month window)
  const twoMonthsAgoEnd = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 0);
  const twoMonthsAgoEndStr = getDeviceLocalDate(twoMonthsAgoEnd);

  if (period === 'last_month') {
    return {
      to_date: prevMonthEndStr,
      from_date: twoMonthsAgoEndStr,
    };
  }

  // Default: 'this_month'
  return {
    to_date: currentLocalDate,
    from_date: prevMonthEndStr,
  };
};

/**
 * Returns a date formatted as YYYY-MM-DD using UTC.
 * @param date - Optional Date object, defaults to current time (new Date())
 */
export const getUtcDate = (date: Date = new Date()): string => {
  return date.toISOString().split('T')[0];
};

export default {
  getDeviceLocalDate,
  getActiveShipmentsDateRange,
  getUtcDate,
};
