import { mapBrowseLoadItem, getPublicQuoteState } from '../browseLoadsMapper';

const ME = '6a5dac9d569c4b6fa1fcc8ad';
const OTHER = '6ac7573a31c21d25c46cb488';

// GET /loads/browse items (fields from the live API)
const state = (raw: any) => getPublicQuoteState(mapBrowseLoadItem(raw), ME);

describe('getPublicQuoteState (transporter Public Listing)', () => {
  it('new open load, not quoted → new (Send Quote)', () => {
    expect(state({ _id: 'a', status: 'open', has_quoted: false, quote_count: 0 })).toBe('new');
    // other transporters have quoted, still open to quotes
    expect(state({ _id: 'b', status: 'quoted', has_quoted: false, lowest_quote_amount: 2000 })).toBe('new');
  });

  it('own quote sent but not accepted → quoted (Send Message)', () => {
    expect(state({ _id: 'c', status: 'open', has_quoted: true, my_quote_id: 'q', my_quote_status: 'pending' })).toBe('quoted');
    expect(state({ _id: 'd', status: 'negotiating', has_quoted: true, my_quote_status: 'counter_offered' })).toBe('quoted');
  });

  it('own quote accepted → accepted (Approve + Send Message)', () => {
    expect(state({ _id: 'e', status: 'accepted', has_quoted: true, my_quote_status: 'accepted', selected_transporter_id: ME })).toBe('accepted');
    // counter accepted: my_quote_status stays counter_offered, but this transporter is selected
    expect(state({ _id: 'f', status: 'accepted', has_quoted: true, my_quote_status: 'counter_offered', selected_transporter_id: ME })).toBe('accepted');
  });

  it('load accepted with another transporter → none', () => {
    expect(state({ _id: 'g', status: 'accepted', has_quoted: false, selected_transporter_id: OTHER })).toBe('none');
  });
});
