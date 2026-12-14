import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  patch: jest.fn(),
  interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } },
}));
jest.mock('../../store', () => ({
  store: { getState: () => ({ auth: { user: { role: 'transporter' } } }) },
}));

import userApi from '../userApi';

// What sign-up stores (GET /api/user/profile)
const signUpDetails = {
  user_id: 'u1',
  first_name: 'Ravi',
  last_name: 'Kumar',
  email: 'ravi@example.com',
  mobile: '9000000000',
  pan: 'ABCDE1234F',
  company_name: 'Ravi Transport',
  role: 'transporter',
};

describe('userApi.getUserProfile', () => {
  beforeEach(() => jest.clearAllMocks());

  it('fills a new transporter (persona profile data: null) from the sign-up details', async () => {
    (axiosClient.get as jest.Mock)
      .mockResolvedValueOnce({ data: { success: true, message: 'Profile not completed', data: null } })
      .mockResolvedValueOnce({ data: { success: true, data: signUpDetails } });

    const profile = await userApi.getUserProfile();

    expect(axiosClient.get).toHaveBeenNthCalledWith(1, '/transporter/profile');
    expect(axiosClient.get).toHaveBeenNthCalledWith(2, '/user/profile');
    expect(profile.first_name).toBe('Ravi');
    expect(profile.last_name).toBe('Kumar');
    expect(profile.email).toBe('ravi@example.com');
    expect(profile.mobile).toBe('9000000000');
    expect(profile.pan).toBe('ABCDE1234F');
    // never the response wrapper itself
    expect((profile as any).success).toBeUndefined();
  });

  it('keeps persona profile values and adds missing primary details', async () => {
    (axiosClient.get as jest.Mock)
      .mockResolvedValueOnce({
        data: { success: true, data: { company_info: { company_legal_name: 'Ravi Transport Pvt Ltd' }, first_name: null } },
      })
      .mockResolvedValueOnce({ data: { success: true, data: signUpDetails } });

    const profile = await userApi.getUserProfile();
    expect(profile.first_name).toBe('Ravi');
    expect(profile.company_info?.company_legal_name).toBe('Ravi Transport Pvt Ltd');
  });

  it('does not call /user/profile when the persona profile is complete', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({
      data: { success: true, data: { first_name: 'Saqib', email: 's@example.com' } },
    });

    const profile = await userApi.getUserProfile();
    expect(profile.first_name).toBe('Saqib');
    expect(axiosClient.get).toHaveBeenCalledTimes(1);
  });
});
