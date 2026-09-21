import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ms, mvs, TruckIcon, PinIcon, NavigationOriginIcon } from '../../helpers';
import { ShipmentStage, ProgressCalculationSource } from '../../api/types/shipments';

export interface ShipmentProgressTrackerProps {
  progress: number; // 0 to 1
  stage?: ShipmentStage;
  progressSource?: ProgressCalculationSource;
  originActive?: boolean;
  truckActive?: boolean;
  destinationActive?: boolean;
}

const TRUCK_SIZE = ms(26);

/**
 * Data-driven Shipment Progress Tracker component.
 * Layout:
 * [Origin icon] ━━━━━ [Truck icon] ━━━━━ [Destination icon]
 *
 * Direct percentage-based placement:
 * - Red line width: `${progress * 100}%`
 * - Truck left position: `${progress * 100}%` with offset `-progress * TRUCK_SIZE`
 * Zero onLayout delays, renders accurately on the very first frame.
 */
export const ShipmentProgressTracker: React.FC<ShipmentProgressTrackerProps> = ({
  progress,
  originActive = true,
  destinationActive = false,
}) => {
  // Normalize progress strictly between 0.0 and 1.0
  let normalized = 0;
  if (typeof progress === 'number' && !isNaN(progress)) {
    normalized = progress > 1 ? progress / 100 : progress;
  }
  const clampedProgress = Math.max(0, Math.min(1, normalized));
  const progressPercent = Math.round(clampedProgress * 100);

  // Determine whether destination has been reached
  const isDestinationReached = destinationActive || clampedProgress >= 0.95;

  return (
    <View style={styles.container}>
      {/* 1. Left Origin Icon (Pickup / Send / Navigation Marker) */}
      <View
        style={[
          styles.endpointCircle,
          originActive ? styles.originCircleActive : styles.endpointCircleInactive,
        ]}
      >
        <NavigationOriginIcon
          width={ms(13)}
          height={mvs(13)}
          color={originActive ? '#DC2626' : '#94A3B8'}
        />
      </View>

      {/* 2. Responsive Track Line with Moving Truck Marker & Progress Fill */}
      <View style={styles.trackArea}>
        {/* Inactive Base Track Line (Light Grey) */}
        <View style={styles.trackLineInactive} />

        {/* Active Track Line (Primary Red Fill placed accordingly) */}
        <View
          style={[
            styles.trackLineActive,
            {
              width: `${progressPercent}%`,
            },
          ]}
        />

        {/* Moving Delivery Truck Marker */}
        <View
          style={[
            styles.truckWrapper,
            {
              left: `${progressPercent}%`,
              transform: [{ translateX: -clampedProgress * TRUCK_SIZE }],
            },
          ]}
        >
          <View style={styles.truckCircle}>
            <TruckIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
          </View>
        </View>
      </View>

      {/* 3. Right Destination Icon (Destination Map Pin Marker) */}
      <View
        style={[
          styles.endpointCircle,
          isDestinationReached ? styles.destCircleActive : styles.endpointCircleInactive,
        ]}
      >
        <PinIcon
          width={ms(13)}
          height={mvs(13)}
          color={isDestinationReached ? '#DC2626' : '#94A3B8'}
        />
      </View>
    </View>
  );
};

export default ShipmentProgressTracker;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: mvs(10),
    paddingHorizontal: ms(2),
    height: mvs(32),
  },

  /* Endpoints */
  endpointCircle: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    justifyContent: 'center',
    alignItems: 'center',
  },
  originCircleActive: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  destCircleActive: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  endpointCircleInactive: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  /* Track Area */
  trackArea: {
    flex: 1,
    height: mvs(32),
    marginHorizontal: ms(6),
    justifyContent: 'center',
    position: 'relative',
  },
  trackLineInactive: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: mvs(3.5),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(2),
  },
  trackLineActive: {
    position: 'absolute',
    left: 0,
    height: mvs(3.5),
    backgroundColor: '#DC2626',
    borderRadius: ms(2),
    zIndex: 1,
  },

  /* Truck Wrapper and Marker */
  truckWrapper: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 10,
  },
  truckCircle: {
    width: TRUCK_SIZE,
    height: TRUCK_SIZE,
    borderRadius: TRUCK_SIZE / 2,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
  },
});
