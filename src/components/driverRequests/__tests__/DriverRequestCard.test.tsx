import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { DriverRequestCard, getDriverRequestStatusBadge } from '../DriverRequestCard';
import { DriverRequestItem } from '../../../types/driverRequest';

describe('DriverRequestCard', () => {
  const mockPublicItem: DriverRequestItem = {
    id: '6a5a2a9366dc457cce18d11d',
    request_number: 'DR20261009004',
    request_type: 'public',
    origin: 'Agartala',
    destination: 'Ajmer',
    from_date: '2026-10-10',
    to_date: '2026-10-13',
    vehicle_type: 'Container Truck',
    status: 'pending',
  };

  it('renders request ID, pending status badge, and vehicle type pill', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestCard item={mockPublicItem} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('DR20261009004');
    expect(textContents).toContain('Pending');
    expect(textContents).toContain('Agartala');
    expect(textContents).toContain('Ajmer');
    expect(textContents).toContain('10/10/26');
    expect(textContents).toContain('13/10/26');
    expect(textContents).toContain('Container Truck');
  });

  it('renders accepted status badge correctly', () => {
    const mockAcceptedItem: DriverRequestItem = {
      ...mockPublicItem,
      status: 'contracted',
      vehicle_type_name: 'Flatbed Trailer',
    };

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestCard item={mockAcceptedItem} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Accepted');
    expect(textContents).toContain('Flatbed Trailer');
  });

  it('renders driver info when present in driver_requested tab', () => {
    const mockDriverRequestedItem: DriverRequestItem = {
      ...mockPublicItem,
      status: 'driver_requested',
      driver_name: 'Ramesh Kumar',
      rating: 4.8,
      vehicle_number: 'DL01AB1234',
    };

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestCard item={mockDriverRequestedItem} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Driver Requested');
    expect(textContents).toContain('Ramesh Kumar');
    expect(textContents).toContain('4.8');
    expect(textContents).toContain('(DL01AB1234)');
  });

  it('calls onPress callback when clicked', () => {
    const onPressMock = jest.fn();
    let tree: any;
    act(() => {
      tree = renderer.create(
        <DriverRequestCard item={mockPublicItem} onPress={onPressMock} />
      );
    });

    const card = tree.root.findByProps({ testID: 'driver-request-card-6a5a2a9366dc457cce18d11d' });
    act(() => {
      card.props.onPress();
    });

    expect(onPressMock).toHaveBeenCalledTimes(1);
  });

  describe('status from driver_responses (request status stays "pending")', () => {
    const directItem = (
      response: Partial<NonNullable<DriverRequestItem['driver_responses']>[number]>
    ): DriverRequestItem => ({
      id: '6adf3cec6726432941572fac',
      request_number: 'DR20261026003',
      request_type: 'direct',
      origin: 'Adoni',
      destination: 'Agartala',
      from_date: '2026-10-27T05:30:00+05:30',
      to_date: '2026-10-28',
      status: 'pending',
      target_driver_id: 'drv1',
      target_driver_name: 'Sahil Modi',
      driver_responses: [
        {
          driver_id: 'drv1',
          driver_name: 'Sahil Modi',
          status: 'pending',
          transporter_action: 'pending',
          ...response,
        },
      ],
    });

    it('shows amber Accepted when the driver accepted and transporter has not acted', () => {
      const badge = getDriverRequestStatusBadge(directItem({ status: 'accepted' }));
      expect(badge.text).toBe('Accepted');
      expect(badge.color).toBe('#D97706');
    });

    it('stays Pending when the driver has not responded', () => {
      expect(getDriverRequestStatusBadge(directItem({})).text).toBe('Pending');
    });

    it('shows Accepted once the transporter approves', () => {
      expect(
        getDriverRequestStatusBadge(
          directItem({ status: 'accepted', transporter_action: 'approved' })
        ).text
      ).toBe('Accepted');
    });

    it('shows Rejected when the transporter rejects', () => {
      expect(
        getDriverRequestStatusBadge(
          directItem({ status: 'accepted', transporter_action: 'rejected' })
        ).text
      ).toBe('Rejected');
    });

    it('shows Driver Declined when the driver rejects', () => {
      expect(getDriverRequestStatusBadge(directItem({ status: 'rejected' })).text).toBe(
        'Driver Declined'
      );
    });

    it('renders the driver name from the response', () => {
      let tree: any;
      act(() => {
        tree = renderer.create(<DriverRequestCard item={directItem({ status: 'accepted' })} />);
      });
      const text = tree.root
        .findAllByType('Text' as any)
        .map((n: any) => n.props.children)
        .flat()
        .join(' ');
      expect(text).toContain('Sahil Modi');
      expect(text).toContain('Accepted');
    });

    it('shows Approve/Reject and passes the accepted response to onRespond', () => {
      const onRespond = jest.fn();
      const item = directItem({ status: 'accepted', driver_mobile: '9560763295' });
      let tree: any;
      act(() => {
        tree = renderer.create(<DriverRequestCard item={item} onRespond={onRespond} />);
      });
      const approve = tree.root.findByProps({ testID: `driver-request-approve-${item.id}` });
      const reject = tree.root.findByProps({ testID: `driver-request-reject-${item.id}` });
      act(() => approve.props.onPress());
      act(() => reject.props.onPress());
      expect(onRespond).toHaveBeenNthCalledWith(1, 'accept', item.driver_responses![0]);
      expect(onRespond).toHaveBeenNthCalledWith(2, 'reject', item.driver_responses![0]);
    });

    it('hides Approve/Reject when the driver has not accepted yet', () => {
      const item = directItem({});
      let tree: any;
      act(() => {
        tree = renderer.create(<DriverRequestCard item={item} onRespond={jest.fn()} />);
      });
      expect(
        tree.root.findAllByProps({ testID: `driver-request-approve-${item.id}` })
      ).toHaveLength(0);
    });

    it('shows Trip Assignment once the transporter has approved', () => {
      const onTripAssignment = jest.fn();
      const item = directItem({ status: 'accepted', transporter_action: 'approved' });
      let tree: any;
      act(() => {
        tree = renderer.create(
          <DriverRequestCard item={item} onTripAssignment={onTripAssignment} />
        );
      });
      const btn = tree.root.findByProps({ testID: `driver-request-trip-assignment-${item.id}` });
      act(() => btn.props.onPress());
      expect(onTripAssignment).toHaveBeenCalledTimes(1);
    });

    it('shows Trip Assignment for contracted requests', () => {
      const item = { ...directItem({ status: 'accepted' }), status: 'contracted' };
      let tree: any;
      act(() => {
        tree = renderer.create(<DriverRequestCard item={item} onTripAssignment={jest.fn()} />);
      });
      expect(
        tree.root.findAllByProps({ testID: `driver-request-trip-assignment-${item.id}` }).length
      ).toBeGreaterThan(0);
    });

    it('hides Trip Assignment while approval is still pending', () => {
      const item = directItem({ status: 'accepted' });
      let tree: any;
      act(() => {
        tree = renderer.create(
          <DriverRequestCard item={item} onRespond={jest.fn()} onTripAssignment={jest.fn()} />
        );
      });
      expect(
        tree.root.findAllByProps({ testID: `driver-request-trip-assignment-${item.id}` })
      ).toHaveLength(0);
    });

    it('hides Approve/Reject once the transporter has approved', () => {
      const item = directItem({ status: 'accepted', transporter_action: 'approved' });
      let tree: any;
      act(() => {
        tree = renderer.create(<DriverRequestCard item={item} onRespond={jest.fn()} />);
      });
      expect(
        tree.root.findAllByProps({ testID: `driver-request-approve-${item.id}` })
      ).toHaveLength(0);
    });
  });
});
