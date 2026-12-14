import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));
jest.mock('../../ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
jest.mock('../../ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));

const profile = {
  first_name: 'Vaishali',
  company_info: {
    company_legal_name: 'Acme Logistics',
    industry_type_id: 'ind-1',
    business_type_id: 'bus-1',
    operating_states: [{ id: 'st-1', name: 'Assam' }],
  },
};

jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({ data: profile, isLoading: false, isFetching: false, isError: false }),
}));

const mockMutate = jest.fn();
jest.mock('../../../hooks/user/useUpdateUserProfileMutation', () => ({
  useUpdateUserProfileMutation: () => ({ mutate: mockMutate, isPending: false }),
}));

jest.mock('../../../hooks/master/useCompanyMasters', () => ({
  useIndustryTypes: () => ({ data: [{ id: 'ind-1', name: 'Automotive' }, { id: 'ind-2', name: 'Chemical' }], isLoading: false }),
  useBusinessTypes: () => ({ data: [{ id: 'bus-1', name: 'Partnership' }, { id: 'bus-2', name: 'LLP' }], isLoading: false }),
  useStates: () => ({ data: [{ id: 'st-1', name: 'Assam' }, { id: 'st-2', name: 'Bihar' }], isLoading: false }),
}));

import { ShipperProfile } from '../ShipperProfile';

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => n.props.children).flat(Infinity).join(' ');

const pressText = (tree: any, label: string) => {
  const node = tree.root
    .findAll((n: any) => typeof n.props.onPress === 'function' && n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === label))
    .pop();
  act(() => node.props.onPress());
};

const pickers = (tree: any) => tree.root.findAll((n: any) => n.props.title && n.props.items && n.props.onSelect);

describe('ShipperProfile company save', () => {
  beforeEach(() => mockMutate.mockClear());

  it('shows master names instead of placeholder labels', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<ShipperProfile />);
    });
    const text = textOf(tree);
    expect(text).toContain('Automotive');
    expect(text).toContain('Partnership');
    expect(text).not.toContain('Automobiles');
    expect(text).not.toContain('Corporate');
  });

  it('sends master IDs as form fields when the dropdown selections change', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<ShipperProfile />);
    });
    pressText(tree, 'Edit');

    const [industry, business, states] = pickers(tree);
    act(() => industry.props.onSelect({ id: 'ind-2', label: 'Chemical' }));
    act(() => business.props.onSelect({ id: 'bus-2', label: 'LLP' }));
    act(() => states.props.onSelect({ id: 'st-2', label: 'Bihar' }));

    pressText(tree, 'Save Profile');
    expect(mockMutate).toHaveBeenCalledTimes(1);
    const fd = mockMutate.mock.calls[0][0] as any;
    const parts = fd._parts ?? Array.from(fd.entries());
    expect(parts).toEqual([
      ['industry_type_id', 'ind-2'],
      ['business_type_id', 'bus-2'],
      ['operating_state_ids', 'st-1'],
      ['operating_state_ids', 'st-2'],
    ]);
  });
});
