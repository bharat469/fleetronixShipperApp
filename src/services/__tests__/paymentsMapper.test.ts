import {
  mapPaymentHistoryResponse,
  formatPaymentAmount,
  normalizePaymentMode,
  normalizePaymentStatus,
} from '../paymentsMapper';

describe('paymentsMapper', () => {
  describe('formatPaymentAmount', () => {
    it('formats numeric amounts as Indian Rupees', () => {
      expect(formatPaymentAmount(6600)).toBe('Rs. 6600');
      expect(formatPaymentAmount(10000)).toBe('Rs. 10000');
      expect(formatPaymentAmount(7500.5)).toBe('Rs. 7500.50');
      expect(formatPaymentAmount('18000')).toBe('Rs. 18000');
    });

    it('handles null, undefined and invalid amounts gracefully', () => {
      expect(formatPaymentAmount(null)).toBe('Rs. 0');
      expect(formatPaymentAmount(undefined)).toBe('Rs. 0');
      expect(formatPaymentAmount('invalid')).toBe('Rs. 0');
    });
  });

  describe('normalizePaymentMode', () => {
    it('normalizes modes to uppercase with underscores matching screenshot', () => {
      expect(normalizePaymentMode('upi')).toBe('UPI');
      expect(normalizePaymentMode('UPI')).toBe('UPI');
      expect(normalizePaymentMode('neft_rtgs')).toBe('NEFT_RTGS');
      expect(normalizePaymentMode('NEFT / RTGS')).toBe('NEFT_RTGS');
      expect(normalizePaymentMode('bank transfer')).toBe('BANK_TRANSFER');
      expect(normalizePaymentMode('cash')).toBe('CASH');
    });

    it('defaults to UPI when empty', () => {
      expect(normalizePaymentMode('')).toBe('UPI');
      expect(normalizePaymentMode(null)).toBe('UPI');
    });
  });

  describe('normalizePaymentStatus', () => {
    it('correctly maps completed statuses', () => {
      expect(normalizePaymentStatus('Completed')).toEqual({
        status: 'Completed',
        statusType: 'completed',
        isCompleted: true,
      });
      expect(normalizePaymentStatus('paid')).toEqual({
        status: 'Completed',
        statusType: 'completed',
        isCompleted: true,
      });
    });

    it('correctly maps pending statuses', () => {
      expect(normalizePaymentStatus('pending')).toEqual({
        status: 'Pending',
        statusType: 'pending',
        isCompleted: false,
      });
    });

    it('correctly maps failed statuses', () => {
      expect(normalizePaymentStatus('failed')).toEqual({
        status: 'Failed',
        statusType: 'failed',
        isCompleted: false,
      });
    });
  });

  describe('mapPaymentHistoryResponse', () => {
    it('maps items matching the reference screenshot exactly', () => {
      const mockApiResponse = {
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
          {
            _id: 'pmt-2',
            load_number: 'LD20260819001',
            amount_paid: 10000,
            payment_mode: 'UPI',
            status: 'Completed',
            shipper_name: 'Om Mishra',
            org_name: 'OM Mishra Pvt Ltd',
          },
          {
            _id: 'pmt-3',
            load_number: 'LD20260730003',
            amount_paid: 7500,
            payment_mode: 'NEFT_RTGS',
            status: 'Completed',
            shipper_name: 'Saqib Chaudhary',
            org_name: 'Maersk Pvt Ltd',
          },
        ],
      };

      const result = mapPaymentHistoryResponse(mockApiResponse);
      expect(result).toHaveLength(3);

      const first = result[0];
      expect(first.loadNumber).toBe('LD20260807002');
      expect(first.formattedAmount).toBe('Rs. 6600');
      expect(first.amount).toBe(6600);
      expect(first.paymentMode).toBe('UPI');
      expect(first.status).toBe('Completed');
      expect(first.isCompleted).toBe(true);
      expect(first.shipperName).toBe('Saqib Chaudhary');
      expect(first.organizationName).toBe('Maersk Pvt Ltd');

      const second = result[1];
      expect(second.loadNumber).toBe('LD20260819001');
      expect(second.formattedAmount).toBe('Rs. 10000');
      expect(second.shipperName).toBe('Om Mishra');

      const third = result[2];
      expect(third.loadNumber).toBe('LD20260730003');
      expect(third.formattedAmount).toBe('Rs. 7500');
      expect(third.paymentMode).toBe('NEFT_RTGS');
    });

    it('handles nested data structures and fallbacks', () => {
      const mockNestedResponse = {
        data: {
          items: [
            {
              id: 'nested-1',
              load_no: 'LD20260724004',
              amount: '18000',
              payment_type: 'UPI',
              payment_status: 'paid',
              shipper: {
                name: 'Saqib Chaudhary',
                company_name: 'Maersk Pvt Ltd',
              },
            },
          ],
        },
      };

      const result = mapPaymentHistoryResponse(mockNestedResponse);
      expect(result).toHaveLength(1);
      expect(result[0].loadNumber).toBe('LD20260724004');
      expect(result[0].formattedAmount).toBe('Rs. 18000');
      expect(result[0].paymentMode).toBe('UPI');
      expect(result[0].isCompleted).toBe(true);
      expect(result[0].shipperName).toBe('Saqib Chaudhary');
      expect(result[0].organizationName).toBe('Maersk Pvt Ltd');
    });

    it('handles empty response gracefully', () => {
      expect(mapPaymentHistoryResponse(null)).toEqual([]);
      expect(mapPaymentHistoryResponse({})).toEqual([]);
      expect(mapPaymentHistoryResponse({ data: [] })).toEqual([]);
    });
  });
});
