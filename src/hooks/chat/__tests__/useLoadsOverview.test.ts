jest.mock('../../../api/loadsApi', () => ({
  __esModule: true,
  default: {
    getLoadsOverview: jest.fn(),
  },
}));

jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      auth: {
        token: 'test-token',
        isAuthenticated: true,
        user: { role: 'shipper' },
      },
    }),
}));

import { extractOverviewList, calculateTotalUnread } from '../useLoadsOverview';

describe('useLoadsOverview helpers', () => {
  describe('extractOverviewList', () => {
    it('returns empty array when input is null or undefined', () => {
      expect(extractOverviewList(null)).toEqual([]);
      expect(extractOverviewList(undefined)).toEqual([]);
    });

    it('returns array directly when response is already an array', () => {
      const items = [{ load_id: 'L-1' } as any];
      expect(extractOverviewList(items)).toEqual(items);
    });

    it('extracts from response.data when array', () => {
      const items = [{ load_id: 'L-2' } as any];
      expect(extractOverviewList({ data: items })).toEqual(items);
    });

    it('extracts from response.data.result when array (backend convention)', () => {
      const items = [{ load_id: 'L-result-1' } as any];
      expect(extractOverviewList({ data: { result: items } })).toEqual(items);
    });

    it('extracts from response.data.items when array', () => {
      const items = [{ load_id: 'L-items-1' } as any];
      expect(extractOverviewList({ data: { items } })).toEqual(items);
    });

    it('extracts from response.data.loads when array', () => {
      const items = [{ load_id: 'L-loads-1' } as any];
      expect(extractOverviewList({ data: { loads: items } })).toEqual(items);
    });

    it('extracts from response.loads when array', () => {
      const items = [{ load_id: 'L-3' } as any];
      expect(extractOverviewList({ loads: items })).toEqual(items);
    });

    it('extracts from response.items when array', () => {
      const items = [{ load_id: 'L-4' } as any];
      expect(extractOverviewList({ items: items })).toEqual(items);
    });

    it('extracts from response.results when array', () => {
      const items = [{ load_id: 'L-5' } as any];
      expect(extractOverviewList({ results: items })).toEqual(items);
    });
  });

  describe('calculateTotalUnread', () => {
    it('returns total_unread_count when provided at root', () => {
      expect(calculateTotalUnread({ total_unread_count: 5 })).toBe(5);
    });

    it('returns unread_count when provided at root', () => {
      expect(calculateTotalUnread({ unread_count: 7 })).toBe(7);
    });

    it('returns nested total_unread_count or unread_count in response.data', () => {
      expect(calculateTotalUnread({ data: { total_unread_count: 12 } })).toBe(12);
      expect(calculateTotalUnread({ data: { unread_count: 4 } })).toBe(4);
      expect(calculateTotalUnread({ data: { unread_messages_count: 6 } })).toBe(6);
    });

    it('converts string count to number safely', () => {
      expect(calculateTotalUnread({ unread_count: '8' })).toBe(8);
      expect(calculateTotalUnread({ data: { total_unread_count: '15' } })).toBe(15);
    });

    it('sums unread counts across overview list items', () => {
      const response = {
        data: [
          { load_id: 'L-1', unread_count: 3 },
          { load_id: 'L-2', unread_messages_count: 2 },
          { load_id: 'L-3', chat_count: 4 },
          { load_id: 'L-4', is_read: false }, // Unread item fallback
          { load_id: 'L-5' },
        ],
      };
      expect(calculateTotalUnread(response)).toBe(10);
    });

    it('sums unread counts from nested response.data.result', () => {
      const response = {
        data: {
          result: [
            { load_id: 'L-10', unread_count: 2 },
            { load_id: 'L-11', is_read: false },
          ],
        },
      };
      expect(calculateTotalUnread(response)).toBe(3);
    });

    it('returns 0 when response is empty', () => {
      expect(calculateTotalUnread(null)).toBe(0);
      expect(calculateTotalUnread({})).toBe(0);
    });
  });
});
