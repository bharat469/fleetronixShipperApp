import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import userApi from '../../api/userApi';
import { UserProfile } from '../../api/types/user';
import { ApiError } from '../../api/types/auth';
import { useAppDispatch, useAppSelector } from '../../store';
import { updateUser } from '../../store/slices/authSlice';

export const USER_PROFILE_QUERY_KEY = ['userProfile'];

export const useUserProfileQuery = () => {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const query = useQuery<UserProfile, ApiError>({
    queryKey: USER_PROFILE_QUERY_KEY,
    queryFn: () => userApi.getUserProfile(),
    enabled: Boolean(isAuthenticated && token),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  useEffect(() => {
    if (query.data) {
      dispatch(updateUser(query.data));
    }
  }, [query.data, dispatch]);

  return query;
};

export default useUserProfileQuery;
