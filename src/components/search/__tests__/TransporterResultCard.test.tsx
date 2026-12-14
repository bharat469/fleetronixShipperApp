import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TransporterResultCard, mapTransporterResult } from '../TransporterResultCard';

const item: any = {
  id: 't-1',
  company_name: 'Maersk Pvt Ltd',
  rating: 4.28,
  shipments_done: 10,
  total_fleets: 25,
  total_capacity: 1000000,
  operating_states: ['Assam', 'Bihar', 'Goa'],
  material_types: ['Agricultural Produce', 'Automobiles'],
};

const textOf = (tree: any) =>
  tree.root
    .findAllByType('Text' as any)
    .map((n: any) => n.props.children)
    .flat(Infinity)
    .join(' ');

const render = (props: any) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<TransporterResultCard item={item} {...props} />);
  });
  return tree;
};

describe('TransporterResultCard', () => {
  it('renders the transporter details', () => {
    const text = textOf(render({}));
    expect(text).toContain('Maersk Pvt Ltd');
    expect(text).toContain('4.28');
    expect(text).toContain('10');
    expect(text).toContain('25');
    expect(text).toContain('1000000');
    expect(text).toContain('Assam, Bihar, Goa');
    expect(text).toContain('Agricultural Produce, Automobiles');
  });

  it('shows Send Quote initially and calls onSendQuote', () => {
    const onSendQuote = jest.fn();
    const tree = render({ onSendQuote });
    expect(textOf(tree)).toContain('Send Quote');
    const btn = tree.root.findAllByProps({ testID: 'transporter-send-quote-t-1' })[0];
    act(() => btn.props.onPress());
    expect(onSendQuote).toHaveBeenCalledWith(item);
  });

  it('shows Request Sent and disables the button once sent', () => {
    const tree = render({ onSendQuote: jest.fn(), quoteState: 'sent' });
    expect(textOf(tree)).toContain('Request Sent');
    const btn = tree.root.findAllByProps({ testID: 'transporter-send-quote-t-1' })[0];
    expect(btn.props.disabled).toBe(true);
  });

  it('hides rows the API did not send instead of inventing values', () => {
    const mapped = mapTransporterResult({ id: 'x', company_name: 'Bare Co' } as any);
    expect(mapped.rating).toBeUndefined();
    expect(mapped.fleets).toBeUndefined();
    expect(mapped.states).toBeUndefined();
    const text = textOf(
      (() => {
        let tree: any;
        act(() => {
          tree = renderer.create(<TransporterResultCard item={{ id: 'x', company_name: 'Bare Co' } as any} />);
        });
        return tree;
      })()
    );
    expect(text).not.toContain('Fleets');
    expect(text).not.toContain('capacity');
  });

  it('prefers transporter_id over the result id for the quote request', () => {
    expect(mapTransporterResult({ id: 'row-1', transporter_id: 'tr-9' } as any).id).toBe('tr-9');
  });
});
