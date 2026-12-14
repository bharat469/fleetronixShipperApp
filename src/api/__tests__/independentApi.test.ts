import independentApi from '../independentApi';
import masterApi from '../masterApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } },
}));

describe('independentApi', () => {
  beforeEach(() => jest.clearAllMocks());

  it('searches shippers with search + all=true', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: { data: [{ shipper_id: 's1', company_name: 'A' }] } });
    await expect(independentApi.searchShippers('bhar')).resolves.toEqual([{ shipper_id: 's1', company_name: 'A' }]);
    expect(axiosClient.get).toHaveBeenCalledWith('/independent/shippers', { params: { search: 'bhar', all: true } });
  });

  it('creates a trip with JSON headers', async () => {
    (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true } });
    const payload: any = { source_city_id: 'a', destination_city_id: 'b', type_of_material: 'Cement' };
    await independentApi.createTrip(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/independent/trips', payload, {
      headers: { accept: '*/*', 'Content-Type': 'application/json' },
    });
  });

  it('loads nature of materials from the master endpoint', async () => {
    (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: { data: [{ id: 'n1', name: 'Dry Bulk' }] } });
    await expect(masterApi.getNatureOfMaterials()).resolves.toEqual([{ id: 'n1', name: 'Dry Bulk' }]);
    expect(axiosClient.get).toHaveBeenCalledWith('/master/nature-of-materials');
  });
});
