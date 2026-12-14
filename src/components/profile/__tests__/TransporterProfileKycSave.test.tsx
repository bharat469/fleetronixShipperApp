import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Platform } from 'react-native';

const mockOpenDocumentPicker = jest.fn();
jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: () => mockOpenDocumentPicker(),
}));
jest.mock('../../ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
jest.mock('../../ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));
jest.mock('../AddFleetModal', () => 'AddFleetModal');
jest.mock('../../../hooks/fleet/useTransporterFleet', () => ({
  useTransporterFleet: () => ({ data: [], isLoading: false, refetch: jest.fn() }),
}));

// Mirrors GET /api/transporter/profile: KYC lives in kyc_approval, no flat kyc_status
const profile = {
  first_name: 'Test',
  last_name: 'Transporter',
  company_info: { company_legal_name: 'Test Transport Pvt Ltd', established_year: 2001 },
  legal_info: {},
  compliance: {},
  kyc_approval: { status: 'pending', remarks: null },
};

jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({ data: profile, isLoading: false, isFetching: false, isError: false, refetch: jest.fn() }),
}));

const mockMutateAsync = jest.fn().mockResolvedValue({});
jest.mock('../../../hooks/user/useUpdateUserProfileMutation', () => ({
  useUpdateUserProfileMutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

jest.mock('../../../hooks/master/useCompanyMasters', () => ({
  useIndustryTypes: () => ({ data: [], isLoading: false }),
  useBusinessTypes: () => ({ data: [], isLoading: false }),
  useStates: () => ({ data: [], isLoading: false }),
  useFleetSizes: () => ({ data: [], isLoading: false }),
}));

import { TransporterProfile } from '../TransporterProfile';

// Records parts exactly as React Native's FormData would receive them
class RecordingFormData {
  parts: [string, any][] = [];
  append(key: string, value: any) {
    this.parts.push([key, value]);
  }
}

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

describe('TransporterProfile KYC status and save', () => {
  const realFormData = (globalThis as any).FormData;
  beforeEach(() => {
    (globalThis as any).FormData = RecordingFormData;
    mockMutateAsync.mockClear();
  });
  afterAll(() => {
    (globalThis as any).FormData = realFormData;
  });

  it('shows the KYC status from kyc_approval instead of a hardcoded "Approved"', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterProfile />);
    });
    const text = textOf(tree);
    expect(text).toContain('pending');
    expect(text).not.toContain('Approved');
  });

  it('attaches picked documents as { uri, name, type } parts (no Blob) so Android can send them', async () => {
    mockOpenDocumentPicker.mockResolvedValue({
      uri: 'file:///data/user/0/app/cache/license.pdf',
      name: 'license.pdf',
      type: 'application/pdf',
    });
    const fetchSpy = jest.fn();
    (globalThis as any).fetch = fetchSpy;

    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterProfile />);
    });
    pressText(tree, 'Edit');

    const compliance = tree.root.findAll((n: any) => typeof n.props.onUploadPress === 'function')[0];
    act(() => compliance.props.onUploadPress('business_license'));
    const sheet = tree.root.findAll((n: any) => typeof n.props.onSelectDocument === 'function')[0];
    await act(async () => {
      await sheet.props.onSelectDocument();
    });

    await act(async () => {
      pressText(tree, 'Save Changes');
    });

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);
    const parts: [string, any][] = mockMutateAsync.mock.calls[0][0].parts;
    const file = parts.find(([k]) => k === 'business_license')?.[1];
    const pickedUri = 'file:///data/user/0/app/cache/license.pdf';
    expect(file).toEqual({
      uri: Platform.OS === 'android' ? pickedUri : pickedUri.replace('file://', ''),
      name: 'license.pdf',
      type: 'application/pdf',
    });
    // The file is no longer read into a Blob first
    expect(fetchSpy).not.toHaveBeenCalled();
    // After a successful save the local picks are cleared, so the cards show the refreshed server files
    const complianceAfterSave = tree.root.findAll((n: any) => n.props.pickedDocs && n.props.onUploadPress)[0];
    expect(complianceAfterSave.props.pickedDocs).toEqual({ gst: null, business_license: null, aadhar: null });
    expect(parts.find(([k]) => k === 'established_year')?.[1]).toBe('2001');
  });
});
