import React from 'react';
import renderer, { act } from 'react-test-renderer';
import MakePublicConfirmationModal, {
  MakePublicLoadDetails,
} from '../../../components/search/MakePublicConfirmationModal';
import { useCreateLoad, SHIPPER_DASHBOARD_QUERY_KEY } from '../../../hooks/loads/useCreateLoad';
import loadsApi from '../../../api/loadsApi';
import {
  calculateHaversineDistanceKm,
  CreateLoadPayload,
} from '../../../types/loads/createLoad';
import { BROWSE_LOADS_QUERY_KEY } from '../../../hooks/loads/useLoadsQueries';

jest.mock('../../../api/axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

jest.mock('../../../api/loadsApi', () => ({
  createLoad: jest.fn(),
}));

const mockInvalidateQueries = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn((options: any) => ({
    mutateAsync: async (payload: any) => {
      const res = await options.mutationFn(payload);
      options.onSuccess?.(res, payload, undefined);
      return res;
    },
    isPending: false,
    isError: false,
    error: null,
  })),
  useQueryClient: jest.fn(() => ({
    invalidateQueries: mockInvalidateQueries,
  })),
}));

describe('Shipper Make Public Load Flow - Unit & Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Haversine Distance Calculator', () => {
    it('accurately calculates distance between coordinates in kilometers', () => {
      // Coordinates between New Delhi (Connaught Place) and Mumbai (Marine Drive)
      const lat1 = 28.6315;
      const lon1 = 77.2167;
      const lat2 = 18.9438;
      const lon2 = 72.8231;

      const distance = calculateHaversineDistanceKm(lat1, lon1, lat2, lon2);
      expect(distance).toBeDefined();
      expect(distance).toBeGreaterThan(1100);
      expect(distance).toBeLessThan(1200);
    });

    it('returns undefined if any coordinate is missing, null, or invalid NaN', () => {
      expect(calculateHaversineDistanceKm(undefined, 77.2167, 18.9438, 72.8231)).toBeUndefined();
      expect(calculateHaversineDistanceKm(28.6315, null, 18.9438, 72.8231)).toBeUndefined();
      expect(calculateHaversineDistanceKm(28.6315, 77.2167, NaN, 72.8231)).toBeUndefined();
    });
  });

  describe('useCreateLoad Mutation Hook & Invalidation', () => {
    it('calls loadsApi.createLoad and invalidates loads and dashboard queries on success', async () => {
      const mockResponse = {
        success: true,
        data: {
          load_id: 'load-12345',
          load_number: 'LD20261023001',
          status: 'pending',
        },
      };
      (loadsApi.createLoad as jest.Mock).mockResolvedValueOnce(mockResponse);

      const hook = useCreateLoad();

      const payload: CreateLoadPayload = {
        source_address: '123 Main St, New Delhi',
        source_city: 'New Delhi',
        destination_address: '456 Ocean Dr, Mumbai',
        destination_city: 'Mumbai',
        type_of_material: 'Electronics',
        nature_of_material: 'Fragile',
        max_payload: 500,
        load_unit: 1,
        vehicle_type: 'Closed Truck',
        shipper_budget_max: 45000,
      };

      const result = await hook.mutateAsync(payload);

      expect(loadsApi.createLoad).toHaveBeenCalledWith(payload);
      expect(result).toEqual(mockResponse);
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: [BROWSE_LOADS_QUERY_KEY] });
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: SHIPPER_DASHBOARD_QUERY_KEY });
    });
  });

  describe('MakePublicConfirmationModal Component', () => {
    const defaultLoadDetails: MakePublicLoadDetails = {
      sourceAddress: 'Connaught Place, New Delhi',
      sourceCity: 'New Delhi',
      sourceState: 'Delhi',
      destinationAddress: 'Marine Drive, Mumbai',
      destinationCity: 'Mumbai',
      destinationState: 'Maharashtra',
      materialType: 'Electronics',
      natureOfMaterial: 'Fragile',
      vehicleType: 'Closed Truck',
      maxPayload: '500',
      loadUnitLabel: 'Ton',
      sourceDate: '2026-10-25',
      estimatedDistanceKm: 1420,
    };

    it('renders dialog with required title, subtitle, route, and specifications', () => {
      let tree: any;
      act(() => {
        tree = renderer.create(
          <MakePublicConfirmationModal
            visible={true}
            onClose={jest.fn()}
            onConfirm={jest.fn()}
            isPending={false}
            loadDetails={defaultLoadDetails}
          />
        );
      });

      const textNodes = tree.root.findAllByType('Text' as any);
      const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

      expect(textContents).toContain('Make this load public?');
      expect(textContents).toContain('No transporters were found for your current search');
      expect(textContents).toContain('New Delhi, Delhi');
      expect(textContents).toContain('Mumbai, Maharashtra');
      expect(textContents).toContain('Electronics (Fragile)');
      expect(textContents).toContain('Closed Truck');
      expect(textContents).toContain('500 Ton');
      expect(textContents).toContain('1420 km');
      expect(textContents).toContain('Confirm & Make Public');
      expect(textContents).toContain('Cancel');
    });

    it('calls onClose when Cancel is clicked without triggering confirm', () => {
      const onCloseMock = jest.fn();
      const onConfirmMock = jest.fn();

      let tree: any;
      act(() => {
        tree = renderer.create(
          <MakePublicConfirmationModal
            visible={true}
            onClose={onCloseMock}
            onConfirm={onConfirmMock}
            isPending={false}
            loadDetails={defaultLoadDetails}
          />
        );
      });

      const cancelBtn = tree.root.findByProps({ accessibilityLabel: 'Cancel making load public' });
      act(() => {
        cancelBtn.props.onPress();
      });

      expect(onCloseMock).toHaveBeenCalledTimes(1);
      expect(onConfirmMock).not.toHaveBeenCalled();
    });

    it('collects budget and special instructions and passes them to onConfirm', () => {
      const onConfirmMock = jest.fn();

      let tree: any;
      act(() => {
        tree = renderer.create(
          <MakePublicConfirmationModal
            visible={true}
            onClose={jest.fn()}
            onConfirm={onConfirmMock}
            isPending={false}
            loadDetails={defaultLoadDetails}
          />
        );
      });

      const inputs = tree.root.findAllByType('TextInput' as any);
      // First is budget, second is instructions
      const budgetInput = inputs[0];
      const instructionsInput = inputs[1];

      act(() => {
        budgetInput.props.onChangeText('45,000');
        instructionsInput.props.onChangeText('Keep dry, 24h pickup window');
      });

      const confirmBtn = tree.root.findByProps({
        accessibilityLabel: 'Confirm and make load public',
      });
      act(() => {
        confirmBtn.props.onPress();
      });

      expect(onConfirmMock).toHaveBeenCalledWith({
        shipperBudgetMax: 45000,
        specialInstructions: 'Keep dry, 24h pickup window',
      });
    });

    it('shows loading indicator and prevents duplicate submissions while isPending is true', () => {
      const onConfirmMock = jest.fn();
      const onCloseMock = jest.fn();

      let tree: any;
      act(() => {
        tree = renderer.create(
          <MakePublicConfirmationModal
            visible={true}
            onClose={onCloseMock}
            onConfirm={onConfirmMock}
            isPending={true}
            loadDetails={defaultLoadDetails}
          />
        );
      });

      const textNodes = tree.root.findAllByType('Text' as any);
      const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

      expect(textContents).toContain('Publishing...');

      const confirmBtn = tree.root.findByProps({
        accessibilityLabel: 'Confirm and make load public',
      });
      const cancelBtn = tree.root.findByProps({ accessibilityLabel: 'Cancel making load public' });

      // Buttons are disabled
      expect(confirmBtn.props.disabled).toBe(true);
      expect(cancelBtn.props.disabled).toBe(true);

      act(() => {
        confirmBtn.props.onPress();
        cancelBtn.props.onPress();
      });

      expect(onConfirmMock).not.toHaveBeenCalled();
      expect(onCloseMock).not.toHaveBeenCalled();
    });

    it('displays error message banner when error is present to allow retry', () => {
      const errorMessage = 'Network request failed. Please check connection.';

      let tree: any;
      act(() => {
        tree = renderer.create(
          <MakePublicConfirmationModal
            visible={true}
            onClose={jest.fn()}
            onConfirm={jest.fn()}
            isPending={false}
            errorMessage={errorMessage}
            loadDetails={defaultLoadDetails}
          />
        );
      });

      const textNodes = tree.root.findAllByType('Text' as any);
      const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

      expect(textContents).toContain('Unable to Create Load');
      expect(textContents).toContain(errorMessage);
      expect(textContents).toContain('Please check the details and tap "Confirm & Make Public" to retry.');
    });
  });
});
