import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
const mockInvalidate = jest.fn().mockResolvedValue(undefined);
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('../../../components/shipments/ShipmentsHeader', () => 'ShipmentsHeader');
jest.mock('../../../components/shipments/ShipmentsToolbar', () => 'ShipmentsToolbar');
jest.mock('../../../components/payments/PaymentsFilterModal', () => 'PaymentsFilterModal');

let mockRole = 'transporter';
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => mockRole }));

const mockConfirmPayment = jest.fn().mockResolvedValue({ success: true });
jest.mock('../../../api/loadsApi', () => ({
  confirmPayment: (...args: any[]) => mockConfirmPayment(...args),
}));
const mockRefetchHistory = jest.fn().mockResolvedValue({});

// GET /api/loads/payment_history items (shape from the live API)
const mockRawPayments = [
  {
    payment_id: 'p-init',
    load_id: 'load-1',
    load_number: 'LD20261008001',
    amount: 1200.0,
    status: 'initiated',
    payment_type: 'advance',
    payment_method: 'upi',
    shipper_name: 'Ravi Sharma',
    shipper_company_name: 'Ravi Traders',
  },
  {
    payment_id: 'p-done',
    load_id: 'load-2',
    load_number: 'LD20261026006',
    amount: 2100.0,
    status: 'completed',
    payment_type: 'advance',
    payment_method: 'upi',
    shipper_name: 'Ravi Sharma',
    shipper_company_name: 'Ravi Traders',
  },
];

const mockHistory: any = {};
jest.mock('../../../hooks/payments/usePaymentHistory', () => ({
  PAYMENT_HISTORY_QUERY_KEY: 'payment-history',
  usePaymentHistory: () => {
    if (!mockHistory.value) {
      const { mapPaymentItem } = require('../../../services/paymentsMapper');
      mockHistory.value = {
        data: { payments: mockRawPayments.map((p: any, i: number) => mapPaymentItem(p, i)) },
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: mockRefetchHistory,
      };
    }
    return mockHistory.value;
  },
}));

import { PaymentsScreen } from '../PaymentsScreen';

const approveButtons = (tree: any) =>
  tree.root.findAll(
    (n: any) => typeof n.props.testID === 'string' && n.props.testID.startsWith('payment-approve-') && n.props.onPress
  );

describe('Payments: transporter approves shipper-initiated payments', () => {
  beforeEach(() => {
    mockConfirmPayment.mockClear();
    mockRefetchHistory.mockClear();
    mockInvalidate.mockClear();
    mockRole = 'transporter';
  });

  it('shows Approve only on the initiated payment for a transporter', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<PaymentsScreen />);
    });
    const { mapPaymentItem } = require('../../../services/paymentsMapper');
    const initiatedId = mapPaymentItem(mockRawPayments[0], 0).id;
    const completedId = mapPaymentItem(mockRawPayments[1], 1).id;
    const ids = new Set(approveButtons(tree).map((b: any) => b.props.testID));
    expect([...ids]).toEqual([`payment-approve-${initiatedId}`]);
    expect(ids.has(`payment-approve-${completedId}`)).toBe(false);
  });

  it('approves via POST /loads/{load_id}/confirm-payment {payment_id, status: success}, then reloads history', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, _msg, buttons?: any) => {
      if (title === 'Approve Payment') buttons?.find((b: any) => b.text === 'Approve')?.onPress?.();
    });
    let tree: any;
    act(() => {
      tree = renderer.create(<PaymentsScreen />);
    });
    await act(async () => {
      approveButtons(tree)[0].props.onPress();
    });
    expect(mockConfirmPayment).toHaveBeenCalledWith('load-1', 'p-init', 'success');
    // GET /loads/payment_history?page=1&per_page=10 is fetched again
    expect(mockRefetchHistory).toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith('Payment Approved', expect.any(String));
    alertSpy.mockRestore();
  });

  it('shows no Approve button to a shipper', () => {
    mockRole = 'shipper';
    let tree: any;
    act(() => {
      tree = renderer.create(<PaymentsScreen />);
    });
    expect(approveButtons(tree)).toHaveLength(0);
  });
});
