import loadsApi from '../../api/loadsApi';
import {
  BrowseLoadsParams,
  RawBrowseLoadsResponse,
} from '../../types/loads/browseLoads';
import { UserRole } from '../../types/role';

/**
 * Service adapter for Transporter Loads API.
 * Delegates directly to centralized loadsApi.
 */
export const browseLoadsApi = {
  /**
   * Transporter Public Loads:
   * GET /api/loads/browse?page=1&per_page=20&load_type=public&sort_order=desc
   */
  async getBrowseLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    return loadsApi.getTransporterPublicLoads(params);
  },

  /**
   * Transporter Load Requests:
   * GET /api/loads/quote-requests/received?page=1&per_page=20&load_type=private&sort_order=desc
   */
  async getTransporterRequests(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    return loadsApi.getTransporterQuoteRequests(params);
  },

  /**
   * Transporter Accepted Loads:
   * GET /api/loads/accepted/transporter?page=1&per_page=20&sort_by=created_at&sort_order=desc
   */
  async getAcceptedLoads(
    params?: BrowseLoadsParams,
    persona: UserRole = 'transporter'
  ): Promise<RawBrowseLoadsResponse> {
    return loadsApi.getAcceptedLoads(persona, params);
  },

  /**
   * Transporter Rejected / Declined Loads:
   * GET /api/loads/quote-requests/received?page=1&per_page=20&status=declined&sort_order=desc
   */
  async getDeclinedLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    return loadsApi.getTransporterDeclinedLoads(params);
  },

  /**
   * Respond to a quote request (Transporter submits quote response)
   * POST /api/loads/quote-requests/{quoteRequestId}/respond
   */
  async respondToQuoteRequest(quoteRequestId: string, payload: any): Promise<any> {
    return loadsApi.respondToQuoteRequest(quoteRequestId, payload);
  },
};

export default browseLoadsApi;
