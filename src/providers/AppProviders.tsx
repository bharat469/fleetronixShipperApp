import React from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from '../navigation/navigationRef';
import NotificationToastHost from '../components/common/NotificationToastHost';
import { store } from '../store';

/**
 * Initialize QueryClient ONCE outside the component tree
 * to prevent re-creating QueryClient on every render.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
    mutations: {
      retry: 0,
    },
  },
});

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <NavigationContainer ref={navigationRef}>
            {children}
          </NavigationContainer>
          {/* In-app toasts for incoming notifications (rendered above every screen) */}
          <NotificationToastHost />
        </SafeAreaProvider>
      </QueryClientProvider>
    </ReduxProvider>
  );
};

export default AppProviders;
