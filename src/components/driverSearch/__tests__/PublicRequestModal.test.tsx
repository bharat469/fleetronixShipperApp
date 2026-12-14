import React from 'react';
import renderer, { act } from 'react-test-renderer';
import PublicRequestModal from '../PublicRequestModal';

describe('PublicRequestModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();
  const mockOnOpenOriginPicker = jest.fn();
  const mockOnOpenDestPicker = jest.fn();
  const mockOnOpenFromDatePicker = jest.fn();
  const mockOnOpenToDatePicker = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly when visible with "No Drivers Found" and description message', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
          initialOrigin={{ id: 'c-1', label: 'Mumbai' }}
          initialDestination={{ id: 'c-2', label: 'Pune' }}
          initialFromDate="2026-06-01"
          initialToDate="2026-06-03"
        />
      );
    });

    const json = tree.toJSON();
    expect(json).toBeDefined();

    // Check title and message text
    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat();

    expect(textContents).toContain('No Drivers Found');
    expect(textContents).toContain('Make It Public');
    expect(textContents).toContain('Cancel');
  });

  it('does not render anything when visible is false', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={false}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
        />
      );
    });

    expect(tree.toJSON()).toBeNull();
  });

  it('calls onClose when Cancel button is pressed and does NOT trigger onSubmit', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
          initialOrigin={{ id: 'c-1', label: 'Mumbai' }}
          initialDestination={{ id: 'c-2', label: 'Pune' }}
          initialFromDate="2026-06-01"
          initialToDate="2026-06-03"
        />
      );
    });

    const cancelBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Cancel request'
    );
    expect(cancelBtn).toBeDefined();

    act(() => {
      cancelBtn.props.onPress();
    });

    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('submits valid payload without driver_id when Make It Public is pressed', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
          initialOrigin={{ id: '664abc000000000000000010', label: 'Mumbai' }}
          initialDestination={{ id: '664abc000000000000000011', label: 'Pune' }}
          initialVehicleType={{ id: '664abc000000000000000001', label: 'Open Truck' }}
          initialFromDate="2026-06-01"
          initialToDate="2026-06-03"
          initialLoadId="664abc123def4567890aaa01"
        />
      );
    });

    const submitBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Make It Public'
    );
    expect(submitBtn).toBeDefined();

    act(() => {
      submitBtn.props.onPress();
    });

    expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    const submittedData = mockOnSubmit.mock.calls[0][0];

    expect(submittedData).toEqual({
      origin: 'Mumbai',
      origin_id: '664abc000000000000000010',
      destination: 'Pune',
      destination_id: '664abc000000000000000011',
      vehicle_type: 'Open Truck',
      vehicle_type_id: '664abc000000000000000001',
      from_date: '2026-06-01',
      to_date: '2026-06-03',
      load_id: '664abc123def4567890aaa01',
    });

    expect(submittedData).not.toHaveProperty('driver_id');
  });

  it('displays validation error and blocks submission if required fields are missing', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
          initialOrigin={{ id: 'c-1', label: 'Mumbai' }}
          // Destination, from_date, to_date are missing
          initialDestination={null}
          initialFromDate=""
          initialToDate=""
        />
      );
    });

    const submitBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Make It Public'
    );
    expect(submitBtn).toBeDefined();

    act(() => {
      submitBtn.props.onPress();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textContents).toContain('Please provide missing required details');
  });

  it('displays validation error when fromDate > toDate', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <PublicRequestModal
          visible={true}
          onClose={mockOnClose}
          onSubmit={mockOnSubmit}
          initialOrigin={{ id: 'c-1', label: 'Mumbai' }}
          initialDestination={{ id: 'c-2', label: 'Pune' }}
          initialFromDate="2026-06-10"
          initialToDate="2026-06-05" // Invalid date range
        />
      );
    });

    const submitBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Make It Public'
    );
    expect(submitBtn).toBeDefined();

    act(() => {
      submitBtn.props.onPress();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textContents).toContain('From Date cannot be later than To Date.');
  });
});
