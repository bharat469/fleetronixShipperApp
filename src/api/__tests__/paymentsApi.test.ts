import paymentsApi from '../paymentsApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('paymentsApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPaymentHistory', () => {
    it('calls GET /loads/payment_history with default page=1 and per_page=10', async () => {
      const mockResponseData = {
        success: true,
        data: [
          {
            _id: 'pmt-1',
            load_number: 'LD20260807002',
            amount_paid: 6600,
            payment_mode: 'UPI',
            status: 'Completed',
            shipper_name: 'Saqib Chaudhary',
            org_name: 'Maersk Pvt Ltd',
          },
        ],
        pagination: {
          page: 1,
          per_page: 10,
          total: 1,
        },
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: mockResponseData,
      });

      const result = await paymentsApi.getPaymentHistory();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/payment_history', {
        params: {
          page: 1,
          per_page: 10,
        },
        headers: {
          accept: '*/*',
        },
      });
      expect(result).toEqual(mockResponseData);
    });

    it('passes search, status, and sort parameters when provided', async () => {
      const mockResponseData = {
        success: true,
        data: [],
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: mockResponseData,
      });

      await paymentsApi.getPaymentHistory({
        page: 2,
        per_page: 20,
        search: 'LD2026',
        status: 'completed',
        payment_mode: 'UPI',
        sort_order: 'desc',
        sort_by: 'date',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/payment_history', {
        params: {
          page: 2,
          per_page: 20,
          search: 'LD2026',
          status: 'completed',
          payment_mode: 'UPI',
          sort_order: 'desc',
          sort_by: 'date',
        },
        headers: {
          accept: '*/*',
        },
      });
    });
  });

  describe('getLoadIdList', () => {
    it('calls GET /loads/load_id_list and returns array of loads', async () => {
      const mockList = [
        { _id: '6a63165cc0272df43d8fd16b', load_number: 'LD20260724002' },
        { _id: '6a63165cc0272df43d8fd16c', load_number: 'LD20260724003' },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockList },
      });

      const result = await paymentsApi.getLoadIdList();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/load_id_list', {
        headers: { accept: '*/*' },
      });
      expect(result).toEqual(mockList);
    });
  });

  describe('getLoadDetails', () => {
    it('calls GET /loads/:loadId and returns details', async () => {
      const mockDetails = {
        _id: '6a63165cc0272df43d8fd16b',
        load_number: 'LD20260724002',
        quoted_amount: 4000,
        amount_paid: 0,
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockDetails },
      });

      const result = await paymentsApi.getLoadDetails('6a63165cc0272df43d8fd16b');

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/6a63165cc0272df43d8fd16b', {
        headers: { accept: '*/*' },
      });
      expect(result).toEqual(mockDetails);
    });
  });

  describe('initiatePayment', () => {
    it('calls POST /loads/:loadId/initiate-payment with payload', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Payment initiated' },
      });

      const result = await paymentsApi.initiatePayment('6a63165cc0272df43d8fd16b', {
        loadId: '6a63165cc0272df43d8fd16b',
        amount: 20000,
        payment_type: 'advance',
        payment_method: 'upi',
      });

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/loads/6a63165cc0272df43d8fd16b/initiate-payment',
        {
          loadId: '6a63165cc0272df43d8fd16b',
          amount: 20000,
          payment_type: 'advance',
          payment_method: 'upi',
        },
        {
          headers: { accept: '*/*' },
        }
      );
      expect(result).toEqual({ success: true, message: 'Payment initiated' });
    });
  });

  describe('updateDetentionCharge', () => {
    it('calls POST /loads/update/detention/charge with payload', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Detention charge updated' },
      });

      const result = await paymentsApi.updateDetentionCharge({
        load_id: '6a63165cc0272df43d8fd16b',
        charge_type: 'per_day',
        total_extra_charge: '200',
      });

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/loads/update/detention/charge',
        {
          load_id: '6a63165cc0272df43d8fd16b',
          charge_type: 'per_day',
          total_extra_charge: '200',
        },
        {
          headers: {
            accept: '*/*',
            'Content-Type': 'application/json',
          },
        }
      );
      expect(result).toEqual({ success: true, message: 'Detention charge updated' });
    });
  });
});

