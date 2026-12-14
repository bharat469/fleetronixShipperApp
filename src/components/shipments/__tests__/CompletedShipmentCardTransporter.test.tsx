import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import CompletedShipmentCard from '../CompletedShipmentCard';

const shipment: any = {
  id: 's1',
  lrNumber: 'LR-1001',
  category: 'Cement',
  status: 'Delivered',
  isDelayed: false,
  source: 'Delhi',
  destination: 'Jaipur',
  routeSubtitle: 'Delhi → Jaipur',
  vehicle: { number: 'UP14AB1234', fleetType: 'Bulker' },
  driver: { name: 'Ram', phone: '9000000000' },
  shipper: { company: 'Acme' },
  load: { material: 'Cement', totalLoad: '10 Ton' },
  hasPodUploaded: false,
  podDocuments: [],
};

const render = (props: any = {}) => {
  let tree: any;
  act(() => {
    tree = renderer.create(
      <CompletedShipmentCard shipment={shipment} onOpenDoc={jest.fn()} onOpenGallery={jest.fn()} {...props} />
    );
  });
  return tree;
};

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

describe('CompletedShipmentCard Proof of Delivery / Feedback', () => {
  it('hides Proof of Delivery and Feedback on the transporter card', () => {
    const tree = render({ showProofOfDelivery: false, showFeedback: false });
    const text = textOf(tree);
    expect(tree.root.findAllByProps({ testID: 'completed-pod-section' })).toHaveLength(0);
    expect(text).not.toContain('PROOF OF DELIVERY');
    expect(text).not.toContain('POD Pending');
    expect(text).not.toContain('Feedback');
    // Other actions stay
    expect(text).toContain('Call');
    expect(text).toContain('Documents');
  });

  it('also hides the rating pill that replaces Feedback once rated', () => {
    const tree = render({ shipment: { ...shipment, rating: 4.5 }, showFeedback: false });
    expect(textOf(tree)).not.toContain('4.5');
  });

  it('keeps both by default (shipper card unchanged)', () => {
    const text = textOf(render());
    expect(text).toContain('PROOF OF DELIVERY');
    expect(text).toContain('Feedback');
  });

  it('hides the Documents button on the Completed tab, keeping Call', () => {
    const text = textOf(render({ showProofOfDelivery: false, showDocuments: false, showFeedback: true }));
    expect(text).not.toContain('Documents');
    expect(text).not.toContain('PROOF OF DELIVERY');
    expect(text).toContain('Call');
    expect(text).toContain('Feedback');
  });
});
