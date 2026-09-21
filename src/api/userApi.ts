import axiosClient from './axiosClient';
import { UserProfile, UserProfileResponse, UpdateUserProfilePayload } from './types/user';

export const userApi = {
  /**
   * Fetch authenticated user profile details from /user/profile endpoint.
   * Authorization header with bearer access token is automatically attached by axiosClient interceptor.
   */
  async getUserProfile(): Promise<UserProfile> {
    const response = await axiosClient.get<UserProfileResponse | UserProfile>('/shipper/profile');

    if (response.data && typeof response.data === 'object' && 'data' in response.data && response.data.data) {
      return response.data.data;
    }
    return response.data as UserProfile;
  },

  /**
   * Update shipper company details via PATCH /shipper/company-details endpoint.
   * Sends only the modified fields (partial PATCH update) as JSON or FormData with blobs for documents.
   */
  async updateUserProfile(payload: UpdateUserProfilePayload): Promise<UserProfileResponse> {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

    const response = await axiosClient.patch<UserProfileResponse>(
      '/shipper/company-details',
      payload,
      isFormData
        ? {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            transformRequest: (data) => data,
          }
        : undefined
    );
    return response.data;
  },

  async updateCompanyDetails(payload: UpdateUserProfilePayload): Promise<UserProfileResponse> {
    return this.updateUserProfile(payload);
  },
};

export default userApi;


