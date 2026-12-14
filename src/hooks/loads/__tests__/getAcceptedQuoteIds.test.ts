import { getAcceptedQuoteIds } from '../useLoadsQueries';

jest.mock('../../../store', () => ({ useAppSelector: jest.fn() }));
jest.mock('../../../api/loadsApi', () => ({}));

describe('getAcceptedQuoteIds (GET /loads/quotes/sent)', () => {
  it('returns only the accepted quote ids', () => {
    const response = {
      success: true,
      data: [
        { _id: 'q-acc', status: 'accepted', load_status: 'accepted' },
        { _id: 'q-pend', status: 'pending' },
        { _id: 'q-rej', status: 'rejected' },
      ],
    };
    expect([...getAcceptedQuoteIds(response)]).toEqual(['q-acc']);
  });

  it('handles wrapped lists and a failed call', () => {
    expect([...getAcceptedQuoteIds({ data: { quotes: [{ _id: 'a', status: 'Accepted' }] } })]).toEqual(['a']);
    expect(getAcceptedQuoteIds(null).size).toBe(0);
  });
});
