import React from 'react';
import { useUserRole } from '../../hooks/user/useUserRole';
import ShipperDashboardScreen from './ShipperDashboardScreen';
import TransporterDashboardScreen from './TransporterDashboardScreen';

/**
 * Persona-aware root Home/Dashboard router.
 * Dispatches to ShipperDashboardScreen for Shippers,
 * or TransporterDashboardScreen for Transporters.
 */
export const HomeScreen: React.FC = () => {
  const role = useUserRole();

  if (role === 'shipper') {
    return <ShipperDashboardScreen />;
  }

  return <TransporterDashboardScreen />;
};

export default HomeScreen;
