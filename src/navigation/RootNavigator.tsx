import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAppSelector } from '../store';
import { useBootstrapSession } from '../hooks/auth/useBootstrapSession';
import { BeforeAuthNavigator } from './BeforeAuthNavigator';
import { AfterAuthNavigator } from './AfterAuthNavigator';
import { Colors } from '../helpers';

export const RootNavigator: React.FC = () => {
  // Bootstrap session restoration on application startup
  useBootstrapSession();

  const { isAuthenticated, isInitializing } = useAppSelector((state) => state.auth);

  if (isInitializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary.main} />
      </View>
    );
  }

  return isAuthenticated ? <AfterAuthNavigator /> : <BeforeAuthNavigator />;
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary[50],
  },
});

export default RootNavigator;
