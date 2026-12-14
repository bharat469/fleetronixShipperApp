import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { StarIcon } from '../../helpers/svgs';
import { formatErrorMessage } from '../../helpers/errorHelper';
import { DriverSearchResultItem } from '../../types/driverSearch';
import { useCreateDirectDriverRequest } from '../../hooks/transporter/useDriverRequests';

export interface DriverResultCardProps {
  driver: DriverSearchResultItem;
  searchParams?: {
    origin_id?: string;
    destination_id?: string;
    from_date?: string;
    to_date?: string;
    vehicle_type_id?: string;
    origin_name?: string;
    destination_name?: string;
    vehicle_type_name?: string;
  } | null;
  isRequested?: boolean;
  onConnect?: (driver: DriverSearchResultItem) => Promise<void> | void;
  onCall?: (phone?: string) => void;
  onSelect?: (driver: DriverSearchResultItem) => void;
}

export const DriverResultCard: React.FC<DriverResultCardProps> = ({
  driver,
  searchParams,
  isRequested: externalIsRequested = false,
  onConnect,
}) => {
  const [internalRequested, setInternalRequested] = useState(false);
  const [isExpandingVehicles, setIsExpandingVehicles] = useState(false);
  const [isExpandingRoutes, setIsExpandingRoutes] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const isRequested = externalIsRequested || internalRequested;

  const createDirectRequestMutation = useCreateDirectDriverRequest();

  // Driver Name
  const driverName =
    driver.driver_name ||
    driver.full_name ||
    driver.name ||
    [driver.first_name, driver.last_name].filter(Boolean).join(' ') ||
    'Sahil Modi';

  // Driver Phone
  const phone =
    driver.phone ||
    driver.phone_number ||
    driver.mobile ||
    '9560763295';

  // Rating
  const rating =
    typeof driver.rating === 'number'
      ? driver.rating
      : driver.rating
      ? Number(driver.rating)
      : 4;

  // Status (e.g. On_trip, Available, Busy)
  const status =
    driver.status ||
    (driver.is_available === false ? 'On_trip' : 'On_trip');

  const isAvailable =
    status.toLowerCase() === 'available' || status.toLowerCase() === 'active';

  // Vehicle Types string
  const rawVehicles =
    driver.supported_vehicles ||
    driver.vehicle_types ||
    (driver.vehicle_type_name
      ? `${driver.vehicle_type_name}, Container Truck, Flatbed`
      : 'Closed Body Truck, Container Truck, Flatbed Truck, Open Body');

  const fullVehiclesText = Array.isArray(rawVehicles)
    ? rawVehicles.join(', ')
    : String(rawVehicles);

  const truncatedVehiclesText =
    fullVehiclesText.length > 38
      ? `${fullVehiclesText.slice(0, 38)}...`
      : fullVehiclesText;

  // Operating Route / States string
  const rawRoutes =
    driver.operates_in ||
    driver.operating_states ||
    (driver.origin_city && driver.destination_city
      ? `Operates in: ${driver.origin_city}, ${driver.destination_city}`
      : 'Operates in: Andhra Pradesh, Arunachal Pradesh, Assam, Bihar, Delhi, Gujarat');

  const fullRoutesText = Array.isArray(rawRoutes)
    ? `Operates in: ${rawRoutes.join(', ')}`
    : rawRoutes.startsWith('Operates in:')
    ? rawRoutes
    : `Operates in: ${rawRoutes}`;

  const truncatedRoutesText =
    fullRoutesText.length > 42
      ? `${fullRoutesText.slice(0, 42)}...`
      : fullRoutesText;

  // Languages string
  const languages =
    driver.languages ||
    driver.language ||
    driver.known_languages ||
    'English';

  const languagesText = Array.isArray(languages)
    ? languages.join(', ')
    : String(languages);

  const driverId = String(driver.id || driver._id || driver.driver_id || '');

  const handleConnectPress = async () => {
    if (isRequested || isConnecting) return;

    setIsConnecting(true);

    try {
      if (onConnect) {
        await onConnect(driver);
        setInternalRequested(true);
      } else {
        const payload = {
          request_type: 'direct' as const,
          driver_id: driverId,
          origin_id: searchParams?.origin_id || undefined,
          destination_id: searchParams?.destination_id || undefined,
          from_date: searchParams?.from_date || undefined,
          to_date: searchParams?.to_date || undefined,
          vehicle_type_id: searchParams?.vehicle_type_id || undefined,
          origin: searchParams?.origin_name || undefined,
          destination: searchParams?.destination_name || undefined,
          vehicle_type: searchParams?.vehicle_type_name || undefined,
        };

        await createDirectRequestMutation.mutateAsync(payload);
        setInternalRequested(true);
        Alert.alert(
          'Request Sent',
          `Direct driver request sent successfully to ${driverName}.`
        );
      }
    } catch (err: any) {
      Alert.alert(
        'Connection Failed',
        formatErrorMessage(
          err,
          'Unable to send driver request. Please try again.'
        )
      );
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* 1. Top Header Row: Name & Phone on Left, Rating & Status Pill on Right */}
      <View style={styles.topRow}>
        <View style={styles.driverInfoCol}>
          <Text style={styles.driverName} numberOfLines={1}>
            {driverName}
          </Text>
          <Text style={styles.driverPhone}>{phone}</Text>
        </View>

        <View style={styles.metaCol}>
          {/* Rating */}
          <View style={styles.ratingRow}>
            <Text style={styles.ratingNumber}>{rating}</Text>
            <StarIcon width={ms(14)} height={mvs(14)} color="#F59E0B" />
          </View>

          {/* Status Badge (e.g. On_trip) */}
          <View
            style={[
              styles.statusPill,
              isAvailable ? styles.statusPillAvailable : styles.statusPillBusy,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isAvailable
                  ? styles.statusTextAvailable
                  : styles.statusTextBusy,
              ]}
            >
              {status}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. Info Box (Light gray container with 3 bulleted rows) */}
      <View style={styles.infoBox}>
        {/* Row 1: Vehicle Types */}
        <View style={styles.infoRow}>
          <View style={styles.infoSquare} />
          <Text style={styles.infoText}>
            {isExpandingVehicles ? fullVehiclesText : truncatedVehiclesText}{' '}
            {fullVehiclesText.length > 38 ? (
              <Text
                style={styles.readMoreText}
                onPress={() => setIsExpandingVehicles((prev) => !prev)}
              >
                {isExpandingVehicles ? 'Show Less' : 'Read More'}
              </Text>
            ) : null}
          </Text>
        </View>

        {/* Row 2: Operates In Routes / States */}
        <View style={styles.infoRow}>
          <View style={styles.infoSquare} />
          <Text style={styles.infoText}>
            {isExpandingRoutes ? fullRoutesText : truncatedRoutesText}{' '}
            {fullRoutesText.length > 42 ? (
              <Text
                style={styles.readMoreText}
                onPress={() => setIsExpandingRoutes((prev) => !prev)}
              >
                {isExpandingRoutes ? 'Show Less' : 'Read More'}
              </Text>
            ) : null}
          </Text>
        </View>

        {/* Row 3: Languages */}
        <View style={styles.infoRow}>
          <View style={styles.infoSquare} />
          <Text style={styles.infoText}>{languagesText}</Text>
        </View>
      </View>

      {/* 3. Trucks Illustration Banner */}
      <View style={styles.truckImageContainer}>
        <Image
          source={require('../../assets/images/truck_fleet.jpg')}
          style={styles.truckImage}
          resizeMode="contain"
        />
      </View>

      {/* 4. Divider */}
      <View style={styles.divider} />

      {/* 5. Connect / Requested Action Button */}
      <TouchableOpacity
        style={[
          styles.connectBtn,
          isRequested && styles.requestedBtn,
          isConnecting && styles.btnConnecting,
        ]}
        activeOpacity={0.8}
        onPress={handleConnectPress}
        disabled={isRequested || isConnecting}
        accessibilityLabel={isRequested ? 'Requested' : 'Connect'}
      >
        {isConnecting ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#0F172A" />
            <Text style={styles.connectBtnText}>Connecting...</Text>
          </View>
        ) : (
          <Text
            style={[
              styles.connectBtnText,
              isRequested && styles.requestedBtnText,
            ]}
          >
            {isRequested ? 'Requested' : 'Connect'}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

export default DriverResultCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(18),
    paddingHorizontal: ms(18),
    paddingTop: mvs(18),
    paddingBottom: mvs(16),
    marginBottom: mvs(16),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  driverInfoCol: {
    flex: 1,
    paddingRight: ms(10),
  },
  driverName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  driverPhone: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    marginTop: mvs(3),
  },
  metaCol: {
    alignItems: 'flex-end',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  ratingNumber: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  statusPill: {
    borderRadius: ms(14),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
    marginTop: mvs(6),
  },
  statusPillBusy: {
    backgroundColor: '#FCE8E8',
  },
  statusPillAvailable: {
    backgroundColor: '#DCFCE7',
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
  },
  statusTextBusy: {
    color: '#991B1B',
  },
  statusTextAvailable: {
    color: '#15803D',
  },
  infoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(12),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(12),
    marginTop: mvs(14),
    gap: mvs(10),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoSquare: {
    width: ms(14),
    height: ms(14),
    backgroundColor: '#CBD5E1',
    borderRadius: ms(3),
    marginRight: ms(10),
    marginTop: mvs(2),
  },
  infoText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#1E293B',
    lineHeight: mvs(18),
  },
  readMoreText: {
    fontFamily: FontFamily.medium,
    color: '#2563EB',
  },
  truckImageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: mvs(12),
    marginBottom: mvs(4),
    height: mvs(110),
    width: '100%',
  },
  truckImage: {
    width: '100%',
    height: '100%',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: mvs(6),
    marginBottom: mvs(12),
  },
  connectBtn: {
    height: mvs(44),
    borderRadius: ms(22),
    borderWidth: 1.5,
    borderColor: '#0F172A',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestedBtn: {
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  btnConnecting: {
    opacity: 0.7,
  },
  connectBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  requestedBtnText: {
    color: '#64748B',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
});
