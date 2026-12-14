import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import PaymentsSection from '../PaymentsSection';

const summary: any = {
  totalAmount: 82000,
  formattedTotalAmount: '₹82,000',
  pendingAmount: 59500,
  formattedPendingAmount: '₹59,500',
  receivedAmount: 22500,
  formattedReceivedAmount: '₹22,500',
  paidPercentage: 27,
  pendingPercentage: 73,
  hasPaymentData: true,
};

const textOf = (tree: any) =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join('')).join(' | ');

describe('PaymentsSection settled-amount label', () => {
  it('shows "Received Amount" on the transporter dashboard', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<PaymentsSection paymentSummary={summary} paidLabel="Received Amount" />);
    });
    const text = textOf(tree);
    expect(text).toContain('Received Amount');
    expect(text).not.toContain('Paid Amount');
    expect(text).toContain('₹22,500');
  });

  it('keeps "Paid Amount" by default (shipper dashboard unchanged)', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<PaymentsSection paymentSummary={summary} />);
    });
    expect(textOf(tree)).toContain('Paid Amount');
  });
});
