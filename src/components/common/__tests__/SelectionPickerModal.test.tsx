import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import { SelectionPickerModal } from '../SelectionPickerModal';

const items = [
  { id: 'a', label: 'Assam' },
  { id: 'b', label: 'Bihar' },
  { id: 'c', label: 'Goa' },
];

const selectedLabels = (tree: any) =>
  tree.root
    .findAllByType('Text' as any)
    .filter((n: any) => Array.isArray(n.props.style) && n.props.style.filter(Boolean).length > 1)
    .map((n: any) => n.props.children);

describe('SelectionPickerModal', () => {
  it('marks every id in selectedIds (multi-select)', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <SelectionPickerModal visible title="States" items={items} selectedIds={['a', 'c']} onSelect={jest.fn()} onClose={jest.fn()} />
      );
    });
    expect(selectedLabels(tree)).toEqual(['Assam', 'Goa']);
  });

  it('still marks only selectedId by default (single-select unchanged)', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <SelectionPickerModal visible title="States" items={items} selectedId="b" onSelect={jest.fn()} onClose={jest.fn()} />
      );
    });
    expect(selectedLabels(tree)).toEqual(['Bihar']);
  });
});
