import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import { CompanyInfoSection } from '../CompanyInfoSection';

const baseProps = {
  profile: {} as any,
  isEditing: true,
  companyName: 'Acme',
  brandName: '',
  estdYear: '2015',
  industryType: 'Automotive',
  businessType: 'Partnership',
  operatingStates: 'Assam, Bihar',
  shippingVolume: '',
  primaryGoods: '',
  onCompanyNameChange: jest.fn(),
  onBrandNameChange: jest.fn(),
  onEstdYearChange: jest.fn(),
  onIndustryTypeChange: jest.fn(),
  onBusinessTypeChange: jest.fn(),
  onOperatingStatesChange: jest.fn(),
  onShippingVolumeChange: jest.fn(),
  onPrimaryGoodsChange: jest.fn(),
};

const render = (props: any = {}) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<CompanyInfoSection {...baseProps} {...props} />);
  });
  return tree;
};

const byTestId = (tree: any, id: string) => tree.root.findAllByProps({ testID: id });

describe('CompanyInfoSection', () => {
  it('renders master-data dropdowns for the three fields when press handlers are given (shipper)', () => {
    const onIndustryTypePress = jest.fn();
    const onBusinessTypePress = jest.fn();
    const onOperatingStatesPress = jest.fn();
    const tree = render({ onIndustryTypePress, onBusinessTypePress, onOperatingStatesPress });

    // Only the other 5 free-text fields remain as inputs
    expect(tree.root.findAllByType(TextInput)).toHaveLength(5);

    act(() => byTestId(tree, 'industry-type-dropdown')[0].props.onPress());
    act(() => byTestId(tree, 'business-type-dropdown')[0].props.onPress());
    act(() => byTestId(tree, 'operating-states-dropdown')[0].props.onPress());
    expect(onIndustryTypePress).toHaveBeenCalledTimes(1);
    expect(onBusinessTypePress).toHaveBeenCalledTimes(1);
    expect(onOperatingStatesPress).toHaveBeenCalledTimes(1);

    const text = tree.root
      .findAllByType('Text' as any)
      .map((n: any) => n.props.children)
      .flat(Infinity)
      .join(' ');
    expect(text).toContain('Automotive');
    expect(text).toContain('Partnership');
    expect(text).toContain('2 selected');
    expect(text).toContain('Assam');
  });

  it('keeps free-text inputs by default (transporter unchanged)', () => {
    const tree = render();
    expect(tree.root.findAllByType(TextInput)).toHaveLength(8);
    expect(byTestId(tree, 'industry-type-dropdown')).toHaveLength(0);
  });
});
