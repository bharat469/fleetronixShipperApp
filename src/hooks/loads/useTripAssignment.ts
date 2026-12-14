import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import masterApi from '../../api/masterApi';
import fleetApi from '../../api/fleetApi';
import driverApi, { AvailableDriverItem } from '../../api/driverApi';
import { MasterVehicleType, MasterMaterialType, MasterOwnerType } from '../../types/master';
import { AvailableFleetItem } from '../../types/fleet';

/**
 * Hook to fetch Load Details by load_id
 * Query Key: ['load', loadId]
 * Endpoint: GET /api/loads/{load_id}
 */
export const useLoadDetails = (loadId: string) => {
  return useQuery<any>({
    queryKey: ['load', loadId],
    queryFn: () => loadsApi.getLoadDetails(loadId),
    enabled: Boolean(loadId && loadId.trim().length > 0),
    staleTime: 1000 * 60,
  });
};

/**
 * Hook to fetch Existing Assigned Trips for a load
 * Query Key: ['load-trips', loadId]
 * Endpoint: GET /api/loads/{load_id}/all_trip
 */
export const useLoadTrips = (loadId: string) => {
  return useQuery<any[]>({
    queryKey: ['load-trips', loadId],
    queryFn: () => loadsApi.getAllTrips(loadId),
    enabled: Boolean(loadId && loadId.trim().length > 0),
    staleTime: 1000 * 30,
  });
};

/**
 * Hook to fetch Master Vehicle Types
 * Query Key: ['master', 'vehicle-types']
 * Endpoint: GET /api/master/vehicle-types
 */
export const useMasterVehicleTypes = () => {
  return useQuery<MasterVehicleType[]>({
    queryKey: ['master', 'vehicle-types'],
    queryFn: () => masterApi.getVehicleTypes(),
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });
};

/**
 * Hook to fetch Master Material Types
 * Query Key: ['master', 'material-types']
 * Endpoint: GET /api/master/material-types
 */
export const useMasterMaterialTypes = () => {
  return useQuery<MasterMaterialType[]>({
    queryKey: ['master', 'material-types'],
    queryFn: () => masterApi.getMaterialTypes(),
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });
};

/**
 * Hook to fetch Master Owner Types
 * Query Key: ['master', 'owner-types']
 * Endpoint: GET /api/master/owner-types
 */
export const useMasterOwnerTypes = () => {
  return useQuery<MasterOwnerType[]>({
    queryKey: ['master', 'owner-types'],
    queryFn: () => masterApi.getOwnerTypes(),
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });
};

/**
 * Hook to fetch Available Drivers
 * Query Key: ['available-drivers']
 * Endpoint: GET /api/driver/available
 */
export const useAvailableDrivers = () => {
  return useQuery<AvailableDriverItem[]>({
    queryKey: ['available-drivers'],
    queryFn: () => driverApi.getAvailableDrivers(),
    staleTime: 1000 * 60 * 2, // 2 minutes cache
  });
};

/**
 * Hook to fetch Available Fleet (optionally filtered by vehicle_type_id)
 * Query Key: ['available-fleet', vehicleTypeId || 'all']
 * Endpoint: GET /api/fleet-master/?page=1&per_page=1000&status=available
 */
export const useAvailableFleet = (vehicleTypeId?: string) => {
  return useQuery<AvailableFleetItem[]>({
    queryKey: ['available-fleet', vehicleTypeId || 'all'],
    queryFn: () =>
      fleetApi.getAvailableFleet({
        page: 1,
        per_page: 1000,
        status: 'available',
        ...(vehicleTypeId ? { vehicle_type_id: vehicleTypeId } : {}),
      }),
    staleTime: 1000 * 30, // 30 seconds
  });
};

/**
 * Mutation to Assign Trip
 * Endpoint: POST /api/loads/{load_id}/assign-trip (multipart/form-data)
 */
export const useAssignTripMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ loadId, formData }: { loadId: string; formData: FormData }) =>
      loadsApi.assignTrip(loadId, formData),
    onSuccess: (_, { loadId }) => {
      // Invalidate load details, load trips, fleet availability, and main loads list
      queryClient.invalidateQueries({ queryKey: ['load', loadId] });
      queryClient.invalidateQueries({ queryKey: ['load-trips', loadId] });
      queryClient.invalidateQueries({ queryKey: ['available-fleet'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });
};

/**
 * Mutation to Update Trip Status (started, loading, in_transit, at_delivery, delivered, completed)
 * Endpoint: PUT /api/loads/{load_id}/trip-status
 */
export const useUpdateTripStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      loadId,
      status,
      trip_id,
      notes,
    }: {
      loadId: string;
      status: string;
      trip_id?: string;
      notes?: string;
    }) => loadsApi.updateTripStatus(loadId, { status, trip_id, notes }),
    onSuccess: (_, { loadId }) => {
      queryClient.invalidateQueries({ queryKey: ['load', loadId] });
      queryClient.invalidateQueries({ queryKey: ['load-trips', loadId] });
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });
};

/**
 * Mutation to Update Trip / Plan Handover / Report Breakdown
 * Endpoint: POST /api/loads/{load_id}/trip/update (multipart/form-data)
 */
export const useTripHandoverMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ loadId, formData }: { loadId: string; formData: FormData }) =>
      loadsApi.updateTripHandover(loadId, formData),
    onSuccess: (_, { loadId }) => {
      queryClient.invalidateQueries({ queryKey: ['load', loadId] });
      queryClient.invalidateQueries({ queryKey: ['load-trips', loadId] });
      queryClient.invalidateQueries({ queryKey: ['available-fleet'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['activeShipments'] });
    },
  });
};

