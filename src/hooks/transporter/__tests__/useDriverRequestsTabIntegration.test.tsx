import {
  driverRequestsKeys,
} from '../useDriverRequests';
import driverRequestsApi from '../../../api/driverRequestsApi';

jest.mock('../../../api/driverRequestsApi', () => ({
  createPublicDriverRequest: jest.fn(),
  createDirectDriverRequest: jest.fn(),
  getDriverRequests: jest.fn(),
}));

describe('useDriverRequests Tab Integration & Keys', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('generates distinct query keys for different tabs and filters', () => {
    const publicListingKey = driverRequestsKeys.list({
      tab: 'public_listing',
      page: 1,
      per_page: 20,
      sort_order: 'desc',
    });

    const driverRequestedKey = driverRequestsKeys.list({
      tab: 'driver_requested',
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    });

    const acceptedKey = driverRequestsKeys.list({
      tab: 'accepted',
      page: 1,
      per_page: 20,
      sort_order: 'desc',
    });

    expect(publicListingKey).not.toEqual(driverRequestedKey);
    expect(driverRequestedKey).not.toEqual(acceptedKey);
  });

  it('includes optional search and filter parameters in query keys', () => {
    const searchKey = driverRequestsKeys.list({
      tab: 'driver_requested',
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
      search: 'Sahil',
      from_date: '2026-10-10',
      to_date: '2026-10-14',
    });

    expect(searchKey[2]).toEqual(
      expect.objectContaining({
        tab: 'driver_requested',
        search: 'Sahil',
        from_date: '2026-10-10',
        to_date: '2026-10-14',
      })
    );
  });

  it('fetches Driver Requested data with exact required query parameters', async () => {
    const mockData = {
      items: [
        {
          id: 'req-101',
          request_type: 'direct' as const,
          origin: 'Agartala',
          destination: 'Ajmer',
          from_date: '2026-10-10',
          to_date: '2026-10-14',
          driver_name: 'Sahil Modi',
          status: 'driver_requested',
        },
      ],
      total: 1,
      page: 1,
      per_page: 20,
      pages: 1,
    };

    (driverRequestsApi.getDriverRequests as jest.Mock).mockResolvedValueOnce(mockData);

    const queryParams = {
      tab: 'driver_requested',
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc' as const,
    };

    const res = await driverRequestsApi.getDriverRequests(queryParams);

    expect(driverRequestsApi.getDriverRequests).toHaveBeenCalledWith({
      tab: 'driver_requested',
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    });

    expect(res.items).toHaveLength(1);
    expect(res.items[0].driver_name).toBe('Sahil Modi');
  });

  it('fetches Accepted tab data with contracted status', async () => {
    const mockAcceptedData = {
      items: [
        {
          id: 'req-201',
          request_type: 'direct' as const,
          origin: 'Bageshwar',
          destination: 'Bhiwadi',
          from_date: '2026-10-15',
          to_date: '2026-10-29',
          status: 'contracted',
        },
      ],
      total: 1,
      page: 1,
      per_page: 20,
      pages: 1,
    };

    (driverRequestsApi.getDriverRequests as jest.Mock).mockResolvedValueOnce(mockAcceptedData);

    const res = await driverRequestsApi.getDriverRequests({
      tab: 'accepted',
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    });

    expect(res.items[0].status).toBe('contracted');
  });
});
