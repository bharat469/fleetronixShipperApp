import axiosClient from './axiosClient';
import {
  DriverSearchParams,
  DriverSearchResultItem,
  DriverSearchResponse,
} from '../types/driverSearch';

export interface DriverSearchPaginationResult {
  items: DriverSearchResultItem[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

const normalizeDriverSearchResponse = (
  resData: any,
  defaultPage = 1,
  perPage = 20
): DriverSearchPaginationResult => {
  let rawList: any[] = [];
  let total = 0;
  let page = defaultPage;
  let pages = 1;

  if (Array.isArray(resData)) {
    rawList = resData;
    total = rawList.length;
    pages = Math.max(1, Math.ceil(total / perPage));
  } else if (resData && typeof resData === 'object') {
    if (Array.isArray(resData.data)) {
      rawList = resData.data;
      total = typeof resData.total === 'number' ? resData.total : rawList.length;
      page = typeof resData.page === 'number' ? resData.page : page;
      pages =
        typeof resData.pages === 'number'
          ? resData.pages
          : Math.max(1, Math.ceil(total / perPage));
    } else if (resData.data && typeof resData.data === 'object') {
      const nested = resData.data as any;
      rawList =
        nested.items ||
        nested.drivers ||
        nested.transporters ||
        nested.result ||
        nested.results ||
        [];
      total =
        typeof nested.total === 'number'
          ? nested.total
          : typeof resData.total === 'number'
          ? resData.total
          : rawList.length;
      page =
        typeof nested.page === 'number'
          ? nested.page
          : typeof resData.page === 'number'
          ? resData.page
          : page;
      pages =
        typeof nested.pages === 'number'
          ? nested.pages
          : typeof resData.pages === 'number'
          ? resData.pages
          : Math.max(1, Math.ceil(total / perPage));
    } else if (Array.isArray((resData as any).items)) {
      rawList = (resData as any).items;
      total = typeof resData.total === 'number' ? resData.total : rawList.length;
      pages = Math.max(1, Math.ceil(total / perPage));
    } else if (Array.isArray((resData as any).result)) {
      rawList = (resData as any).result;
      total = typeof resData.total === 'number' ? resData.total : rawList.length;
      pages = Math.max(1, Math.ceil(total / perPage));
    } else if (Array.isArray((resData as any).transporters)) {
      rawList = (resData as any).transporters;
      total = typeof resData.total === 'number' ? resData.total : rawList.length;
      pages = Math.max(1, Math.ceil(total / perPage));
    }
  }

  const items: DriverSearchResultItem[] = rawList.map((item, idx) => {
    const id = String(
      item.id ||
        item._id ||
        item.driver_id ||
        item.transporter_id ||
        item.user_id ||
        `driver-${idx}`
    );
    const driverName =
      item.company_name ||
      item.transporter_company_name ||
      item.transporter_name ||
      item.driver_name ||
      item.full_name ||
      item.name ||
      'Transporter';
    const ratingVal =
      typeof item.rating === 'number'
        ? item.rating
        : typeof item.rating?.average === 'number'
        ? item.rating.average
        : typeof item.transporter_rating?.overall?.average === 'number'
        ? item.transporter_rating.overall.average
        : 4.5;

    return {
      ...item,
      id,
      driver_name: driverName,
      name: driverName,
      full_name: driverName,
      company_name: item.company_name || item.transporter_company_name,
      rating: ratingVal,
      origin: item.source_city || item.source_address || item.origin,
      destination: item.destination_city || item.destination_address || item.destination,
      vehicle_type: item.vehicle_type || item.vehicle_type_name || item.truck_type,
    };
  });

  return {
    items,
    total,
    page,
    per_page: perPage,
    pages,
  };
};

export const driverSearchApi = {
  /**
   * Transporter Persona — Search available drivers based on filters:
   * GET /api/transporter/driver-search
   */
  async searchDrivers(
    params: DriverSearchParams
  ): Promise<DriverSearchPaginationResult> {
    const cleanParams: Record<string, any> = {
      page: params.page || 1,
      per_page: params.per_page || 20,
      sort_by: params.sort_by || 'created_at',
      sort_order: params.sort_order || 'desc',
    };

    if (params.origin_id && params.origin_id.trim()) {
      cleanParams.origin_id = params.origin_id.trim();
    }
    if (params.destination_id && params.destination_id.trim()) {
      cleanParams.destination_id = params.destination_id.trim();
    }
    if (params.from_date && params.from_date.trim()) {
      cleanParams.from_date = params.from_date.trim();
    }
    if (params.to_date && params.to_date.trim()) {
      cleanParams.to_date = params.to_date.trim();
    }
    if (params.vehicle_type_id && params.vehicle_type_id.trim()) {
      cleanParams.vehicle_type_id = params.vehicle_type_id.trim();
    }

    const response = await axiosClient.get<DriverSearchResponse | DriverSearchResultItem[]>(
      '/transporter/driver-search',
      { params: cleanParams }
    );

    return normalizeDriverSearchResponse(response.data, cleanParams.page, cleanParams.per_page);
  },

  /**
   * Shipper Persona — Search available transporters based on filters:
   * GET /api/loads/search-transporters
   */
  async searchTransporters(
    params: DriverSearchParams
  ): Promise<DriverSearchPaginationResult> {
    const cleanParams: Record<string, any> = {
      page: params.page || 1,
      per_page: params.per_page || 20,
      sort_by: params.sort_by || 'created_at',
      sort_order: params.sort_order || 'desc',
    };

    if (params.source_city_id || params.origin_id) {
      cleanParams.source_city_id = (params.source_city_id || params.origin_id)?.trim();
    }
    if (params.destination_city_id || params.destination_id) {
      cleanParams.destination_city_id = (params.destination_city_id || params.destination_id)?.trim();
    }
    if (params.source_city) {
      cleanParams.source_city = params.source_city.trim();
    }
    if (params.destination_city) {
      cleanParams.destination_city = params.destination_city.trim();
    }
    if (params.source_address) {
      cleanParams.source_address = params.source_address.trim();
    }
    if (params.destination_address) {
      cleanParams.destination_address = params.destination_address.trim();
    }
    if (params.source_datetime_from || params.from_date) {
      cleanParams.source_datetime_from = (params.source_datetime_from || params.from_date)?.trim();
    }
    if (params.source_datetime_to || params.to_date) {
      cleanParams.source_datetime_to = (params.source_datetime_to || params.to_date)?.trim();
    }
    if (params.vehicle_type) {
      cleanParams.vehicle_type = params.vehicle_type.trim();
    }
    if (params.type_of_material) {
      cleanParams.type_of_material = params.type_of_material.trim();
    }
    if (params.nature_of_material) {
      cleanParams.nature_of_material = params.nature_of_material.trim();
    }
    if (params.max_payload !== undefined && params.max_payload !== null && params.max_payload !== '') {
      cleanParams.max_payload = params.max_payload;
    }
    if (params.load_unit !== undefined && params.load_unit !== null && params.load_unit !== '') {
      cleanParams.load_unit = params.load_unit;
    }

    console.log('[driverSearchApi] Requesting GET /loads/search-transporters with params:', cleanParams);
    const response = await axiosClient.get<DriverSearchResponse | DriverSearchResultItem[]>(
      '/loads/search-transporters',
      { params: cleanParams }
    );
    console.log('[driverSearchApi] GET /loads/search-transporters responded with status:', response.status);

    return normalizeDriverSearchResponse(response.data, cleanParams.page, cleanParams.per_page);
  },
};

export default driverSearchApi;
