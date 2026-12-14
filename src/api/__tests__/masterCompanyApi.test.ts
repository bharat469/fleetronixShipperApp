import masterApi from '../masterApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } },
}));

describe('masterApi company masters', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ['getIndustryTypes', '/master/industry-types'],
    ['getBusinessTypes', '/master/business-types'],
    ['getStates', '/master/states'],
  ] as const)('%s calls %s and unwraps data', async (method, url) => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: { data: [{ id: '1', name: 'X' }] },
    });
    await expect(masterApi[method]()).resolves.toEqual([{ id: '1', name: 'X' }]);
    expect(axiosClient.get).toHaveBeenCalledWith(url);
  });

  it('accepts a bare array response', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [{ id: '2', name: 'Y' }] });
    await expect(masterApi.getStates()).resolves.toEqual([{ id: '2', name: 'Y' }]);
  });
});
