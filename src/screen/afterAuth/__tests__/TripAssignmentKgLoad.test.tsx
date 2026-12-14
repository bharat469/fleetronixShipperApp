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
  useRoute: () => ({ params: { loadId: 'load-1' } }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../../../components/ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
const mockConfirmTripAssigned = jest.fn().mockResolvedValue({ success: true });
const mockDeleteTrip = jest.fn().mockResolvedValue({ success: true });
jest.mock('../../../api/loadsApi', () => ({
  confirmTripAssigned: (...args: any[]) => mockConfirmTripAssigned(...args),
  deleteTrip: (...args: any[]) => mockDeleteTrip(...args),
}));
jest.mock('../../../components/shipments/DocumentPreviewModal', () => 'DocumentPreviewModal');
jest.mock('../../../components/ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));

// 10 Ton load (load_unit 2) that already has one 4 Ton trip, in the real { trips } shape values
const mockLoad = { _id: 'load-1', load_number: 'LD1', max_payload: 2000, load_unit: 1, shipper_company_name: 'Acme' };
const mockTrips: any[] = [];
const mockFleet = [{ id: 'fleet-1', vehicle_registration_no: 'UP14AB1234', max_payload: 9, max_payload_unit: 2 }];
const mockDrivers = [
  { id: 'drv-managed', full_name: 'Ram', driver_source: 'managed' },
  { id: 'drv-self', full_name: 'Shyam', driver_source: 'self' },
];
const mockAssign = jest.fn().mockResolvedValue({});
const mockStable: Record<string, any> = {};
const mockQuery = (key: string, data: any) =>
  (mockStable[key] ??= { data, isLoading: false, isError: false, refetch: () => Promise.resolve() });

jest.mock('../../../hooks/loads/useTripAssignment', () => ({
  useLoadDetails: () => mockQuery('load', mockLoad),
  useLoadTrips: () => mockQuery('trips', mockTrips),
  useMasterVehicleTypes: () => mockQuery('vt', [{ id: 'vt-1', name: 'Bulker' }]),
  useMasterMaterialTypes: () => mockQuery('mt', [{ id: 'mt-1', name: 'Cement' }]),
  useAvailableDrivers: () => mockQuery('drivers', mockDrivers),
  useAvailableFleet: () => mockQuery('fleet', mockFleet),
  useAssignTripMutation: () => ({ mutateAsync: mockAssign, isPending: false }),
  useUpdateTripStatusMutation: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

import { TripAssignmentScreen } from '../TripAssignmentScreen';

class RecordingFormData {
  parts: [string, any][] = [];
  append(key: string, value: any) {
    this.parts.push([key, value]);
  }
}

const textOf = (node: any) =>
  node.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

const pressByText = (tree: any, label: string) => {
  const node = tree.root
    .findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === label)
    )
    .pop();
  if (!node) throw new Error(`No pressable with text "${label}"`);
  act(() => node.props.onPress());
};

const fillForm = (tree: any, driverLabel: string) => {
  pressByText(tree, 'Select Vehicle Type');
  pressByText(tree, 'Bulker');
  pressByText(tree, 'Select Vehicle Number');
  pressByText(tree, 'UP14AB1234');
  pressByText(tree, 'Select Material Type');
  pressByText(tree, 'Cement');
  pressByText(tree, 'Select Driver');
  pressByText(tree, driverLabel);
  const qtyInput = tree.root.findAll(
    (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
  )[0];
  act(() => qtyInput.props.onChangeText('6')); // entered in the load's unit (Ton)
};

describe('Trip Assignment: KG load on a Ton-rated vehicle (TRP-22)', () => {
  const realFormData = (globalThis as any).FormData;
  beforeEach(() => {
    (globalThis as any).FormData = RecordingFormData;
    mockAssign.mockClear();
  });
  afterAll(() => {
    (globalThis as any).FormData = realFormData;
  });

  it('keeps the load in KG instead of defaulting to Ton', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    pressByText(tree, 'Select Vehicle Type');
    pressByText(tree, 'Bulker');
    pressByText(tree, 'Select Vehicle Number');
    pressByText(tree, 'UP14AB1234');
    pressByText(tree, 'Select Material Type');
    pressByText(tree, 'Cement');
    pressByText(tree, 'Select Driver');
    pressByText(tree, 'Ram (managed)');

    const text = textOf(tree.root);
    expect(text).toContain('Actual Material Loaded (KG)');
    expect(text).not.toContain('Actual Material Loaded (Ton)');
    // 9 Ton vehicle shown as returned (9 Ton), not converted to KG
    expect(tree.root.findAllByProps({ testID: 'trip-load-capacity' })[0].props.value).toBe('9');

    const qtyInput = tree.root.findAll(
      (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
    )[0];
    act(() => qtyInput.props.onChangeText('1500'));
    await act(async () => {
      pressByText(tree, 'Assign');
    });

    const parts: [string, any][] = mockAssign.mock.calls[0][0].formData.parts;
    expect(parts.find(([k]) => k === 'actual_material_loaded')?.[1]).toBe('1500');
    expect(parts.find(([k]) => k === 'load_capacity')?.[1]).toBe('9');
  });
});
