import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => ({ params: { loadId: 'load-1', loadNumber: 'LD20260724002' } }),
}));
jest.mock('../../../components/shipments/ShipmentsHeader', () => 'ShipmentsHeader');
jest.mock('../../../components/ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
jest.mock('../../../components/shipments/DocumentPreviewModal', () => 'DocumentPreviewModal');

// Trimmed GET /api/loads/{id} for LD20260724002: quoted 4000 + detention 200, nothing paid.
// quotes[0].balance_amount (2800) is the after-advance balance and must NOT be shown as remaining.
let mockLoadDetails: any = {
  _id: 'load-1',
  load_number: 'LD20260724002',
  total_detention_charge: 200,
  payment_details: {
    Quoated_amount: 4000.0,
    total_amount: 4200.0,
    total_detention_charge: 200,
    total_received_amount: 0,
    remaining_amount: 4200.0,
  },
  quotes: [{ total_amount: 4000.0, advance_amount: 1200.0, balance_amount: 2800.0 }],
};

const mockStable: Record<string, any> = {};
jest.mock('../../../hooks/payments/useAddPayment', () => ({
  useLoadIdList: () =>
    (mockStable.list ??= { data: [{ load_id: 'load-1', load_number: 'LD20260724002' }], isLoading: false }),
  useSelectedLoadDetails: () => ({ data: mockLoadDetails, isLoading: false, isError: false, refetch: jest.fn() }),
  useInitiatePaymentMutation: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useUpdateDetentionChargeMutation: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('../../../hooks/payments/usePaymentHistory', () => ({
  usePaymentHistory: () => (mockStable.history ??= { data: { payments: [] }, isLoading: false, refetch: jest.fn() }),
}));

import { AddPaymentScreen } from '../AddPaymentScreen';

const amountAfter = (tree: any, label: string) => {
  const texts = tree.root
    .findAllByType('Text' as any)
    .map((n: any) => [].concat(n.props.children).flat(Infinity).join(''));
  const i = texts.indexOf(label);
  return i >= 0 ? texts[i + 1] : undefined;
};

describe('AddPaymentScreen amounts', () => {
  it('uses payment_details: remaining equals quoted + detention when nothing is paid', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<AddPaymentScreen />);
    });
    expect(amountAfter(tree, 'Quoted Amount')).toBe('Rs. 4,000');
    expect(amountAfter(tree, 'Detention Amount')).toBe('Rs. 200');
    expect(amountAfter(tree, 'Amount Paid')).toBe('Rs. 0');
    expect(amountAfter(tree, 'Remaining Amount')).toBe('Rs. 4,200');
  });

  it('uses the accepted amount and received total when part is paid', () => {
    mockLoadDetails = {
      _id: 'load-1',
      load_number: 'LD20261007001',
      payment_details: {
        Quoated_amount: 75000,
        total_amount: 82000,
        total_detention_charge: 7000,
        total_received_amount: 22500.0,
        remaining_amount: 59500.0,
      },
      // first quote differs from the accepted one
      quotes: [{ total_amount: 77000.0, balance_amount: 53900.0 }],
    };
    let tree: any;
    act(() => {
      tree = renderer.create(<AddPaymentScreen />);
    });
    expect(amountAfter(tree, 'Quoted Amount')).toBe('Rs. 75,000');
    expect(amountAfter(tree, 'Detention Amount')).toBe('Rs. 7,000');
    expect(amountAfter(tree, 'Amount Paid')).toBe('Rs. 22,500');
    expect(amountAfter(tree, 'Remaining Amount')).toBe('Rs. 59,500');
  });
});
