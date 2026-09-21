import { RootState, useAppSelector } from '../../store';
import { UserRole, normalizeRole } from '../../types/role';

export const selectUserRole = (state: RootState): UserRole => {
  return normalizeRole(state.auth.user?.role);
};

export const useUserRole = (): UserRole => {
  const userRole = useAppSelector(selectUserRole);
  return userRole;
};

export default useUserRole;
