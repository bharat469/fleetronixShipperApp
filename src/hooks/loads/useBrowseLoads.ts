import { useUserRole } from '../user/useUserRole';
import {
  usePersonaLoads,
  UsePersonaLoadsOptions,
} from './useLoadsQueries';
import {
  LoadTabKey,
  LoadsFilterState,
} from '../../types/loads/browseLoads';

export { BROWSE_LOADS_QUERY_KEY } from './useLoadsQueries';

export interface UseBrowseLoadsOptions {
  tab?: LoadTabKey;
  page?: number;
  perPage?: number;
  search?: string;
  fromDate?: string;
  toDate?: string;
  filters?: LoadsFilterState;
  enabled?: boolean;
}

/**
 * Backwards-compatible hook that automatically retrieves the logged-in user's
 * persona (shipper or transporter) from Redux and invokes the appropriate query.
 */
export const useBrowseLoads = (options?: UseBrowseLoadsOptions) => {
  const persona = useUserRole();

  return usePersonaLoads({
    tab: options?.tab || 'public',
    page: options?.page,
    perPage: options?.perPage,
    search: options?.search,
    fromDate: options?.fromDate,
    toDate: options?.toDate,
    filters: options?.filters,
    enabled: options?.enabled,
    persona,
  });
};

export default useBrowseLoads;
