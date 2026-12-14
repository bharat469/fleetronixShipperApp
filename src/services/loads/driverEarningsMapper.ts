import {
  DriverEarningsRawResponse,
  RawDriverEarningsItem,
  DriverEarningsRecordViewModel,
  DriverEarningsSummaryViewModel,
} from '../../types/loads/driverEarnings';

/**
 * Format a date string into "19 Aug 2026, 12:38 PM"
 */
export const formatCompletedAt = (dateStr?: string | null): string => {
  if (!dateStr) return '--';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = d.getDate();
      const monthNames = [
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
      const month = monthNames[d.getMonth()];
      const year = d.getFullYear();

      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 0 => 12

      return `${day} ${month} ${year}, ${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
    }
  } catch {
    // fallback
  }
  return dateStr;
};

/**
 * Extract 2-letter initials from a name (e.g. "Sahil Modi" -> "SM")
 */
export const getInitials = (name?: string | null): string => {
  if (!name) return 'DR';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (name[0] || 'D').toUpperCase();
};

/**
 * Maps raw driver-earnings API response into a clean UI summary view model.
 */
export const mapDriverEarningsResponse = (
  rawResponse?: DriverEarningsRawResponse | null
): DriverEarningsSummaryViewModel => {
  if (!rawResponse) {
    return {
      totalExpense: 0,
      formattedTotalExpense: '₹0',
      tripCount: 0,
      records: [],
      hasData: false,
    };
  }

  // 1. Extract array of records
  let rawList: RawDriverEarningsItem[] = [];
  if (Array.isArray(rawResponse)) {
    rawList = rawResponse;
  } else if (Array.isArray(rawResponse.data)) {
    rawList = rawResponse.data;
  } else if (rawResponse.data && typeof rawResponse.data === 'object') {
    const dataObj = rawResponse.data as any;
    if (Array.isArray(dataObj.data)) rawList = dataObj.data;
    else if (Array.isArray(dataObj.trips)) rawList = dataObj.trips;
    else if (Array.isArray(dataObj.records)) rawList = dataObj.records;
    else if (Array.isArray(dataObj.results)) rawList = dataObj.results;
    else if (Array.isArray(dataObj.items)) rawList = dataObj.items;
    else if (Array.isArray(dataObj.earnings)) rawList = dataObj.earnings;
  } else if (Array.isArray(rawResponse.trips)) {
    rawList = rawResponse.trips;
  } else if (Array.isArray(rawResponse.records)) {
    rawList = rawResponse.records;
  }

  // 2. Transform records
  let computedSum = 0;
  const records: DriverEarningsRecordViewModel[] = rawList.map((item, index) => {
    const id = String(
      item.id || item._id || item.trip_number || item.trip_id || `driver-record-${index}`
    );

    // Driver name
    let driverName =
      item.driver_name ||
      item.driver ||
      item.name ||
      [item.first_name, item.last_name].filter(Boolean).join(' ') ||
      'Driver';

    if (!driverName || driverName === 'None None' || driverName === 'None' || driverName.trim() === '') {
      driverName = 'Driver';
    }

    // Mobile
    const mobile =
      item.mobile || item.driver_mobile || item.phone || item.contact_number || '--';

    // Earning
    const rawVal =
      item.driver_earning ?? item.earning ?? item.amount ?? item.driver_payout ?? item.payout;
    const earning = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/[^0-9.-]+/g, '')) || 0;
    computedSum += earning;
    const formattedEarning = `₹ ${earning.toLocaleString('en-IN')}`;

    // Trip & Load number
    const tripNumber = item.trip_number || item.trip_id || item.trip_no || item.trip || '--';
    const loadNumber = item.load_number || item.load_id || item.lr_number || '--';

    // Vehicle
    const vehicle =
      item.vehicle_registration_no ||
      item.vehicle ||
      item.vehicle_number ||
      item.truck_number ||
      item.rc_number ||
      '--';

    // Route
    let route = item.route || item.source_dest || '';
    if (!route && (item.source || item.destination)) {
      route = `${item.source || '--'} → ${item.destination || '--'}`;
    }
    if (!route) route = '--';

    // Completed At
    const completedAt =
      item.completed_at ||
      item.trip_end_time ||
      item.delivery_date ||
      item.delivered_at ||
      item.created_at ||
      '';
    const formattedCompletedAt = formatCompletedAt(completedAt);

    return {
      id,
      driverName,
      driverInitials: getInitials(driverName),
      mobile,
      earning,
      formattedEarning,
      tripNumber,
      loadNumber,
      vehicle,
      route,
      completedAt,
      formattedCompletedAt,
      raw: item,
    };
  });

  // 3. Compute total expense
  let totalExpense = computedSum;
  const rawData = (rawResponse as any)?.data;
  if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
    const rawTotal =
      rawData.total_earning ??
      rawData.total_earnings ??
      rawData.total_expense ??
      rawData.total_expenses;
    if (rawTotal !== undefined && rawTotal !== null) {
      const parsed = typeof rawTotal === 'number' ? rawTotal : parseFloat(String(rawTotal).replace(/[^0-9.-]+/g, ''));
      if (!isNaN(parsed) && parsed > 0) {
        totalExpense = parsed;
      }
    }
  }

  const tripCount = records.length;
  const formattedTotalExpense = `₹ ${totalExpense.toLocaleString('en-IN')}`;

  return {
    totalExpense,
    formattedTotalExpense,
    tripCount,
    records,
    hasData: records.length > 0 || totalExpense > 0,
  };
};

export default mapDriverEarningsResponse;
