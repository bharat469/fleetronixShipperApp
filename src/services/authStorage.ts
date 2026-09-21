import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthSession } from '../api/types/auth';

const AUTH_SESSION_KEY = '@app/auth_session';

export const authStorage = {
  /**
   * Securely persist the authenticated session JSON to AsyncStorage.
   */
  async saveAuthSession(session: AuthSession): Promise<void> {
    try {
      const jsonValue = JSON.stringify(session);
      await AsyncStorage.setItem(AUTH_SESSION_KEY, jsonValue);
    } catch (error) {
      console.warn('[authStorage] Failed to save session to storage');
    }
  },

  /**
   * Read and parse persisted session JSON safely from AsyncStorage.
   */
  async getAuthSession(): Promise<AuthSession | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(AUTH_SESSION_KEY);
      if (!jsonValue) return null;

      const session = JSON.parse(jsonValue) as AuthSession;
      if (session && session.token && session.user) {
        return session;
      }
      return null;
    } catch (error) {
      console.warn('[authStorage] Corrupted session in storage, clearing key');
      await authStorage.clearAuthSession();
      return null;
    }
  },

  /**
   * Clear persistent session from AsyncStorage on logout or invalid session.
   */
  async clearAuthSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(AUTH_SESSION_KEY);
    } catch (error) {
      console.warn('[authStorage] Failed to clear session from storage');
    }
  },
};
