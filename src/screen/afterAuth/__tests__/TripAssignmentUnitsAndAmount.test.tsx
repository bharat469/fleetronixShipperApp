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
jest.mock('../../../api/loadsApi', () => ({
  confirmTripAssigned: (...args: any[]) => mockConfirmTripAssigned(...args),
  deleteTrip: (...args: any[]) => mockDeleteTrip(...args),
}));
jest.mock('../../../components/shipments/DocumentPreviewModal', () => 'DocumentPreviewModal');
jest.mock('../../../components/ErrorBottomSheet', () => ({ ErrorBottomSheet: 'ErrorBottomSheet' }));

// 10 Ton load (load_unit 2) that already has one 4 Ton trip, in the real { trips } shape values
const mockLoad = { _id: 'load-1', load_number: 'LD1', max_payload: 10, load_unit: 2, shipper_company_name: 'Acme' };
const mockTrips = [{ status: 'assigned', load_capacity: '9000', actual_material_loaded: '4' }];
const mockFleet = [{ id: 'fleet-1', vehicle_registration_no: 'UP14AB1234', max_payload: 9000, max_payload_unit: 1 }];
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

describe('Trip Assignment: units, trips and amount', () => {
  const realFormData = (globalThis as any).FormData;
  beforeEach(() => {
    (globalThis as any).FormData = RecordingFormData;
    mockAssign.mockClear();
  });
  afterAll(() => {
    (globalThis as any).FormData = realFormData;
  });

  it('shows existing trips and the remaining load in the load unit (Ton)', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    const text = textOf(tree.root);
    expect(text).toContain('4 / 10 Ton');
    expect(text).toContain('6 Ton Remaining');
    expect(text).not.toMatch(/No Trip/i);
  });

  it('uses the load\u2019s original unit (Ton) for capacity and quantity, not the vehicle\u2019s KG', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Shyam (self)');

    const text = textOf(tree.root);
    expect(text).toContain('Actual Material Loaded (Ton)');
    // 9000 KG vehicle shown as returned (9000 KG), not converted to Ton
    const capacityField = tree.root.findAllByProps({ testID: 'trip-load-capacity' })[0];
    expect(capacityField.props.value).toBe('9000');

    const amountInput = tree.root.findAll(
      (n: any) => n.props.placeholder === '2000' && typeof n.props.onChangeText === 'function'
    )[0];
    act(() => amountInput.props.onChangeText('1500'));

    await act(async () => {
      pressByText(tree, 'Assign');
    });

    const parts: [string, any][] = mockAssign.mock.calls[0][0].formData.parts;
    const get = (k: string) => parts.find(([key]) => key === k)?.[1];
    expect(get('actual_material_loaded')).toBe('6');
    expect(get('load_capacity')).toBe('9000');
    expect(get('amount')).toBe('1500');
  });

  it('hides the Amount field for a managed driver and assigns without it', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    expect(tree.root.findAllByProps({ testID: 'trip-amount-field' }).length).toBeGreaterThan(0);

    fillForm(tree, 'Ram (managed)');
    expect(tree.root.findAllByProps({ testID: 'trip-amount-field' })).toHaveLength(0);

    await act(async () => {
      pressByText(tree, 'Assign');
    });

    expect(mockAssign).toHaveBeenCalledTimes(1);
    const parts: [string, any][] = mockAssign.mock.calls[0][0].formData.parts;
    expect(parts.find(([k]) => k === 'amount')).toBeUndefined();
  });

  it('All Trip Assign fills the remaining load and assigns it in one press', async () => {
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
    // quantity intentionally left empty

    const allTripBtn = tree.root.findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAllByType('Text' as any).some((t: any) => /all trip assign/i.test([].concat(t.props.children).flat(Infinity).join('')))
    ).pop();
    await act(async () => {
      allTripBtn.props.onPress();
    });

    expect(mockAssign).toHaveBeenCalledTimes(1);
    const parts: [string, any][] = mockAssign.mock.calls[0][0].formData.parts;
    // remaining 6 Ton (under the 9 Ton vehicle capacity) is suggested and stored as 6
    expect(parts.find(([k]) => k === 'actual_material_loaded')?.[1]).toBe('6');
    // That completes the 10 Ton load, so the assignment is confirmed
    expect(mockConfirmTripAssigned).toHaveBeenCalledWith('load-1');
    // All Trip Assign re-read the assigned trips first
    expect(mockRefetchTrips).toHaveBeenCalled();
  });

  it('the Assign button still submits the typed quantity', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Ram (managed)');
    await act(async () => {
      pressByText(tree, 'Assign');
    });
    const parts: [string, any][] = mockAssign.mock.calls[0][0].formData.parts;
    expect(parts.find(([k]) => k === 'actual_material_loaded')?.[1]).toBe('6');
  });

  it('does not confirm while part of the load is still unassigned', async () => {
    mockConfirmTripAssigned.mockClear();
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Ram (managed)');
    const qtyInput = tree.root.findAll(
      (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
    )[0];
    act(() => qtyInput.props.onChangeText('2')); // 4 + 2 of 10 Ton
    await act(async () => {
      pressByText(tree, 'Assign');
    });
    expect(mockAssign).toHaveBeenCalled();
    expect(mockConfirmTripAssigned).not.toHaveBeenCalled();
  });

  it('disables Assign and All Trip Assign until the current assignment finishes', async () => {
    let finishAssign: (v?: any) => void = () => {};
    mockAssign.mockImplementationOnce(() => new Promise((resolve) => (finishAssign = resolve)));

    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Ram (managed)');
    const qtyInput = tree.root.findAll(
      (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
    )[0];
    act(() => qtyInput.props.onChangeText('2'));

    const assignBtn = () => tree.root.findAllByProps({ testID: 'trip-assign-btn' })[0];
    const allBtn = () => tree.root.findAllByProps({ testID: 'trip-all-assign-btn' })[0];
    expect(assignBtn().props.disabled).toBe(false);
    expect(allBtn().props.disabled).toBe(false);

    await act(async () => {
      assignBtn().props.onPress();
    });
    // In flight: both locked, extra taps ignored
    expect(assignBtn().props.disabled).toBe(true);
    expect(allBtn().props.disabled).toBe(true);
    await act(async () => {
      assignBtn().props.onPress();
      allBtn().props.onPress();
    });
    expect(mockAssign).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishAssign({});
    });
    expect(assignBtn().props.disabled).toBe(false);
    expect(allBtn().props.disabled).toBe(false);
  });

  const assignAnotherBtns = (tree: any) => tree.root.findAllByProps({ testID: 'assign-another-load-btn' });

  it('success popup after All Trip Assign has no "Assign Another Load"', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Ram (managed)');
    const allBtn = tree.root.findAllByProps({ testID: 'trip-all-assign-btn' })[0];
    await act(async () => {
      allBtn.props.onPress();
    });
    expect(mockAssign).toHaveBeenCalledTimes(1);
    expect(textOf(tree.root)).toContain('View All Assigned Loads');
    expect(assignAnotherBtns(tree)).toHaveLength(0);
  });

  it('success popup after a normal Assign still offers "Assign Another Load"', async () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    fillForm(tree, 'Ram (managed)');
    const qtyInput = tree.root.findAll(
      (n: any) => n.props.placeholder === 'Enter actual material loaded' && typeof n.props.onChangeText === 'function'
    )[0];
    act(() => qtyInput.props.onChangeText('2'));
    await act(async () => {
      tree.root.findAllByProps({ testID: 'trip-assign-btn' })[0].props.onPress();
    });
    expect(assignAnotherBtns(tree).length).toBeGreaterThan(0);
  });

  it('All Trip Assign moves the load to Active Shipments if fresh all_trip data shows it fully assigned (TRP-26)', async () => {
    mockRefetchTrips.mockImplementationOnce(() =>
      Promise.resolve({ data: [{ status: 'assigned', actual_material_loaded: '10' }] }),
    );
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    // the form was reset after the last assignment: no vehicle picked
    mockAssign.mockClear();
    mockConfirmTripAssigned.mockClear();
    mockNavigate.mockClear();
    const errorsBefore = tree.root.findAll((n: any) => n.props.title === 'Validation Error' && n.props.visible).length;
    await act(async () => {
      await tree.root.findAllByProps({ testID: 'trip-all-assign-btn' })[0].props.onPress();
    });
    expect(mockRefetchTrips).toHaveBeenCalled();
    expect(mockAssign).not.toHaveBeenCalled();
    // no validation error; the load is confirmed and Active Shipments opens
    expect(tree.root.findAll((n: any) => n.props.title === 'Validation Error' && n.props.visible)).toHaveLength(errorsBefore);
    expect(mockConfirmTripAssigned).toHaveBeenCalledWith('load-1');
    expect(mockNavigate).toHaveBeenCalledWith('HomeTabs', { screen: 'Shipments' });
  });

  it('shows Edit and Delete on an assigned trip even while part of the load is unassigned', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<TripAssignmentScreen />);
    });
    const ids = tree.root
      .findAll((n: any) => typeof n.props.testID === 'string' && /^trip-(edit|delete)-/.test(n.props.testID))
      .map((n: any) => n.props.testID);
    expect(ids.some((id: string) => id.startsWith('trip-edit-'))).toBe(true);
    expect(ids.some((id: string) => id.startsWith('trip-delete-'))).toBe(true);
  });
});
