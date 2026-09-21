import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, TruckIcon, ms, mvs, rf } from '../../helpers';

interface RouteIndicatorProps {
  origin: string;
  originDate: string;
  destination: string;
  destinationDate: string;
  distance: string;
}

export const RouteIndicator: React.FC<RouteIndicatorProps> = ({
  origin,
  originDate,
  destination,
  destinationDate,
  distance,
}) => {
  return (
    <View style={styles.container}>
      {/* Top Row: Cities & Dates */}
      <View style={styles.cityRow}>
        {/* Origin */}
        <View style={styles.cityColLeft}>
          <Text style={styles.cityName}>{origin}</Text>
          <Text style={styles.dateText}>{originDate}</Text>
        </View>

        {/* Center Distance Pill with Dashed Line */}
        <View style={styles.distanceCenterWrapper}>
          <View style={styles.dashedLine} />
          <View style={styles.distancePill}>
            <TruckIcon width={ms(13)} height={mvs(13)} color="#CA1C24" />
            <Text style={styles.distanceText}>{distance}</Text>
          </View>
          <View style={styles.dashedLine} />
        </View>

        {/* Destination */}
        <View style={styles.cityColRight}>
          <Text style={styles.cityName}>{destination}</Text>
          <Text style={styles.dateText}>{destinationDate}</Text>
        </View>
      </View>
    </View>
  );
};

export default RouteIndicator;

const styles = StyleSheet.create({
  container: {
    marginVertical: mvs(12),
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cityColLeft: {
    alignItems: 'flex-start',
    flex: 1,
  },
  cityColRight: {
    alignItems: 'flex-end',
    flex: 1,
  },
  cityName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#151B2B',
  },
  dateText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#697386',
    marginTop: mvs(2),
  },
  distanceCenterWrapper: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(4),
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderWidth: 1,
    borderColor: '#FEDBDC',
    borderStyle: 'dashed',
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEDBDC',
    borderRadius: ms(12),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    marginHorizontal: ms(4),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  distanceText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#CA1C24',
  },
});
