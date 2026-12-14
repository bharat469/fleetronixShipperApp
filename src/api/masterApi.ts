import axiosClient from './axiosClient';
import {
  MasterVehicleType,
  MasterServiceRadius,
  MasterOwnerType,
  MasterMaterialType,
  MasterCity,
  MasterListResponse,
  MasterNamedItem,
  MasterState,
  MasterFleetSize,
} from '../types/master';

/** Master endpoints return either { data: [...] } or a bare array */
const unwrapList = <T>(data: MasterListResponse<T> | T[] | undefined): T[] => {
  if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
    return data.data;
  }
  return Array.isArray(data) ? data : [];
};

export const masterApi = {
  /**
   * Fetch active vehicle types: GET /api/master/vehicle-types
   */
  async getVehicleTypes(): Promise<MasterVehicleType[]> {
    const response = await axiosClient.get<MasterListResponse<MasterVehicleType> | MasterVehicleType[]>(
      '/master/vehicle-types'
    );
    if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch active owner types: GET /api/master/owner-types
   */
  async getOwnerTypes(): Promise<MasterOwnerType[]> {
    const response = await axiosClient.get<MasterListResponse<MasterOwnerType> | MasterOwnerType[]>(
      '/master/owner-types'
    );
    if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch active material types: GET /api/master/material-types
   */
  async getMaterialTypes(): Promise<MasterMaterialType[]> {
    const response = await axiosClient.get<MasterListResponse<MasterMaterialType> | MasterMaterialType[]>(
      '/master/material-types'
    );
    if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch active service radii: GET /api/master/service-radius
   */
  async getServiceRadius(): Promise<MasterServiceRadius[]> {
    const response = await axiosClient.get<MasterListResponse<MasterServiceRadius> | MasterServiceRadius[]>(
      '/master/service-radius'
    );
    if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch active cities: GET /api/master/cities
   */
  async getCities(): Promise<MasterCity[]> {
    const response = await axiosClient.get<MasterListResponse<MasterCity> | MasterCity[]>(
      '/master/cities'
    );
    if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch active industry types: GET /api/master/industry-types
   */
  async getIndustryTypes(): Promise<MasterNamedItem[]> {
    const response = await axiosClient.get('/master/industry-types');
    return unwrapList<MasterNamedItem>(response.data);
  },

  /**
   * Fetch active business types: GET /api/master/business-types
   */
  async getBusinessTypes(): Promise<MasterNamedItem[]> {
    const response = await axiosClient.get('/master/business-types');
    return unwrapList<MasterNamedItem>(response.data);
  },

  /**
   * Fetch active states: GET /api/master/states
   */
  async getStates(): Promise<MasterState[]> {
    const response = await axiosClient.get('/master/states');
    return unwrapList<MasterState>(response.data);
  },

  /**
   * Fetch active fleet sizes: GET /api/master/fleet-sizes
   */
  async getFleetSizes(): Promise<MasterFleetSize[]> {
    const response = await axiosClient.get('/master/fleet-sizes');
    return unwrapList<MasterFleetSize>(response.data);
  },

  /**
   * Fetch active nature of materials: GET /api/master/nature-of-materials
   */
  async getNatureOfMaterials(): Promise<MasterNamedItem[]> {
    const response = await axiosClient.get('/master/nature-of-materials');
    return unwrapList<MasterNamedItem>(response.data);
  },
};

export default masterApi;

