import shipmentsApi from '../shipmentsApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('shipmentsApi.getActiveShipments', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls /shipments/active with page=1, per_page=10, sort_order=desc by default', async () => {
    const mockResponseData = {
      success: true,
      data: [
        {
          id: 'LR-2025-103',
          load_number: 'LR-2025-103',
          type_of_material: 'Chemicals',
          status: 'In Transit',
          source_city: 'Delhi',
          destination_city: 'Mumbai',
        },
      ],
    };

    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: mockResponseData,
    });

    const result = await shipmentsApi.getActiveShipments({
      page: 1,
      per_page: 10,
      sort_order: 'desc',
    });

    expect(axiosClient.get).toHaveBeenCalledTimes(1);
    expect(axiosClient.get).toHaveBeenCalledWith('/shipments/active', {
      params: {
        page: 1,
        per_page: 10,
        sort_order: 'desc',
      },
    });

    expect(result).toEqual(mockResponseData);
  });

  it('passes search, from_date, and to_date when provided', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: { success: true, data: [] },
    });

    await shipmentsApi.getActiveShipments({
      page: 2,
      per_page: 10,
      sort_order: 'desc',
      search: 'Chemicals',
      from_date: '2026-09-01',
      to_date: '2026-09-29',
    });

    expect(axiosClient.get).toHaveBeenCalledWith('/shipments/active', {
      params: {
        page: 2,
        per_page: 10,
        sort_order: 'desc',
        search: 'Chemicals',
        from_date: '2026-09-01',
        to_date: '2026-09-29',
      },
    });
  });
});

describe('shipmentsApi.getCompletedShipments', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls /shipments/completed with page=1, per_page=10, sort_order=desc by default', async () => {
    const mockCompletedData = {
      success: true,
      data: [
        {
          id: 'LR-2025-103',
          load_number: 'LR-2025-103',
          type_of_material: 'Steel Coils',
          status: 'Delayed',
          source_city: 'Delhi',
          destination_city: 'Mumbai',
        },
      ],
    };

    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: mockCompletedData,
    });

    const result = await shipmentsApi.getCompletedShipments({
      page: 1,
      per_page: 10,
      sort_order: 'desc',
    });

    expect(axiosClient.get).toHaveBeenCalledTimes(1);
    expect(axiosClient.get).toHaveBeenCalledWith('/shipments/completed', {
      params: {
        page: 1,
        per_page: 10,
        sort_order: 'desc',
      },
    });
    expect(result).toEqual(mockCompletedData);
  });

  it('passes search, from_date, and to_date when provided', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: { success: true, data: [] },
    });

    await shipmentsApi.getCompletedShipments({
      page: 1,
      per_page: 20,
      sort_order: 'desc',
      search: 'Steel',
      from_date: '2026-01-01',
      to_date: '2026-12-31',
    });

    expect(axiosClient.get).toHaveBeenCalledWith('/shipments/completed', {
      params: {
        page: 1,
        per_page: 20,
        sort_order: 'desc',
        search: 'Steel',
        from_date: '2026-01-01',
        to_date: '2026-12-31',
      },
    });
  });
});

describe('shipmentsApi.getPODShipments', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls /shipments/pod with page=1, per_page=10, sort_order=desc by default', async () => {
    const mockPodData = {
      success: true,
      data: [
        {
          _id: '6abca11a6a8fdd30a448ebd9',
          id: 'LD20260811001',
          load_id: 'LD20260811001',
          approval_status: 'Pending',
        },
      ],
    };

    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: mockPodData,
    });

    const result = await shipmentsApi.getPODShipments({
      page: 1,
      per_page: 10,
      sort_order: 'desc',
    });

    expect(axiosClient.get).toHaveBeenCalledWith('/shipments/pod', {
      params: {
        page: 1,
        per_page: 10,
        sort_order: 'desc',
      },
    });
    expect(result).toEqual(mockPodData);
  });
});

describe('shipmentsApi.postPODAction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends POST /shipments/{shipmentId}/pod/action for approval', async () => {
    const mockSuccessResponse = {
      success: true,
      message: 'POD approved successfully',
    };

    (axiosClient.post as jest.Mock).mockResolvedValueOnce({
      data: mockSuccessResponse,
    });

    const result = await shipmentsApi.postPODAction('6abca11a6a8fdd30a448ebd9', {
      action: 'approve',
      remark: 'Looks good',
    });

    expect(axiosClient.post).toHaveBeenCalledWith(
      '/shipments/6abca11a6a8fdd30a448ebd9/pod/action',
      {
        action: 'approve',
        remark: 'Looks good',
      }
    );
    expect(result).toEqual(mockSuccessResponse);
  });

  it('sends POST /shipments/{shipmentId}/pod/action for rejection with remark', async () => {
    const mockSuccessResponse = {
      success: true,
      message: 'POD rejected',
    };

    (axiosClient.post as jest.Mock).mockResolvedValueOnce({
      data: mockSuccessResponse,
    });

    const result = await shipmentsApi.postPODAction('6abca11a6a8fdd30a448ebd9', {
      action: 'reject',
      remark: 'POD document is unclear',
    });

    expect(axiosClient.post).toHaveBeenCalledWith(
      '/shipments/6abca11a6a8fdd30a448ebd9/pod/action',
      {
        action: 'reject',
        remark: 'POD document is unclear',
      }
    );
    expect(result).toEqual(mockSuccessResponse);
  });

  it('throws an error if shipmentId is empty', async () => {
    await expect(
      shipmentsApi.postPODAction('', { action: 'approve' })
    ).rejects.toThrow('Valid shipment ID is required for POD action');
  });
});

