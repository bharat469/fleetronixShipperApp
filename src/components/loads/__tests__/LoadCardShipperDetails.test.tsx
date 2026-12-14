import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
import LoadCard from '../LoadCard';
import { mapBrowseLoadsResponse, maskMobileNumber } from '../../../services/loads/browseLoadsMapper';

// GET /loads/quote-requests/received items (shape from the live API)
const receivedResponse = {
  success: true,
  data: [
    {
      _id: 'qr-new',
      load_id: 'load-new',
      load_number: 'LD20261027001',
      status: 'viewed',
      load_unit: 3,
      max_payload: 60.0,
      quote_id: null,
      counter_amount: 0,
      vehicle_type: 'Bulker',
      type_of_material: 'Automobiles',
      shipper_company_name: 'Local Aggregators',
      transporter_company_name: 'Maersk Pvt Ltd',
      company_profile: 'Maersk Pvt Ltd',
      shipper_contact: {
        company: 'Local Aggregators',
        email: 'shipper@example.com',
        mobile: '8302526512',
        name: 'Vaishali Chandna',
      },
    },
    {
      _id: 'qr-quoted',
      load_id: 'load-quoted',
      load_number: 'LD20260730005',
      status: 'quoted',
      load_unit: 1,
      max_payload: 1200.0,
      quote_id: 'quote-1',
      quoted_amount: 1200.0,
      // the transporter's own quote echoed back, not a shipper counter
      counter_amount: 1200.0,
      shipper_company_name: 'Local Aggregators',
      transporter_company_name: 'Maersk Pvt Ltd',
      shipper_contact: { company: 'Local Aggregators', mobile: '8302526512', name: 'Vaishali Chandna' },
    },
    {
      _id: 'qr-countered',
      load_id: 'load-countered',
      load_number: 'LD20260730009',
      status: 'quoted',
      load_unit: 2,
      max_payload: 10,
      quote_id: 'quote-2',
      quoted_amount: 5000.0,
      counter_amount: 4500.0,
      shipper_company_name: 'Local Aggregators',
      transporter_company_name: 'Maersk Pvt Ltd',
      shipper_contact: { company: 'Local Aggregators', mobile: '8302526512', name: 'Vaishali Chandna' },
    },
  ],
};

const texts = (tree: any) =>
  tree.root.findAllByType(Text).map((t: any) => [].concat(t.props.children).join(''));

const renderCard = (item: any, props: any = {}) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<LoadCard item={item} isLoadRequest {...props} />);
  });
  return tree;
};

describe('Transporter Loads Requested card: shipper details, unit, quote/counter', () => {
  const [fresh, quoted, countered] = mapBrowseLoadsResponse(receivedResponse, {
    transporterQuoteRequests: true,
  });

  it('shows the shipper company, contact name and masked mobile (not the transporter company)', () => {
    const shown = texts(renderCard(fresh, { showShipperDetails: true }));
    expect(shown).toContain('Local Aggregators');
    expect(shown).not.toContain('Maersk Pvt Ltd');
    expect(shown).toContain('Vaishali Chandna');
    expect(shown).toContain('83******12');
    expect(shown.join(' ')).not.toContain('8302526512');
  });

  it('uses the load unit from the API instead of a default Ton', () => {
    expect(fresh.weight).toBe('60 Quintal');
    expect(quoted.weight).toBe('1200 KG');
    expect(countered.weight).toBe('10 Ton');
  });

  it('shows only the quoted amount and no Approve/Reject when the counter is the own quote echoed back', () => {
    expect(quoted.counterAmount).toBeUndefined();
    expect(quoted.canApproveQuote).toBe(false);
    const shown = texts(renderCard(quoted, { showShipperDetails: true }));
    expect(shown.join(' ')).toContain('Quoted amount:');
    expect(shown.join(' ')).not.toContain('Counter amount:');
    expect(shown).not.toContain('Approve');
    expect(shown).not.toContain('Reject');
  });

  it('shows Quoted, Counter and Approve/Reject for a real shipper counter', () => {
    expect(countered.counterAmount).toBe(4500);
    expect(countered.canApproveQuote).toBe(true);
    const shown = texts(renderCard(countered, { showShipperDetails: true }));
    expect(shown).toContain('₹5,000');
    expect(shown).toContain('₹4,500');
    expect(shown).toContain('Approve');
    expect(shown).toContain('Reject');
  });

  it('keeps the existing header when showShipperDetails is not set', () => {
    const [defaultMapped] = mapBrowseLoadsResponse(receivedResponse);
    expect(texts(renderCard(defaultMapped))).toContain('Maersk Pvt Ltd');
    // without the option the echoed counter is kept as before
    expect(mapBrowseLoadsResponse(receivedResponse)[1].counterAmount).toBe(1200);
  });
});

describe('maskMobileNumber', () => {
  it('keeps the first two and last two digits', () => {
    expect(maskMobileNumber('8302526512')).toBe('83******12');
    expect(maskMobileNumber('+91 83025 26512')).toBe('91********12');
    expect(maskMobileNumber('')).toBeUndefined();
    expect(maskMobileNumber(null)).toBeUndefined();
  });
});
