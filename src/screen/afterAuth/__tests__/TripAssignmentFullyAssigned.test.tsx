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
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: { loadId: 'load-1' } }),
}));
const mockNavigate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../../../components/ImagePickerBottomSheet', () => 'ImagePickerBottomSheet');
const mockConfirmTripAssigned = jest.fn().mockResolvedValue({ success: true });
const mockDeleteTrip = jest.fn().mockResolvedValue({ success: true });
const mockUpdateTrip = jest.fn().mockResolvedValue({ success: true });
jest.mock('../../../api/loadsApi', () => ({
  confirmTripAssigned: (...args: any[]) => mockConfirmTripAssigned(...args),
  deleteTrip: (...args: any[]) => mockDeleteTrip(...args),
  updateTripHandover: (...args: any[]) => mockUpdateTrip(...args),
}));
jest.mock('../../../components/shipments/DocumentPreviewModal', () => 'DocumentPreviewModal');
jest.mock('../../../components/ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));

// 10 Ton load (load_unit 2) that already has one 4 Ton trip, in the real { trips } shape values
const mockLoad = { _id: 'load-1', load_number: 'LD1', max_payload: 10, load_unit: 2, shipper_company_name: 'Acme' };
const mockTrips = [
  {
    _id: 'aaaaaaaaaaaaaaaaaaaaaaa1',
    trip_number: 'TRIP-A',
    status: 'assigned',
    actual_material_loaded: '6',
    load_capacity: '9',
    vehicle_type_id: 'vt-1',
    vehicle_no: 'fleet-1',
    vehicle_registration_no: 'UP14AB1234',
    driver_id: 'drv-self',
    driver_name: 'Shyam',
    driver_source: 'self',
    material_type: 'Cement',
    amount: 1500,
  },
  { _id: 'aaaaaaaaaaaaaaaaaaaaaaa2', trip_number: 'TRIP-B', status: 'in_transit', actual_material_loaded: '4' },
];
const mockFleet = [{ id: 'fleet-1', vehicle_registration_no: 'UP14AB1234', max_payload: 9000, max_payload_unit: 1 }];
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

import { Alert } from 'react-native';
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

describe('Trip Assignment: whole load assigned (TRP-23)', () => {
  beforeEach(() => mockDeleteTrip.mockClear());

  it('shows no Moving/Delivered metric cards and no Start Load Movement / Change Status on trips', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    const text = textOf(tree.root);
    expect(text).not.toContain('Moving 🚚');
    expect(text).not.toContain('Delivered 🏁');
    expect(text).not.toContain('Start Load Movement');
    expect(text).not.toContain('Mark Delivered');
    expect(text).not.toContain('Change Status');
    // Still there
    expect(text).toContain('Target Load');
    expect(text).toContain('Assigned');
    expect(text).toContain('TRIP-A');
    expect(text).toContain('Delete');
    expect(text).toContain('Edit');
  });

  it('hides the assignment form and shows the fully-assigned note', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    expect(tree.root.findAllByProps({ testID: 'trip-fully-assigned' }).length).toBeGreaterThan(0);
    const text = textOf(tree.root);
    expect(text).toContain('Complete load assigned (10 Ton)');
    expect(text).not.toContain('Select Vehicle Type');
  });

  it('All Trip Assign on a fully assigned load confirms it and opens Active Shipments (TRP-26)', async () => {
    mockConfirmTripAssigned.mockClear();
    mockNavigate.mockClear();
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    const btn = tree.root.findAllByProps({ testID: 'trip-all-assign-btn' });
    expect(btn.length).toBeGreaterThan(0);
    await act(async () => {
      await btn[0].props.onPress();
    });
    expect(mockConfirmTripAssigned).toHaveBeenCalledWith('load-1');
    expect(mockNavigate).toHaveBeenCalledWith('HomeTabs', { screen: 'Shipments' });
  });

  it('offers Delete only on the not-yet-started trip and deletes it by trip id', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, _m, buttons?: any) => {
      if (title === 'Delete Trip') buttons?.find((b: any) => b.text === 'Delete')?.onPress?.();
    });
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    const del = (id: string) => tree.root.findAllByProps({ testID: `trip-delete-${id}` });
    expect(del('TRIP-A').length).toBeGreaterThan(0);
    expect(del('TRIP-B')).toHaveLength(0); // in transit

    await act(async () => {
      del('TRIP-A')[0].props.onPress();
    });
    expect(mockDeleteTrip).toHaveBeenCalledWith('load-1', 'aaaaaaaaaaaaaaaaaaaaaaa1');
    alertSpy.mockRestore();
  });
});

describe('Trip Assignment: edit an assigned trip', () => {
  const realFormData = (globalThis as any).FormData;
  beforeEach(() => {
    (globalThis as any).FormData = RecordingFormData;
    mockUpdateTrip.mockClear();
  });
  afterAll(() => {
    (globalThis as any).FormData = realFormData;
  });

  it('opens the form prefilled for the trip and updates it via PUT trip/update', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    // Load is fully assigned, so the form is hidden until Edit
    expect(tree.root.findAllByProps({ testID: 'trip-fully-assigned' }).length).toBeGreaterThan(0);

    act(() => tree.root.findAllByProps({ testID: 'trip-edit-TRIP-A' })[0].props.onPress());
    const text = textOf(tree.root);
    expect(text).toContain('Edit TRIP-A');
    expect(text).toContain('Update Trip');
    expect(text).toContain('Cancel Edit');
    expect(text).not.toContain('All Trip Assign');

    const qtyInput = tree.root.findAll(
      (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
    )[0];
    expect(qtyInput.props.value).toBe('6');
    act(() => qtyInput.props.onChangeText('5'));

    await act(async () => {
      tree.root.findAllByProps({ testID: 'trip-assign-btn' })[0].props.onPress();
    });

    expect(mockUpdateTrip).toHaveBeenCalledTimes(1);
    const [loadId, formData] = mockUpdateTrip.mock.calls[0];
    expect(loadId).toBe('load-1');
    const get = (k: string) => formData.parts.find(([key]: [string, any]) => key === k)?.[1];
    expect(get('trip_id')).toBe('aaaaaaaaaaaaaaaaaaaaaaa1');
    expect(get('actual_material_loaded')).toBe('5');
    expect(get('vehicle_type')).toBe('vt-1');
    expect(get('vehicle_no')).toBe('fleet-1');
    expect(get('driver_id')).toBe('drv-self');
    expect(get('amount')).toBe('1500');
    expect(get('is_plan_handover')).toBe('false');
    expect(get('is_both_change')).toBe('false');
    alertSpy.mockRestore();
  });

  it('Cancel Edit closes the form again', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    act(() => tree.root.findAllByProps({ testID: 'trip-edit-TRIP-A' })[0].props.onPress());
    act(() => tree.root.findAllByProps({ testID: 'trip-cancel-edit-btn' })[0].props.onPress());
    expect(tree.root.findAllByProps({ testID: 'trip-fully-assigned' }).length).toBeGreaterThan(0);
    expect(mockUpdateTrip).not.toHaveBeenCalled();
  });
});
