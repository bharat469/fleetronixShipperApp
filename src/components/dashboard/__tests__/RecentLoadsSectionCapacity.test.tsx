import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import RecentLoadsSection from '../RecentLoadsSection';
import { mapShipperDashboardResponse } from '../../../services/shipperDashboardMapper';

const { recentLoads } = mapShipperDashboardResponse({
  data: {
    recent_loads: [
      {
        id: 'L1',
        load_number: 'LD1',
        type_of_material: 'Cement',
        max_payload: 12,
        load_unit: 2,
        source_city: 'Delhi',
        destination_city: 'Jaipur',
        status: 'pending',
      },
    ],
  },
} as any);

const render = (props: any) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<RecentLoadsSection loads={recentLoads} {...props} />);
  });
  return tree;
};

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => n.props.children).flat(Infinity).join(' ');

describe('RecentLoadsSection capacity', () => {
  it('shows load capacity with its unit when showCapacity is set (shipper dashboard)', () => {
    const tree = render({ showCapacity: true });
    expect(textOf(tree)).toContain('12 Ton');
    expect(textOf(tree)).toContain('Cement');
  });

  it('does not show capacity by default (transporter dashboard unchanged)', () => {
    const tree = render({});
    expect(textOf(tree)).not.toContain('12 Ton');
    expect(textOf(tree)).toContain('Cement');
  });
});
