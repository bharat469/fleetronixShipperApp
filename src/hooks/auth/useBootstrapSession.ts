import { useEffect } from 'react';
import { authStorage } from '../../services/authStorage';
import { useAppDispatch } from '../../store';
import { setSession, setInitializing, clearSession } from '../../store/slices/authSlice';

/**
 * Custom hook to restore persisted session from AsyncStorage on App startup.
 * Prevents brief flashing of login screen before session is restored.
 */
export const useBootstrapSession = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let isMounted = true;

    const bootstrapAsync = async () => {
      try {
        const session = await authStorage.getAuthSession();

        if (!isMounted) return;

        if (session && session.token && session.user) {
          dispatch(setSession(session));
        } else {
          dispatch(clearSession());
        }
      } catch (error) {
        if (isMounted) {
          await authStorage.clearAuthSession();
          dispatch(clearSession());
        }
      } finally {
        if (isMounted) {
          dispatch(setInitializing(false));
        }
      }
    };

    bootstrapAsync();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);
};

export default useBootstrapSession;
