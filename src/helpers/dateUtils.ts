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

export type DateRangePreset =
  | 'all_time'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'custom';

/**
 * Computes from_date and to_date (YYYY-MM-DD) for preset selection
 */
export const getPresetDateRange = (
  preset: DateRangePreset,
  referenceDate: Date = new Date()
): { from_date?: string; to_date?: string } => {
  const currentLocalDate = getDeviceLocalDate(referenceDate);

  if (preset === 'all_time') {
    return { from_date: undefined, to_date: undefined };
  }

  if (preset === 'today') {
    return { from_date: currentLocalDate, to_date: currentLocalDate };
  }

  if (preset === 'yesterday') {
    const yesterday = new Date(referenceDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getDeviceLocalDate(yesterday);
    return { from_date: yesterdayStr, to_date: yesterdayStr };
  }

  if (preset === 'this_week') {
    const startOfWeek = new Date(referenceDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day
    startOfWeek.setDate(diff);
    return {
      from_date: getDeviceLocalDate(startOfWeek),
      to_date: currentLocalDate,
    };
  }

  if (preset === 'this_month') {
    const startOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
    return {
      from_date: getDeviceLocalDate(startOfMonth),
      to_date: currentLocalDate,
    };
  }

  if (preset === 'last_month') {
    const startOfLastMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 1);
    const endOfLastMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 0);
    return {
      from_date: getDeviceLocalDate(startOfLastMonth),
      to_date: getDeviceLocalDate(endOfLastMonth),
    };
  }

  return { from_date: undefined, to_date: undefined };
};

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats date/time string to human readable format like "25 Dec, 8:00 AM" or "30 Jul, 8:00 AM"
 */
export const formatDateTimeDisplay = (dateStr?: string | null): string => {
  if (!dateStr) return '--';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = d.getDate();
      const month = MONTH_NAMES_SHORT[d.getMonth()];
      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${day} ${month}, ${hours}:${minutes} ${ampm}`;
    }
  } catch {
    // fallback
  }
  return dateStr;
};

/**
 * Formats YYYY-MM-DD date to "25 Sep 2026"
 */
export const formatShortDate = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (monthIndex >= 0 && monthIndex < 12) {
        return `${day} ${MONTH_NAMES_SHORT[monthIndex]} ${year}`;
      }
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return `${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    }
  } catch {
    // fallback
  }
  return dateStr;
};

/**
 * Returns a user-friendly label for the selected date range
 */
export const getDateRangeLabel = (
  preset: DateRangePreset,
  fromDate?: string,
  toDate?: string
): string => {
  if (preset === 'all_time') return 'Date Range: All Time';
  if (preset === 'today') return 'Date Range: Today';
  if (preset === 'yesterday') return 'Date Range: Yesterday';
  if (preset === 'this_week') return 'Date Range: This Week';
  if (preset === 'this_month') return 'Date Range: This Month';
  if (preset === 'last_month') return 'Date Range: Last Month';
  if (fromDate && toDate) {
    return `${formatShortDate(fromDate)} – ${formatShortDate(toDate)}`;
  }
  if (fromDate) return `From ${formatShortDate(fromDate)}`;
  if (toDate) return `Until ${formatShortDate(toDate)}`;
  return 'Date Range: All Time';
};

export const getUtcDate = (date: Date = new Date()): string => {
  return date.toISOString().split('T')[0];
};

/**
 * Formats a date string into a relative time description like "Updated 15 mins ago", "1 hour ago", "Yesterday"
 */
export const formatRelativeTime = (dateStr?: string | null): string => {

  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs)) return dateStr;
    const diffSecs = Math.max(0, Math.floor(diffMs / 1000));
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return formatShortDate(dateStr);
  } catch {
    return dateStr || '';
  }
};

/**
 * Formats YYYY-MM-DD or ISO date string to "DD/MM/YY" format e.g. "10/10/26"
 */
export const formatSlashDate = (dateStr?: string | null): string => {
  if (!dateStr) return '--';
  try {
    const clean = dateStr.split('T')[0];
    const parts = clean.split('-');
    if (parts.length === 3) {
      const year = parts[0].length === 4 ? parts[0].slice(-2) : parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${day}/${month}/${year}`;
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = String(d.getFullYear()).slice(-2);
      return `${day}/${month}/${year}`;
    }
  } catch {
    // fallback
  }
  return dateStr;
};

export default {
  getDeviceLocalDate,
  getActiveShipmentsDateRange,
  getPresetDateRange,
  formatDateTimeDisplay,
  formatShortDate,
  formatSlashDate,
  formatRelativeTime,
  getDateRangeLabel,
  getUtcDate,
};

