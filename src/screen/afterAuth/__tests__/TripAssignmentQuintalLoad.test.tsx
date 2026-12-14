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
const mockLoad = { _id: 'load-1', load_number: 'LD20261008001', max_payload: 50.0, load_unit: 3, shipper_company_name: 'Local Aggregator' };
const mockTrips: any[] = [];
const mockFleet = [{ id: 'fleet-1', vehicle_registration_no: 'UP14AB1234', max_payload: 400.0, max_payload_unit: 2 }];
const mockDrivers = [
  { id: 'drv-managed', full_name: 'Ram', driver_source: 'managed' },
  { id: 'drv-self', full_name: 'Shyam', driver_source: 'self' },
];
const mockAssign = jest.fn().mockResolvedValue({});
// GET /loads/{id}/all_trip refetch (returns the trips list as React Query would)
const mockRefetchTrips = jest.fn((..._args: any[]): Promise<any> => Promise.resolve({ data: mockTrips }));
const mockStable: Record<string, any> = {};
const mockQuery = (key: string, data: any) =>
  (mockStable[key] ??= { data, isLoading: false, isError: false, refetch: () => Promise.resolve() });

jest.mock('../../../hooks/loads/useTripAssignment', () => ({
  useLoadDetails: () => mockQuery('load', mockLoad),
  useLoadTrips: () =>
    (mockStable.trips ??= {
      data: mockTrips,
      isLoading: false,
      isError: false,
      refetch: (...args: any[]) => mockRefetchTrips(...args),
    }),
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

describe('Trip Assignment: Quintal load with a Ton-rated vehicle', () => {
  const allTexts = (tree: any): string[] =>
    tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join(''));

  it('keeps load quantities in Quintal and shows the vehicle capacity as the API returns it', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    expect(allTexts(tree)).toContain('50 Quintal');

    pressByText(tree, 'Select Vehicle Type');
    pressByText(tree, 'Bulker');
    pressByText(tree, 'Select Vehicle Number');
    // 400 Ton vehicle listed as returned, not converted to Quintal
    expect(allTexts(tree).some((t) => t.includes('400 Ton'))).toBe(true);
    expect(allTexts(tree).some((t) => t.includes('4000 Quintal'))).toBe(false);

    pressByText(tree, 'UP14AB1234');
    expect(tree.root.findAllByProps({ testID: 'trip-load-capacity' })[0].props.value).toBe('400');
    expect(allTexts(tree)).toContain('Ton');
    expect(allTexts(tree).join(' ')).toContain('Actual Material Loaded (Quintal)');
  });
});
