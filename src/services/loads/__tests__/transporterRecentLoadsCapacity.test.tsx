import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import { mapTransporterDashboardResponse } from '../transporterDashboardMapper';
import RecentLoadsSection from '../../../components/dashboard/RecentLoadsSection';

describe('Transporter dashboard recent loads capacity', () => {
  it('does not guess "Tons" when recent_loads has no unit (current API shape)', () => {
    // GET /api/loads/dashboard_transporter recent_loads items (trimmed)
    const vm = mapTransporterDashboardResponse({
      data: {
        recent_loads: [
          { load_number: 'LD20261026006', max_payload: 10.0, source_dest: 'A -> B', status: 'accepted' },
        ],
      },
    } as any);
    expect(vm.recentLoads?.[0].maxPayload).toBe('10');
  });

  it('shows the unit when the API sends load_unit', () => {
    const vm = mapTransporterDashboardResponse({
      data: {
        recent_loads: [
          { load_number: 'LD1', max_payload: 1000, load_unit: 1 },
          { load_number: 'LD2', max_payload: 12, load_unit: 2 },
        ],
      },
    } as any);
    expect(vm.recentLoads?.[0].maxPayload).toBe('1000 KG');
    expect(vm.recentLoads?.[1].maxPayload).toBe('12 Ton');
  });

  it('renders the capacity on the card when showCapacity is set (transporter dashboard)', () => {
    const vm = mapTransporterDashboardResponse({
      data: {
        recent_loads: [
          { load_number: 'LD2', max_payload: 12, load_unit: 2, type_of_material: 'Cement', source_dest: 'A -> B' },
        ],
      },
    } as any);
    let tree: any;
    act(() => {
      tree = renderer.create(<RecentLoadsSection loads={vm.recentLoads} showCapacity />);
    });
    const text = tree.root
      .findAllByType('Text' as any)
      .map((n: any) => [].concat(n.props.children).flat(Infinity).join(''))
      .join(' | ');
    expect(text).toContain('12 Ton');
    expect(text).toContain('Cement');
  });
});
