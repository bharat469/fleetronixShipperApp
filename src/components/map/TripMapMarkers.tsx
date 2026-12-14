import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, ms, mvs, rf, TruckIcon } from '../../helpers';
import { MapCoordinates, TripMapMarkerProps } from '../../types/map';

let NativeMarker: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const RNMaps = require('react-native-maps');
  NativeMarker = RNMaps.Marker || (RNMaps.default && RNMaps.default.Marker);
} catch (_e) {
  NativeMarker = null;
}

export type MarkerCoordinate = MapCoordinates;

export const PickupMarker: React.FC<TripMapMarkerProps> = ({
  coordinate,
  title = 'Pickup Location',
  description,
  onPress,
}) => {
  const content = (
    <View style={styles.markerContainer}>
      <View style={styles.pickupCircle}>
        <Text style={styles.pickupText}>S</Text>
      </View>
    </View>
  );

  if (NativeMarker) {
    return (
      <NativeMarker
        coordinate={coordinate}
        title={title}
        description={description}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={false}
        onPress={onPress}
      >
        {content}
      </NativeMarker>
    );
  }

  return content;
};

export const DeliveryMarker: React.FC<TripMapMarkerProps> = ({
  coordinate,
  title = 'Delivery Location',
  description,
  onPress,
}) => {
  const content = (
    <View style={styles.markerContainer}>
      <View style={styles.deliveryCircle}>
        <Text style={styles.deliveryText}>D</Text>
      </View>
    </View>
  );

  if (NativeMarker) {
    return (
      <NativeMarker
        coordinate={coordinate}
        title={title}
        description={description}
        anchor={{ x: 0.5, y: 0.5 }}
        tracksViewChanges={false}
        onPress={onPress}
      >
        {content}
      </NativeMarker>
    );
  }

  return content;
};

export const DriverMarker: React.FC<TripMapMarkerProps> = ({
  coordinate,
  title = 'Driver Location',
  description,
  heading,
  onPress,
}) => {
  const rotationStyle = heading != null ? { transform: [{ rotate: `${heading}deg` }] } : null;

  const content = (
    <View style={styles.driverMarkerContainer}>
      <View style={styles.driverPulseRing} />
      <View style={[styles.driverCircle, rotationStyle]}>
        <TruckIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
      </View>
    </View>
  );

  if (NativeMarker) {
    return (
      <NativeMarker
        coordinate={coordinate}
        title={title}
        description={description}
        anchor={{ x: 0.5, y: 0.5 }}
        zIndex={10}
        tracksViewChanges={false}
        onPress={onPress}
      >
        {content}
      </NativeMarker>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupCircle: {
    width: ms(30),
    height: ms(30),
    borderRadius: ms(15),
    backgroundColor: '#10B981',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pickupText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  deliveryCircle: {
    width: ms(30),
    height: ms(30),
    borderRadius: ms(15),
    backgroundColor: '#DC2626',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  deliveryText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  driverMarkerContainer: {
    width: ms(40),
    height: ms(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverPulseRing: {
    position: 'absolute',
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
  },
  driverCircle: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
});

export default {
  PickupMarker,
  DeliveryMarker,
  DriverMarker,
};
