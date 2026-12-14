import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));
jest.mock('../../../components/common/ProfileBottomSheet', () => 'ProfileBottomSheet');
jest.mock('../../../hooks/auth/useLogout', () => ({ useLogout: () => ({ logout: jest.fn() }) }));
jest.mock('../../../hooks/notifications/useNotificationUnreadCount', () => ({
  useNotificationUnreadCount: () => ({ hasUnread: false }),
}));
const mockOpenDrawer = jest.fn();
jest.mock('../../../components/navigation/TransporterDrawerContext', () => ({
  useTransporterDrawer: () => ({ openDrawer: mockOpenDrawer }),
}));
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({ data: { first_name: 'Saqib', last_name: 'C' } }),
}));

const mockStable: Record<string, any> = {};
jest.mock('../../../hooks/master/useMaterialTypes', () => ({
  useMaterialTypes: () =>
    (mockStable.mt ??= { data: [{ id: 'mt-1', name: 'Cement' }, { id: 'mt-2', name: 'Electronics' }], isLoading: false }),
}));
jest.mock('../../../hooks/master/useCities', () => ({
  useCities: () =>
    (mockStable.c ??= {
      data: [
        { id: 'city-del', name: 'Delhi', state_name: 'Delhi' },
        { id: 'city-jai', name: 'Jaipur', state_name: 'Rajasthan' },
      ],
      isLoading: false,
    }),
}));
jest.mock('../../../hooks/master/useCompanyMasters', () => ({
  useNatureOfMaterials: () =>
    (mockStable.n ??= { data: [{ id: 'n-1', name: 'Dry Bulk' }, { id: 'n-2', name: 'Fragile' }], isLoading: false }),
}));

// Shipper search: record the (debounced) terms the screen queries with
const mockShipperTerms: string[] = [];
const mockShipper = {
  shipper_id: '6ae09f5566bacb07f50a9f5e',
  company_name: 'Bharat & Co',
  contact_person: 'Bharat',
  mobile: '9876543210',
  email: 'bharat@example.com',
};
const mockMutate = jest.fn();
jest.mock('../../../hooks/independent/useIndependentTrip', () => ({
  SHIPPER_SEARCH_MIN_CHARS: 2,
  useIndependentShippers: (search: string) => {
    mockShipperTerms.push(search);
    return { data: search.length >= 2 && 'bharat & co'.includes(search.toLowerCase()) ? [mockShipper] : [], isFetching: false };
  },
  useCreateIndependentTrip: () => ({ mutate: mockMutate, isPending: false }),
}));

import {
  IndependentTripScreen,
  EMPTY_FORM,
  calculateTotalAgreed,
  validateIndependentTrip,
  buildIndependentTripPayload,
} from '../IndependentTripScreen';

const byId = (tree: any, id: string) => tree.root.findAllByProps({ testID: id })[0];
const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

const pickFromModal = (tree: any, selectTestId: string, label: string) => {
  act(() => byId(tree, selectTestId).props.onPress());
  const option = tree.root
    .findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === label)
    )
    .pop();
  act(() => option.props.onPress());
};

const fillValidForm = (tree: any) => {
  act(() => byId(tree, 'shipper-company-input').props.onChangeText('New Traders'));
  act(() => byId(tree, 'shipper-contact-input').props.onChangeText('Ravi'));
  act(() => byId(tree, 'shipper-mobile-input').props.onChangeText('9000000001'));
  pickFromModal(tree, 'from-city-select', 'Delhi');
  pickFromModal(tree, 'to-city-select', 'Jaipur');
  act(() => byId(tree, 'source-address-input').props.onChangeText('Okhla Phase 2'));
  act(() => byId(tree, 'destination-address-input').props.onChangeText('Sitapura'));
  pickFromModal(tree, 'material-type-select', 'Cement');
  act(() => byId(tree, 'from-date-select').props.onPress());
  const calendar = tree.root.findAll((n: any) => typeof n.props.onChange === 'function' && n.props.minDate)[0];
  act(() => calendar.props.onChange('2026-11-05'));
  pickFromModal(tree, 'nature-select', 'Dry Bulk');
  act(() => byId(tree, 'max-load-input').props.onChangeText('12'));
  pickFromModal(tree, 'load-unit-select', 'Quintal');
  act(() => byId(tree, 'quote-fleetRent-input').props.onChangeText('10000'));
  act(() => byId(tree, 'quote-toll-input').props.onChangeText('500'));
  act(() => byId(tree, 'quote-driver-input').props.onChangeText('1500'));
  act(() => byId(tree, 'quote-taxes-input').props.onChangeText('200'));
};

describe('Independent Trip helpers', () => {
  it('totals fleet rent + toll + driver + taxes', () => {
    expect(calculateTotalAgreed({ ...EMPTY_FORM, fleetRent: '10000', toll: '500', driver: '1500', taxes: '200' })).toBe(12200);
    expect(calculateTotalAgreed(EMPTY_FORM)).toBe(0);
  });

  it('flags every required field on an empty form', () => {
    const errors = validateIndependentTrip(EMPTY_FORM);
    expect(Object.keys(errors).sort()).toEqual(
      [
        'shipperCompanyName', 'shipperContactPerson', 'shipperMobile', 'fromCity', 'toCity', 'sourceAddress',
        'destinationAddress', 'materialType', 'fromDate', 'natureOfMaterial', 'maxLoad', 'loadUnit',
      ].sort()
    );
    expect(validateIndependentTrip({ ...EMPTY_FORM, shipperMobile: '123' }).shipperMobile).toMatch(/10-digit/);
  });
});

describe('IndependentTripScreen', () => {
  beforeEach(() => {
    mockMutate.mockReset();
    mockShipperTerms.length = 0;
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('matches the design: header, sections, labels and quotation rows', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    const text = textOf(tree);
    expect(text).toContain('Independent Trip Creation');
    ['Basic Details', 'Trip Details', 'Quotation'].forEach((t) => expect(text).toContain(t));
    [
      'Shipper Company Name*', 'Shipper Contact Person*', 'Shipper Mobile*', 'From City*', 'To City*',
      'Source Address*', 'Destination Address*', 'Material Type*', 'From Date*', 'Nature of Material*',
      'Max Load*', 'Load Unit*',
    ].forEach((label) => expect(text).toContain(label));
    expect(text).toContain('-- Select --');
    ['Fleet rent', 'Toll', 'Driver', 'Taxes', 'Total amount agreed', 'Total sum amount', 'Submit'].forEach((t) =>
      expect(text).toContain(t)
    );
    act(() => byId(tree, 'independent-trip-menu').props.onPress());
    expect(mockOpenDrawer).toHaveBeenCalled();
  });

  it('shows inline errors and does not submit when required fields are empty', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    act(() => byId(tree, 'independent-trip-submit').props.onPress());
    const text = textOf(tree);
    expect(text).toContain('Shipper company name is required');
    expect(text).toContain('Select the From city');
    expect(text).toContain('Max load is required');
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('shows the read-only total as the quotation is entered', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    act(() => byId(tree, 'quote-fleetRent-input').props.onChangeText('10000'));
    act(() => byId(tree, 'quote-taxes-input').props.onChangeText('250'));
    expect([].concat(byId(tree, 'quote-total').props.children).join('')).toBe('10,250');
  });

  it('debounces shipper search, starts at 2 characters, and fills the shipper on selection', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    act(() => byId(tree, 'shipper-company-input').props.onChangeText('b'));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(tree.root.findAllByProps({ testID: 'shipper-suggestions' })).toHaveLength(0); // < 2 chars

    act(() => byId(tree, 'shipper-company-input').props.onChangeText('bha'));
    expect(mockShipperTerms[mockShipperTerms.length - 1]).toBe('b'); // not yet debounced
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(mockShipperTerms[mockShipperTerms.length - 1]).toBe('bha');

    act(() => byId(tree, `shipper-option-${mockShipper.shipper_id}`).props.onPress());
    expect(byId(tree, 'shipper-company-input').props.value).toBe('Bharat & Co');
    expect(byId(tree, 'shipper-contact-input').props.value).toBe('Bharat');
    expect(byId(tree, 'shipper-mobile-input').props.value).toBe('9876543210');
    // Existing shipper's details come from their record
    expect(byId(tree, 'shipper-contact-input').props.editable).toBe(false);
  });

  it('submits the mapped payload and resets the form on success', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockMutate.mockImplementation((_payload, opts) => opts.onSuccess({ data: { load_number: 'LD20261101001' } }));
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    fillValidForm(tree);
    act(() => byId(tree, 'independent-trip-submit').props.onPress());

    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate.mock.calls[0][0]).toEqual({
      shipper_company_name: 'New Traders',
      shipper_contact_person: 'Ravi',
      shipper_mobile: '9000000001',
      source_city_id: 'city-del',
      destination_city_id: 'city-jai',
      source_address: 'Okhla Phase 2',
      destination_address: 'Sitapura',
      source_pincode: '',
      destination_pincode: '',
      type_of_material: 'Cement',
      nature_of_material: 'Dry Bulk',
      max_payload: 12,
      load_unit: 3,
      source_datetime: '2026-11-05T09:00:00',
      fleet_rent: 10000,
      toll: 500,
      driver: 1500,
      taxes: 200,
      other_charges: 0,
      gst_percentage: 0,
      advance_percentage: 0,
      total_amount_agreed: 12200,
    });
    expect(alertSpy).toHaveBeenCalledWith('Trip Created', expect.stringContaining('LD20261101001'), expect.any(Array));
    expect(byId(tree, 'source-address-input').props.value).toBe('');
    alertSpy.mockRestore();
  });

  it('includes shipper_id and email when an existing shipper is selected', () => {
    const payload = buildIndependentTripPayload({
      ...EMPTY_FORM,
      shipper: mockShipper,
      shipperCompanyName: mockShipper.company_name,
      shipperContactPerson: mockShipper.contact_person,
      shipperMobile: mockShipper.mobile,
      fromCity: { id: 'c1', label: 'Delhi' },
      toCity: { id: 'c2', label: 'Jaipur' },
      materialType: { id: 'm', label: 'Cement' },
      natureOfMaterial: { id: 'n', label: 'Dry Bulk' },
      loadUnit: { id: '2', label: 'Ton' },
      maxLoad: '5',
      fromDate: '2026-11-05',
    });
    expect(payload.shipper_id).toBe(mockShipper.shipper_id);
    expect(payload.shipper_email).toBe('bharat@example.com');
    expect(payload).not.toHaveProperty('vehicle_type');
  });

  it('shows the server message and keeps the form values on error', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockMutate.mockImplementation((_payload, opts) =>
      opts.onError({ message: 'Source city not found', response: { data: { message: 'Source city not found' } } })
    );
    let tree: any;
    act(() => {
      tree = renderer.create(<IndependentTripScreen />);
    });
    fillValidForm(tree);
    act(() => byId(tree, 'independent-trip-submit').props.onPress());
    expect(alertSpy).toHaveBeenCalledWith('Trip Creation Failed', expect.stringContaining('Source city not found'));
    expect(byId(tree, 'source-address-input').props.value).toBe('Okhla Phase 2');
    alertSpy.mockRestore();
  });
});
