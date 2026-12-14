import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
}));

const mockReplace = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace, goBack: mockGoBack }),
  useRoute: () => ({
    params: {
      loadId: 'load-1',
      load: {
        load_number: 'LD20261026003',
        source_city: 'Abohar',
        destination_city: 'Adilabad',
        transporter_name: 'Saqib Chaudhary',
        accepted_at: '2026-10-26T10:00:00+05:30',
      },
    },
  }),
}));

jest.mock('../../../hooks/loads/useTripAssignment', () => ({
  useLoadDetails: () => ({ data: undefined, isLoading: false }),
}));

jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({ data: { first_name: 'Vaishali', last_name: 'Chandna' } }),
}));

import { FreightAgreementScreen } from '../FreightAgreementScreen';

const allText = (tree: any) =>
  tree.root
    .findAllByType('Text' as any)
    .map((n: any) => n.props.children)
    .flat(Infinity)
    .join(' ');

const press = (tree: any, testID: string) => {
  const node = tree.root.findAllByProps({ testID })[0];
  act(() => node.props.onPress());
};

describe('FreightAgreementScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders agreement details from the load', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<FreightAgreementScreen />);
    });
    const text = allText(tree);
    expect(text).toContain('LD20261026003');
    expect(text).toContain('26/10/2026');
    expect(text).toContain('Vaishali Chandna (Shipper), Saqib Chaudhary (Transporter)');
    expect(text).toContain('Abohar');
    expect(text).toContain('Adilabad');
  });

  it('only continues to payment after the terms are accepted', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<FreightAgreementScreen />);
    });

    const agree = () => tree.root.findAllByProps({ testID: 'agreement-agree' })[0];
    expect(agree().props.disabled).toBe(true);

    press(tree, 'agreement-consent');
    expect(agree().props.disabled).toBe(false);

    press(tree, 'agreement-agree');
    expect(mockReplace).toHaveBeenCalledWith('AddPayment', {
      loadId: 'load-1',
      loadNumber: 'LD20261026003',
    });
  });
});
