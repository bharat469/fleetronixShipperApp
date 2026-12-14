import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import PODShipmentCard from '../PODShipmentCard';
import { mapCompletedShipmentsResponse } from '../../../services/completedShipmentsMapper';

// Trimmed GET /api/shipments/pod item (shape from the live API)
const rawPod = {
  _id: '6ae0483c8549c2103c45d78c',
  load_id: '6ac72da131c21d25c46cb024',
  load_number: 'LD20261008001',
  trip_number: 'TRIP20261027121412',
  sub_trips: [{ trip_number: 'TRIP20261027121412' }],
  shipper_name: 'Ravi Sharma',
  shipper_company_name: 'Ravi Traders',
  transporter_name: 'Saqib Chaudhary',
  driver_name: 'Sahil Modi',
  vehicle_registration_no: 'DL4SDD2354',
  vehicle_type: 'Bulker',
  type_of_material: 'Agricultural Produce',
  pod_status: 'pending',
  status: 'completed',
};

const [shipment] = mapCompletedShipmentsResponse({ data: [rawPod] } as any);

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

const render = (props: any = {}) => {
  let tree: any;
  act(() => {
    tree = renderer.create(
      <PODShipmentCard shipment={shipment} onApprove={jest.fn()} onReject={jest.fn()} onOpenDoc={jest.fn()} {...props} />
    );
  });
  return tree;
};

describe('PODShipmentCard numbers and party', () => {
  it('shows the Load Number and Trip Number instead of database ids', () => {
    const text = textOf(render());
    expect(text).toContain('LD20261008001');
    expect(text).toContain('TRIP20261027121412');
    expect(text).not.toContain('6ac72da131c21d25c46cb024');
    expect(text).not.toContain('6ae0483c8549c2103c45d78c');
  });

  it('keeps database ids on the shipment for the approve/reject actions', () => {
    expect(shipment.loadId).toBe('6ac72da131c21d25c46cb024');
  });

  it('shows the load’s shipper on the transporter app', () => {
    const text = textOf(render({ partyRole: 'shipper' }));
    expect(text).toContain('Ravi Sharma');
    expect(text).toContain('Ravi Traders');
    expect(text).not.toContain('Vaishali Chandna');
    expect(text).not.toContain('Saqib Chaudhary');
  });

  it('still shows the transporter by default (shipper app unchanged)', () => {
    expect(textOf(render())).toContain('Saqib Chaudhary');
  });
});
