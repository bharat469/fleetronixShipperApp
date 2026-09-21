import { useQueryClient } from '@tanstack/react-query';
import { authStorage } from '../../services/authStorage';
import { useAppDispatch } from '../../store';
import { clearSession } from '../../store/slices/authSlice';

export const useLogout = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const logout = async () => {
    // 1. Clear AsyncStorage session
    await authStorage.clearAuthSession();

    // 2. Dispatch Redux logout action
    dispatch(clearSession());

    // 3. Clear TanStack Query cache
    queryClient.clear();
  };

  return { logout };
};

export default useLogout;
