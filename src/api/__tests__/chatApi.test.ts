jest.mock('../../store', () => ({
  useAppSelector: jest.fn(),
  store: { getState: jest.fn(), dispatch: jest.fn() },
}));

import loadsApi from '../loadsApi';
import axiosClient from '../axiosClient';
import { extractMessagesList } from '../../hooks/chat/useLoadChat';

jest.mock('../axiosClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
  axiosClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('Chat API and Helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('loadsApi.getMessages', () => {
    it('fetches paginated chat messages for a specific load', async () => {
      const mockResponse = {
        data: [
          { _id: 'm1', text: 'Hello', from_role: 'shipper' },
          { _id: 'm2', text: 'Hi', from_role: 'transporter' },
        ],
      };
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: mockResponse });

      const result = await loadsApi.getMessages('load-123', { page: 1, per_page: 20 });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/load-123/messages', {
        params: {
          page: 1,
          per_page: 20,
        },
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('loadsApi.sendMessage', () => {
    it('sends message payload dynamically', async () => {
      const payload = {
        text: 'Counter offer details',
        quote_id: 'q-999',
        attachments: ['https://example.com/doc.pdf'],
      };
      const mockResult = { _id: 'new-msg', ...payload };
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: mockResult });

      const result = await loadsApi.sendMessage('load-123', payload);

      expect(axiosClient.post).toHaveBeenCalledWith('/loads/load-123/messages', payload);
      expect(result).toEqual(mockResult);
    });
  });

  describe('loadsApi.respondToQuote', () => {
    it('accepts quote via API', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true } });

      const result = await loadsApi.respondToQuote('load-123', {
        quote_id: 'q-1',
        action: 'accept',
      });

      expect(axiosClient.post).toHaveBeenCalledWith('/loads/load-123/quotes/respond', {
        quote_id: 'q-1',
        action: 'accept',
      });
      expect(result).toEqual({ success: true });
    });
  });

  describe('extractMessagesList', () => {
    it('extracts messages correctly from different response shapes', () => {
      expect(extractMessagesList(null)).toEqual([]);
      expect(extractMessagesList([{ text: 'A' } as any])).toEqual([{ text: 'A' }]);
      expect(extractMessagesList({ data: [{ text: 'B' } as any] })).toEqual([{ text: 'B' }]);
      expect(extractMessagesList({ messages: [{ text: 'C' } as any] })).toEqual([{ text: 'C' }]);
      expect(extractMessagesList({ items: [{ text: 'D' } as any] })).toEqual([{ text: 'D' }]);
    });
  });
});
