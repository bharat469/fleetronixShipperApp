import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));
jest.mock('../../ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
jest.mock('../../ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));
jest.mock('../AddFleetModal', () => 'AddFleetModal');
jest.mock('../../../hooks/fleet/useTransporterFleet', () => ({
  useTransporterFleet: () => ({ data: [], isLoading: false, refetch: jest.fn() }),
}));

// Shape mirrors GET /api/transporter/profile (values are placeholders)
const profile = {
  first_name: 'Test',
  last_name: 'Transporter',
  company_info: {
    company_legal_name: 'Test Transport Pvt Ltd',
    established_year: 2001,
    cin_number: 'U12345MH2001PTC000001',
    industry_type_id: 'ind-1',
    industry_type_name: 'Logistics & Transportation',
    business_type_id: 'bus-1',
    business_type_name: 'Private Limited Company',
    fleet_size_id: 'fs-1',
    fleet_size_name: '11–25 Trucks',
    operating_state_ids: ['st-1'],
    operating_states: [{ id: 'st-1', name: 'Andaman & Nicobar Islands' }],
  },
  legal_info: {
    gst_tax_id: '27AABCU9603R1ZX',
    bank_account_number: '123456789012',
    ifsc_code: 'HDFC0001234',
    upi_id: 'test@upi',
  },
  compliance: {},
  detention_charge_amount: 5000,
  detention_charge_unit: 'per_day',
};

jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({ data: profile, isLoading: false, isFetching: false, isError: false, refetch: jest.fn() }),
}));

const mockMutateAsync = jest.fn().mockResolvedValue({});
jest.mock('../../../hooks/user/useUpdateUserProfileMutation', () => ({
  useUpdateUserProfileMutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

// Masters not loaded yet → labels must come from the profile's *_name fields
jest.mock('../../../hooks/master/useCompanyMasters', () => ({
  useIndustryTypes: () => ({ data: [], isLoading: false }),
  useBusinessTypes: () => ({ data: [{ id: 'bus-2', name: 'LLP' }], isLoading: false }),
  useStates: () => ({ data: [], isLoading: false }),
  useFleetSizes: () => ({ data: [], isLoading: false }),
}));

import { TransporterProfile } from '../TransporterProfile';

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => n.props.children).flat(Infinity).join(' | ');

const pressText = (tree: any, label: string) => {
  const node = tree.root
    .findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === label)
    )
    .pop();
  act(() => node.props.onPress());
};

describe('TransporterProfile company details (web parity)', () => {
  it('shows the web transporter fields with values from the profile API', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterProfile />);
    });
    const text = textOf(tree);

    // Company Info
    expect(text).toContain('2001'); // Estd. Year from established_year
    expect(text).toContain('Logistics & Transportation');
    expect(text).toContain('Private Limited Company');
    expect(text).toContain('CIN Number');
    expect(text).toContain('Fleet Size*');
    expect(text).toContain('11–25 Trucks');
    expect(text).toContain('Andaman & Nicobar Islands');
    // Legal & Financial
    expect(text).toContain('UPI ID');
    expect(text).toContain('test@upi');
    // Post Detention Charges
    expect(text).toContain('Post Detention Charges');
    expect(text).toContain('5000');
    expect(text).toContain('Per Day');

    // Removed shipper-only / wrong fields
    expect(text).not.toContain('Brand Name');
    expect(text).not.toContain('Annual Shipping Volume');
    expect(text).not.toContain('Primary Goods');
    expect(text).not.toContain('Payment');
    expect(text).not.toContain('Automobiles');
    expect(text).not.toContain('Corporate');

    // CIN appears once (Company Info), not again under Legal & Financial
    expect(text.split('CIN Number').length - 1).toBe(1);
  });

  it('saves master IDs, UPI ID and detention charges per the transporter API', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterProfile />);
    });
    pressText(tree, 'Edit');

    const businessPicker = tree.root.findAll(
      (n: any) => n.props.title === 'Select Business Type' && typeof n.props.onSelect === 'function'
    )[0];
    act(() => businessPicker.props.onSelect({ id: 'bus-2', label: 'LLP' }));

    await act(async () => {
      pressText(tree, 'Save Changes');
    });

    const fd = mockMutateAsync.mock.calls[0][0] as any;
    const parts: [string, string][] = fd._parts ?? Array.from(fd.entries());
    const get = (k: string) => parts.filter(([key]) => key === k).map(([, v]) => v);

    expect(get('established_year')).toEqual(['2001']);
    expect(get('cin_number')).toEqual(['U12345MH2001PTC000001']);
    expect(get('industry_type_id')).toEqual(['ind-1']);
    expect(get('business_type_id')).toEqual(['bus-2']);
    expect(get('fleet_size_id')).toEqual(['fs-1']);
    expect(get('operating_state_ids')).toEqual(['st-1']);
    expect(get('upi_id')).toEqual(['test@upi']);
    expect(get('detention_charge_amount')).toEqual(['5000']);
    expect(get('detention_charge_unit')).toEqual(['per_day']);
    expect(get('brand_name')).toEqual([]);
  });
});
