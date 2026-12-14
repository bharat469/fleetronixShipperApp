import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

// Live master lists (GET /api/master/vehicle-types and /material-types)
const mockVehicleTypes = [
  'Bulker', 'Car Carrier', 'Closed Body Truck', 'Container Truck', 'Flatbed Trailer', 'Low Bed Trailer',
  'Mini Truck / Pickup', 'Open Body Truck', 'Refrigerated Truck', 'Tanker', 'Tempo / 3-Wheeler', 'Tipper / Dumper',
].map((name, i) => ({ id: `vt-${i}`, name }));
const mockMaterialTypes = [
  'Agricultural Produce', 'Automobiles', 'Cement', 'Chemicals', 'Coal', 'Construction Material', 'Electronics',
  'FMCG / Packaged Goods', 'Food Grains', 'Glass', 'Machinery & Parts', 'Others', 'Petroleum Products',
  'Pharmaceuticals', 'Sand & Gravel', 'Steel & Iron', 'Textiles & Fabrics', 'Vegetables & Fruits',
  'Waste / Scrap', 'Wood & Timber',
].map((name, i) => ({ id: `mt-${i}`, name }));

let mockLoading = false;
jest.mock('../../../hooks/master/useVehicleTypes', () => ({
  useVehicleTypes: () => ({ data: mockLoading ? undefined : mockVehicleTypes, isLoading: mockLoading }),
}));
jest.mock('../../../hooks/master/useMaterialTypes', () => ({
  useMaterialTypes: () => ({ data: mockLoading ? undefined : mockMaterialTypes, isLoading: mockLoading }),
}));

import FilterModal from '../FilterModal';

const textsOf = (tree: any): string[] =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join(''));

const pressByText = (tree: any, label: string) => {
  const node = tree.root
    .findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === label)
    )
    .pop();
  act(() => node.props.onPress());
};

describe('Loads FilterModal options', () => {
  beforeEach(() => {
    mockLoading = false;
  });

  it('lists every master vehicle type and material', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<FilterModal visible onClose={jest.fn()} filters={{}} onApply={jest.fn()} />);
    });
    const texts = textsOf(tree);
    mockVehicleTypes.forEach((vt) => expect(texts).toContain(vt.name));
    mockMaterialTypes.forEach((mt) => expect(texts).toContain(mt.name));
    // Old hardcoded values that do not exist in master data are gone
    expect(texts).not.toContain('Flatbed Truck');
    expect(texts).not.toContain('Auto Parts');
  });

  it('applies the selected master names', () => {
    const onApply = jest.fn();
    let tree: any;
    act(() => {
      tree = renderer.create(<FilterModal visible onClose={jest.fn()} filters={{}} onApply={onApply} />);
    });
    pressByText(tree, 'Low Bed Trailer');
    pressByText(tree, 'Steel & Iron');
    pressByText(tree, 'Apply Filters');
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ vehicleType: 'Low Bed Trailer', material: 'Steel & Iron' })
    );
  });

  it('shows a loading hint while master data loads', () => {
    mockLoading = true;
    let tree: any;
    act(() => {
      tree = renderer.create(<FilterModal visible onClose={jest.fn()} filters={{}} onApply={jest.fn()} />);
    });
    const texts = textsOf(tree);
    expect(texts).toContain('Loading vehicle types…');
    expect(texts).toContain('Loading materials…');
  });
});
