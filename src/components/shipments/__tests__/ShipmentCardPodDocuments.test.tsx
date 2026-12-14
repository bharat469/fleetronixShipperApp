import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

let mockRole = 'transporter';
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => mockRole }));

import ShipmentCard from '../ShipmentCard';
import { mapActiveShipmentsResponse } from '../../../services/activeShipmentsMapper';

const [shipment] = mapActiveShipmentsResponse({
  data: [
    {
      _id: 'trip-1',
      load_number: 'LD-1',
      trip_number: 'TRIP-1',
      status: 'in_transit',
      source_city: 'Delhi',
      destination_city: 'Jaipur',
      driver_name: 'Ram',
      vehicle_registration_no: 'UP14AB1234',
      vehicle_type: 'Bulker',
      type_of_material: 'Cement',
      shipper_company_name: 'Acme',
    },
  ],
} as any);

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

const render = (props: any = {}) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<ShipmentCard shipment={shipment} {...props} />);
  });
  return tree;
};

describe.each(['transporter', 'shipper'])('Active ShipmentCard (%s)', (role) => {
  beforeEach(() => {
    mockRole = role;
  });

  it('hides Proof of Delivery and Documents on the Active tab, keeping other actions', () => {
    const tree = render({ showProofOfDelivery: false, showDocuments: false });
    const text = textOf(tree);
    expect(tree.root.findAllByProps({ testID: 'active-pod-section' })).toHaveLength(0);
    expect(text).not.toContain('PROOF OF DELIVERY');
    expect(text).not.toContain('Documents');
    expect(text).toContain('Live Tracking');
    if (role === 'transporter') {
      expect(text).toContain('Report Breakdown');
      expect(text).toContain('Plan Handover');
    }
  });

  it('keeps both by default', () => {
    const text = textOf(render());
    expect(text).toContain('PROOF OF DELIVERY & DOCUMENTS');
    expect(text).toContain('Documents');
  });
});
