import {
  extractCompanyInitials,
  mapStatusType,
  formatDistance,
  formatWeight,
  mapBrowseLoadsResponse,
} from '../browseLoadsMapper';
import { getPresetDateRange, getDateRangeLabel } from '../../../helpers/dateUtils';
import { RawBrowseLoadItem } from '../../../types/loads/browseLoads';

describe('browseLoadsMapper', () => {
  describe('extractCompanyInitials', () => {
    test('extracts two-word initials', () => {
      expect(extractCompanyInitials('Maersk Pvt Ltd')).toBe('MP');
      expect(extractCompanyInitials('ABC Logistics')).toBe('AL');
    });

    test('extracts single word first two letters', () => {
      expect(extractCompanyInitials('Delhivery')).toBe('DE');
      expect(extractCompanyInitials('X')).toBe('X');
    });

    test('handles empty or placeholder names', () => {
      expect(extractCompanyInitials('--')).toBe('--');
      expect(extractCompanyInitials('')).toBe('--');
      expect(extractCompanyInitials(null)).toBe('--');
      expect(extractCompanyInitials(undefined)).toBe('--');
    });
  });

  describe('mapStatusType', () => {
    test('maps statuses correctly', () => {
      expect(mapStatusType('Accepted')).toBe('accepted');
      expect(mapStatusType('In Transit')).toBe('accepted');
      expect(mapStatusType('Confirmed')).toBe('accepted');
      expect(mapStatusType('Open')).toBe('open');
      expect(mapStatusType('Requested')).toBe('requested');
      expect(mapStatusType('Pending')).toBe('requested');
      expect(mapStatusType('Rejected')).toBe('rejected');
      expect(mapStatusType('Cancelled')).toBe('rejected');
      expect(mapStatusType(null)).toBe('open');
    });
  });

  describe('formatDistance', () => {
    test('formats numeric and string distances to kms', () => {
      expect(formatDistance(1000)).toBe('1000 kms');
      expect(formatDistance('430')).toBe('430 kms');
      expect(formatDistance('430 kms')).toBe('430 kms');
      expect(formatDistance(null)).toBe('-- kms');
    });
  });

  describe('formatWeight', () => {
    test('formats payload and weight with units', () => {
      expect(formatWeight(900, 'tons')).toBe('900 Ton');
      expect(formatWeight(undefined, 'kg', 100)).toBe('100 KG');
      expect(formatWeight(null, null, null)).toBe('--');
    });

    test('maps numeric load_unit codes from the API', () => {
      expect(formatWeight(10, 1)).toBe('10 KG');
      expect(formatWeight(10, 2)).toBe('10 Ton');
      expect(formatWeight(10, '3')).toBe('10 Quintal');
      expect(formatWeight(10, 4)).toBe('10 LBS');
    });

    test('shows the bare value instead of assuming a unit', () => {
      expect(formatWeight(10, undefined)).toBe('10');
      expect(formatWeight(10, '')).toBe('10');
    });
  });

  describe('mapBrowseLoadsResponse', () => {
    test('maps raw backend items into LoadCardViewModel', () => {
      const rawItem: RawBrowseLoadItem = {
        _id: 'load-123',
        load_number: 'LD20260730004',
        shipper_company_name: 'Maersk Pvt Ltd',
        status: 'Accepted',
        source_city: 'Ghaziabad Railway Station',
        source_state: 'Ghaziabad',
        source_datetime: '2026-12-25T08:00:00Z',
        destination_city: 'Noida City Centre',
        destination_state: 'Noida',
        destination_datetime: '2026-12-31T22:00:00Z',
        estimated_distance_km: 1000,
        type_of_material: 'Cement',
        vehicle_type: 'Container Truck',
        max_payload: 900,
        weight_unit: 'tons',
        chat_count: 1,
      };

      const results = mapBrowseLoadsResponse([rawItem]);
      expect(results.length).toBe(1);

      const vm = results[0];
      expect(vm.id).toBe('load-123');
      expect(vm.loadNumber).toBe('LD20260730004');
      expect(vm.companyName).toBe('Maersk Pvt Ltd');
      expect(vm.companyInitials).toBe('MP');
      expect(vm.status).toBe('Accepted');
      expect(vm.statusType).toBe('accepted');
      expect(vm.origin).toBe('Ghaziabad Railway Station, Ghaziabad');
      expect(vm.destination).toBe('Noida City Centre, Noida');
      expect(vm.distance).toBe('1000 kms');
      expect(vm.material).toBe('Cement');
      expect(vm.vehicleType).toBe('Container Truck');
      expect(vm.weight).toBe('900 Ton');
      expect(vm.chatCount).toBe(1);
      expect(vm.hasChat).toBe(true);
    });

    test('handles empty or wrapped responses', () => {
      expect(mapBrowseLoadsResponse(null)).toEqual([]);
      expect(mapBrowseLoadsResponse({ data: [] })).toEqual([]);
      expect(mapBrowseLoadsResponse({ loads: [] })).toEqual([]);
    });

    test('sets exactLocationStatus ONLY when lat and long coordinates exist', () => {
      // Without coordinates: exactLocationStatus must be undefined even if addresses exist
      const withoutCoords: RawBrowseLoadItem = {
        _id: 'load-1',
        source_address: '123 MG Road, Mumbai',
        destination_address: '456 Brigade Road, Bangalore',
      };
      const resWithout = mapBrowseLoadsResponse([withoutCoords]);
      expect(resWithout[0].exactLocationStatus).toBeUndefined();

      // With source_latitude and source_longitude: exactLocationStatus must be 'EXACT LOCATION RECEIVED'
      const withSourceCoords: RawBrowseLoadItem = {
        _id: 'load-2',
        source_latitude: 19.076,
        source_longitude: 72.8777,
      };
      const resSource = mapBrowseLoadsResponse([withSourceCoords]);
      expect(resSource[0].exactLocationStatus).toBe('EXACT LOCATION RECEIVED');

      // With destination_latitude and destination_longitude
      const withDestCoords: RawBrowseLoadItem = {
        _id: 'load-3',
        destination_lat: 12.9716,
        destination_lng: 77.5946,
      };
      const resDest = mapBrowseLoadsResponse([withDestCoords]);
      expect(resDest[0].exactLocationStatus).toBe('EXACT LOCATION RECEIVED');

      // With generic lat and long
      const withGenericCoords: RawBrowseLoadItem = {
        _id: 'load-4',
        lat: 28.6139,
        long: 77.209,
      };
      const resGeneric = mapBrowseLoadsResponse([withGenericCoords]);
      expect(resGeneric[0].exactLocationStatus).toBe('EXACT LOCATION RECEIVED');

      // With coordinates array [lng, lat]
      const withArrayCoords: RawBrowseLoadItem = {
        _id: 'load-5',
        coordinates: [77.209, 28.6139],
      };
      const resArray = mapBrowseLoadsResponse([withArrayCoords]);
      expect(resArray[0].exactLocationStatus).toBe('EXACT LOCATION RECEIVED');
    });
  });

  describe('Date Utilities', () => {
    const fixedDate = new Date('2026-09-26T12:00:00Z');

    test('getPresetDateRange produces YYYY-MM-DD format', () => {
      const allTime = getPresetDateRange('all_time', fixedDate);
      expect(allTime.from_date).toBeUndefined();
      expect(allTime.to_date).toBeUndefined();

      const today = getPresetDateRange('today', fixedDate);
      expect(today.from_date).toBe('2026-09-26');
      expect(today.to_date).toBe('2026-09-26');

      const yesterday = getPresetDateRange('yesterday', fixedDate);
      expect(yesterday.from_date).toBe('2026-09-25');
      expect(yesterday.to_date).toBe('2026-09-25');

      const thisMonth = getPresetDateRange('this_month', fixedDate);
      expect(thisMonth.from_date).toBe('2026-09-01');
      expect(thisMonth.to_date).toBe('2026-09-26');
    });

    test('getDateRangeLabel produces correct display string', () => {
      expect(getDateRangeLabel('all_time')).toBe('Date Range: All Time');
      expect(getDateRangeLabel('today')).toBe('Date Range: Today');
      expect(getDateRangeLabel('custom', '2026-09-08', '2026-09-26')).toBe(
        '8 Sep 2026 – 26 Sep 2026'
      );
    });
  });
});
