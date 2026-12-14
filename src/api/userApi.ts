import axiosClient from './axiosClient';
import { UserProfile, UserProfileResponse, UpdateUserProfilePayload } from './types/user';
import { store } from '../store';
import { normalizeRole } from '../types/role';

/** Accepts { data: profile } or a bare profile; returns null when there is no profile object */
const unwrapProfile = (body: any): UserProfile | null => {
  if (!body || typeof body !== 'object') return null;
  if ('data' in body || 'success' in body) {
    return body.data && typeof body.data === 'object' ? (body.data as UserProfile) : null;
  }
  return body as UserProfile;
};

/** Sign-up details as the base; persona profile values win where they are actually set */
const mergeProfiles = (base: UserProfile, persona: UserProfile | null): UserProfile => {
  const merged: any = { ...base };
  if (persona) {
    Object.entries(persona).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') merged[key] = value;
    });
  }
  return merged as UserProfile;
};

export const userApi = {
  /**
   * Fetch authenticated user profile details.
   * Dynamically calls /transporter/profile for transporters and /shipper/profile for shippers.
   * Authorization header with bearer access token is automatically attached by axiosClient interceptor.
   */
  async getUserProfile(): Promise<UserProfile> {
    const rawRole = store.getState().auth.user?.role;
    const role = normalizeRole(rawRole);
    const endpoint = role === 'transporter' ? '/transporter/profile' : '/shipper/profile';

    try {
      const response = await axiosClient.get<UserProfileResponse | UserProfile>(endpoint);
      const profile = unwrapProfile(response.data);

      // A newly signed-up account has no company details yet, so the persona endpoint can return
      // data: null (or a record without primary details). The sign-up details (name, email,
      // mobile, PAN, company) live in /user/profile, so fill from there instead of showing an
      // empty profile with placeholder "TR" initials.
      if (!profile || (!profile.first_name && !profile.email)) {
        try {
          const userRes = await axiosClient.get<UserProfileResponse | UserProfile>('/user/profile');
          const signUpDetails = unwrapProfile(userRes.data);
          if (signUpDetails) {
            return mergeProfiles(signUpDetails, profile);
          }
        } catch {
          // Keep whatever the persona endpoint returned
        }
      }
      return (profile || {}) as UserProfile;
    } catch (err: any) {
      const status = err?.response?.status;
      // If persona-specific endpoint fails with 401, 403, or 404, fallback to universal /user/profile
      if (status === 401 || status === 403 || status === 404) {
        try {
          const fallbackRes = await axiosClient.get<UserProfileResponse | UserProfile>('/user/profile');
          if (fallbackRes.data && typeof fallbackRes.data === 'object' && 'data' in fallbackRes.data && fallbackRes.data.data) {
            return fallbackRes.data.data;
          }
          return fallbackRes.data as UserProfile;
        } catch {
          // Fallback failed, throw original error
        }
      }
      throw err;
    }
  },

  /**
   * Update company details via PATCH /transporter/company-details or /shipper/company-details.
   * Sends only the modified fields (partial PATCH update) as JSON or FormData with blobs for documents.
   */
  async updateUserProfile(payload: UpdateUserProfilePayload): Promise<UserProfileResponse> {
    const rawRole = store.getState().auth.user?.role;
    const role = normalizeRole(rawRole);
    const endpoint = role === 'transporter' ? '/transporter/company-details' : '/shipper/company-details';

    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

    const response = await axiosClient.patch<UserProfileResponse>(
      endpoint,
      payload,
      isFormData
        ? {
            headers: {
              accept: '*/*',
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


