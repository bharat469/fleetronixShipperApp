import axiosClient from '../axiosClient';
import loadsApi from '../loadsApi';
import masterApi from '../masterApi';
import fleetApi from '../fleetApi';
import driverApi from '../driverApi';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
}));

describe('Trip Assignment API Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('masterApi', () => {
    it('fetches master owner types correctly', async () => {
      const mockOwnerTypes = [
        { id: 'ot1', name: 'Self-Owned', is_active: true },
        { id: 'ot2', name: 'Leased', is_active: true },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockOwnerTypes },
      });

      const res = await masterApi.getOwnerTypes();
      expect(axiosClient.get).toHaveBeenCalledWith('/master/owner-types');
      expect(res).toEqual(mockOwnerTypes);
    });

    it('fetches master material types correctly', async () => {
      const mockMaterialTypes = [
        { id: 'mt1', name: 'Cement', is_active: true },
        { id: 'mt2', name: 'Steel', is_active: true },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockMaterialTypes },
      });

      const res = await masterApi.getMaterialTypes();
      expect(axiosClient.get).toHaveBeenCalledWith('/master/material-types');
      expect(res).toEqual(mockMaterialTypes);
    });
  });

  describe('driverApi', () => {
    it('fetches available drivers correctly', async () => {
      const mockDrivers = [
        { id: 'drv1', full_name: 'Sahil Modi', driver_source: 'self' },
        { id: 'drv2', full_name: 'Mathew Andres', driver_source: 'managed' },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockDrivers },
      });

      const res = await driverApi.getAvailableDrivers();
      expect(axiosClient.get).toHaveBeenCalledWith('/driver/available');
      expect(res).toEqual(mockDrivers);
    });
  });

  describe('fleetApi', () => {
    it('fetches available fleet filtered by vehicle_type_id', async () => {
      const mockFleet = [
        { id: 'flt1', vehicle_registration_no: 'NL01CT0234', max_payload: 35000 },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockFleet },
      });

      const res = await fleetApi.getAvailableFleet({
        vehicle_type_id: 'vtype123',
      });
      expect(axiosClient.get).toHaveBeenCalledWith('/fleet-master/', {
        params: {
          page: 1,
          per_page: 1000,
          status: 'available',
          vehicle_type_id: 'vtype123',
        },
      });
      expect(res).toEqual(mockFleet);
    });

    it('fetches all available fleet when vehicle_type_id is not provided', async () => {
      const mockFleet = [
        { id: 'flt1', vehicle_registration_no: 'UP16 CZ7898', max_payload: 50 },
        { id: 'flt2', vehicle_registration_no: 'DL01 AB1234', max_payload: 40 },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockFleet },
      });

      const res = await fleetApi.getAvailableFleet();
      expect(axiosClient.get).toHaveBeenCalledWith('/fleet-master/', {
        params: {
          page: 1,
          per_page: 1000,
          status: 'available',
        },
      });
      expect(res).toEqual(mockFleet);
    });
  });

  describe('loadsApi Trip Assignment', () => {
    it('fetches load details by id', async () => {
      const mockLoad = { _id: 'load123', load_number: 'LD20260730004' };
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockLoad },
      });

      const res = await loadsApi.getLoadDetails('load123');
      expect(axiosClient.get).toHaveBeenCalledWith('/loads/load123', {
        headers: { accept: '*/*' },
      });
      expect(res).toEqual(mockLoad);
    });

    it('fetches all trips assigned for a load', async () => {
      const mockTrips = [
        { id: 'trip1', vehicle_registration_no: 'NL01CT0234', actual_material_loaded: 1200 },
      ];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: mockTrips },
      });

      const res = await loadsApi.getAllTrips('load123');
      expect(axiosClient.get).toHaveBeenCalledWith('/loads/load123/all_trip', {
        headers: { accept: '*/*' },
      });
      expect(res).toEqual(mockTrips);
    });

    it('reads trips from the actual { data: { trips } } response shape', async () => {
      const mockTrips = [{ status: 'assigned', load_capacity: '100', actual_material_loaded: '1000' }];
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { data: { load_id: 'load123', load_number: 'LD1', route: 'A → B', trips: mockTrips } },
      });

      await expect(loadsApi.getAllTrips('load123')).resolves.toEqual(mockTrips);
    });

    it('submits assign-trip as multipart form-data', async () => {
      const formData = new FormData();
      formData.append('vehicle_type', 'vtype1');
      formData.append('vehicle_no', 'flt1');
      formData.append('load_capacity', '35000');
      formData.append('actual_material_loaded', '1200');
      formData.append('material_type', 'mt1');
      formData.append('driver_id', 'drv1');
      formData.append('amount', '2000');

      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Trip assigned successfully' },
      });

      const res = await loadsApi.assignTrip('load123', formData);
      expect(axiosClient.post).toHaveBeenCalledWith(
        '/loads/load123/assign-trip',
        formData,
        expect.objectContaining({
          headers: expect.objectContaining({
            accept: '*/*',
          }),
        })
      );
      expect(res).toEqual({ success: true, message: 'Trip assigned successfully' });
    });

    it('submits updateTripHandover as multipart form-data to /loads/{loadId}/trip/update', async () => {
      const formData = new FormData();
      formData.append('trip_id', 'trip_abc123');
      formData.append('is_driver_change', 'false');
      formData.append('is_fleet_change', 'true');
      formData.append('is_both_change', 'false');
      formData.append('is_plan_handover', 'true');
      formData.append('vehicle_id', 'veh_999');

      (axiosClient.put as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Trip updated successfully' },
      });

      const res = await loadsApi.updateTripHandover('load123', formData);
      expect(axiosClient.put).toHaveBeenCalledWith(
        '/loads/load123/trip/update',
        formData,
        expect.objectContaining({
          headers: expect.objectContaining({
            accept: '*/*',
          }),
        })
      );
      expect(res).toEqual({ success: true, message: 'Trip updated successfully' });
    });
  });
});
