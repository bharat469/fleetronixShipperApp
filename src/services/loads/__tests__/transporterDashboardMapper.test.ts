import { mapTransporterDashboardResponse, extractNumericValue, extractChangeInfo } from '../transporterDashboardMapper';
import { TransporterDashboardRawResponse } from '../../../types/loads/transporterDashboard';

describe('transporterDashboardMapper', () => {
  test('extractNumericValue correctly parses numbers, strings, and objects', () => {
    expect(extractNumericValue(5)).toBe(5);
    expect(extractNumericValue('5')).toBe(5);
    expect(extractNumericValue('₹86,100')).toBe(86100);
    expect(extractNumericValue('₹18,550')).toBe(18550);
    expect(extractNumericValue({ value: 12 })).toBe(12);
    expect(extractNumericValue({ count: 7 })).toBe(7);
    expect(extractNumericValue(null)).toBe(0);
    expect(extractNumericValue(undefined)).toBe(0);
  });

  test('extractChangeInfo extracts change text and direction', () => {
    expect(extractChangeInfo({ percentage_change: 12, change_type: 'increase' })).toEqual({
      changeText: '+12%',
      isPositive: true,
    });
    expect(extractChangeInfo({ percentage_change: -5, change_type: 'decrease' })).toEqual({
      changeText: '-5%',
      isPositive: false,
    });
    expect(extractChangeInfo(5)).toEqual({});
  });

  test('mapTransporterDashboardResponse maps 5 metric cards properly', () => {
    const mockResponse: TransporterDashboardRawResponse = {
      success: true,
      message: 'Success',
      data: {
        total_fleets: 5,
        pending_quotations: 1,
        active_shipments: 2,
        total_earnings: 86100,
        driver_expense: 18550,
      },
    };

    const result = mapTransporterDashboardResponse(mockResponse);

    expect(result.totalFleets.value).toBe(5);
    expect(result.totalFleets.formattedValue).toBe('5');

    expect(result.pendingQuotations.value).toBe(1);
    expect(result.pendingQuotations.formattedValue).toBe('1');

    expect(result.activeShipmentsCount.value).toBe(2);
    expect(result.activeShipmentsCount.formattedValue).toBe('2');

    expect(result.totalEarnings.value).toBe(86100);
    expect(result.totalEarnings.formattedValue).toBe('₹86,100');

    expect(result.driverExpense.value).toBe(18550);
    expect(result.driverExpense.formattedValue).toBe('₹18,550');

    expect(result.cards.length).toBe(5);
    expect(result.cards.map((c) => c.key)).toEqual([
      'total_fleets',
      'pending_quotations',
      'active_shipments',
      'total_earnings',
      'driver_expense',
    ]);
  });

  test('mapTransporterDashboardResponse extracts active shipments from SAME api response', () => {
    const mockResponse: TransporterDashboardRawResponse = {
      success: true,
      data: {
        total_fleets: 3,
        active_shipments: [
          {
            id: 'ship-1',
            lr_number: 'LR-998877',
            shipper_name: 'Tata Steel',
            source_city: 'Mumbai',
            destination_city: 'Delhi',
            status: 'In Transit',
            distance: '1400 kms',
            progress: 0.6,
          },
        ],
      },
    };

    const result = mapTransporterDashboardResponse(mockResponse);
    expect(result.activeShipments.length).toBe(1);
    expect(result.activeShipments[0].lrNumber).toBe('LR-998877');
    expect(result.activeShipments[0].source).toBe('Mumbai');
    expect(result.activeShipments[0].destination).toBe('Delhi');
    expect(result.activeShipments[0].status).toBe('In Transit');
  });

  test('mapTransporterDashboardResponse handles empty/null response gracefully', () => {
    const result = mapTransporterDashboardResponse(null);
    expect(result.totalFleets.value).toBe(0);
    expect(result.pendingQuotations.value).toBe(0);
    expect(result.activeShipmentsCount.value).toBe(0);
    expect(result.totalEarnings.value).toBe(0);
    expect(result.driverExpense.value).toBe(0);
    expect(result.activeShipments).toEqual([]);
    expect(result.hasData).toBe(false);
  });
});
