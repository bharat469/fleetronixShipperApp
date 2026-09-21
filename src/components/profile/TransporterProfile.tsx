import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { FontFamily, TruckIcon, RightArrowIcon, ms, mvs, rf, Radius } from '../../helpers';
import ProfileBreadcrumb from './ProfileBreadcrumb';
import CompanyFleetStepper from './CompanyFleetStepper';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';

export const TransporterProfile: React.FC = () => {
  const { data: profile, isLoading, isFetching, refetch } = useUserProfileQuery();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#CA1C24" />
        <Text style={styles.loadingText}>Loading Transporter Fleet...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={() => {
              refetch();
            }}
            colors={['#CA1C24']}
            tintColor="#CA1C24"
          />
        }
      >
        {/* Breadcrumb Bar */}
        <ProfileBreadcrumb
          currentPath="Profile / Fleet Details"
          kycStatus={profile?.kyc_status || 'Approved'}
        />

        {/* Stepper */}
        <CompanyFleetStepper activeStep="fleet" />

        {/* Info Note Banner */}
        <View style={styles.noteBanner}>
          <Text style={styles.noteTitle}>Note: </Text>
          <Text style={styles.noteText}>
            This page is to just add only numbers of fleets as per fleet type, just to make search
            engine work and you can get matches. To add each vehicle please visit Fleet master {'>'} Add
            Vehicle.
          </Text>
        </View>

        {/* Fleet Item 1: Open Truck */}
        <View style={styles.fleetCard}>
          <View style={styles.fleetCardHeader}>
            <Text style={styles.fleetTitle}>Open Truck</Text>
            <View style={styles.gpsActiveBadge}>
              <Text style={styles.gpsActiveText}>● GPS Active</Text>
            </View>
          </View>
          <View style={styles.truckCountRow}>
            <TruckIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
            <Text style={styles.truckCountText}>10 trucks</Text>
          </View>
          <View style={styles.fleetDivider} />
          <View style={styles.specRow}>
            <View style={styles.specCol}>
              <Text style={styles.specLabel}>DIMENSIONS</Text>
              <Text style={styles.specValue}>20 × 8 × 9 ft</Text>
            </View>
            <View style={styles.specCol}>
              <Text style={styles.specLabel}>RADIUS</Text>
              <Text style={styles.specValue}>100 kms</Text>
            </View>
          </View>
        </View>

        {/* Fleet Item 2: Oil Tanker */}
        <View style={styles.fleetCard}>
          <View style={styles.fleetCardHeader}>
            <Text style={styles.fleetTitle}>Oil Tanker</Text>
            <View style={styles.noGpsBadge}>
              <Text style={styles.noGpsText}>● No GPS</Text>
            </View>
          </View>
          <View style={styles.truckCountRow}>
            <TruckIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
            <Text style={styles.truckCountText}>10 trucks</Text>
          </View>
          <View style={styles.fleetDivider} />
          <View style={styles.specRow}>
            <View style={styles.specCol}>
              <Text style={styles.specLabel}>DIMENSIONS</Text>
              <Text style={styles.specValue}>20 × 8 × 9 ft</Text>
            </View>
            <View style={styles.specCol}>
              <Text style={styles.specLabel}>RADIUS</Text>
              <Text style={styles.specValue}>100 kms</Text>
            </View>
          </View>
        </View>

        {/* Add New Vehicle Card */}
        <TouchableOpacity
          style={styles.addVehicleCard}
          onPress={() => Alert.alert('Add Vehicle', 'Opening Add Vehicle form.')}
          activeOpacity={0.8}
        >
          <View style={styles.plusCircle}>
            <Text style={styles.plusIcon}>+</Text>
          </View>
          <Text style={styles.addVehicleTitle}>Add New Vehicle</Text>
          <Text style={styles.addVehicleSubtitle}>Expand your fleet</Text>
        </TouchableOpacity>

        {/* Bottom Finish Button */}
        <View style={styles.finishBtnWrapper}>
          <TouchableOpacity
            style={styles.finishBtn}
            onPress={() => Alert.alert('Fleet Saved', 'Transporter fleet details completed.')}
            activeOpacity={0.85}
          >
            <Text style={styles.finishBtnText}>Finish</Text>
            <View style={styles.arrowCircle}>
              <RightArrowIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default TransporterProfile;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#697386',
  },
  scrollContent: {
    paddingBottom: mvs(30),
  },
  noteBanner: {
    backgroundColor: '#FDF4EB',
    borderWidth: 1,
    borderColor: '#F9D2D2',
    borderRadius: Radius.md,
    padding: ms(12),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  noteTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#CA1C24',
  },
  noteText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    lineHeight: mvs(15),
    color: '#5F6365',
    flex: 1,
  },
  fleetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    gap: mvs(8),
  },
  fleetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fleetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
  },
  gpsActiveBadge: {
    backgroundColor: '#E9FFF1',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  gpsActiveText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#16A34A',
  },
  noGpsBadge: {
    backgroundColor: '#FFF2F3',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  noGpsText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#CA1C24',
  },
  truckCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  truckCountText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#CA1C24',
  },
  fleetDivider: {
    height: 1,
    backgroundColor: '#F0F1F4',
    marginVertical: mvs(4),
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  specCol: {
    gap: mvs(2),
  },
  specLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#888999',
    letterSpacing: 0.5,
  },
  specValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#151B2B',
  },
  addVehicleCard: {
    backgroundColor: '#FFF8F8',
    borderWidth: 1.2,
    borderColor: '#CA1C24',
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
    padding: ms(20),
    marginHorizontal: ms(16),
    marginVertical: mvs(10),
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(4),
  },
  plusCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(4),
  },
  plusIcon: {
    fontFamily: FontFamily.bold,
    fontSize: rf(20),
    color: '#CA1C24',
    marginTop: -mvs(2),
  },
  addVehicleTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#151B2B',
  },
  addVehicleSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#697386',
  },
  finishBtnWrapper: {
    alignItems: 'flex-end',
    paddingHorizontal: ms(16),
    marginTop: mvs(12),
  },
  finishBtn: {
    height: mvs(38),
    backgroundColor: '#CA1C24',
    borderRadius: ms(20),
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: ms(18),
    paddingRight: ms(4),
    gap: ms(8),
  },
  finishBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#FFFFFF',
  },
  arrowCircle: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
