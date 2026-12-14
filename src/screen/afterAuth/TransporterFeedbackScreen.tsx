import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Svg, { Path, Rect } from 'react-native-svg';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  BackArrowIcon,
  formatErrorMessage,
} from '../../helpers';
import {
  AfterAuthParamList,
  AfterAuthNavigationProp,
} from '../../navigation/types';
import {
  useSubmitTransporterFeedbackMutation,
} from '../../hooks/ratings/useTransporterFeedback';
import useUserProfileQuery from '../../hooks/user/useUserProfileQuery';
import { DriverRatingItem } from '../../api/types/feedback';

const BuildingIcon: React.FC<{ size?: number; color?: string }> = ({
  size = ms(16),
  color = '#94A3B8',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="2" width="16" height="20" rx="2" stroke={color} strokeWidth="1.8" />
    <Path d="M9 6H11M13 6H15M9 10H11M13 10H15M9 14H11M13 14H15" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <Path d="M9 22V18H15V22" stroke={color} strokeWidth="1.8" />
  </Svg>
);

const MailIcon: React.FC<{ size?: number; color?: string }> = ({
  size = ms(16),
  color = '#94A3B8',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="5" width="18" height="14" rx="2" stroke={color} strokeWidth="1.8" />
    <Path d="M3 7L12 13L21 7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const StarIconItem: React.FC<{
  filled: boolean;
  size?: number;
  color?: string;
}> = ({ filled, size = ms(22), color = '#F59E0B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <Path
      d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      stroke={filled ? color : '#CBD5E1'}
      strokeWidth={filled ? '0' : '1.8'}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

interface StarRatingProps {
  rating: number;
  onRatingChange: (newRating: number) => void;
  starSize?: number;
  gap?: number;
  disabled?: boolean;
}

const StarRatingGroup: React.FC<StarRatingProps> = ({
  rating,
  onRatingChange,
  starSize = ms(26),
  gap = ms(8),
  disabled = false,
}) => {
  return (
    <View style={[styles.starsRow, { gap }]}>
      {[1, 2, 3, 4, 5].map((starValue) => {
        const isFilled = starValue <= rating;
        return (
          <TouchableOpacity
            key={`star-${starValue}`}
            activeOpacity={disabled ? 1 : 0.7}
            disabled={disabled}
            onPress={() => onRatingChange(starValue)}
            style={styles.starTouchArea}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          >
            <StarIconItem filled={isFilled} size={starSize} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const isMongoId = (val?: any): boolean =>
  typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

export const TransporterFeedbackScreen: React.FC = () => {
  const navigation = useNavigation<AfterAuthNavigationProp>();
  const route = useRoute<RouteProp<AfterAuthParamList, 'Feedback'>>();

  const {
    loadId,
    shipmentId,
    lrNumber,
    shipperName: passedShipperName,
    companyName: passedCompanyName,
    email: passedEmail,
    drivers: passedDrivers,
    initialRating,
  } = route.params || {};

  // Fetch logged in user profile for fallback personal info
  const { data: userProfile } = useUserProfileQuery();

  // Mutation for submitting feedback (POST only triggered on submit button click)
  const submitFeedbackMutation = useSubmitTransporterFeedbackMutation(loadId);

  // Form State
  const [shipperRating, setShipperRating] = useState<number>(initialRating || 5);
  const [comment, setComment] = useState<string>('');

  // Driver Ratings State
  const [driverRatings, setDriverRatings] = useState<DriverRatingItem[]>(() => {
    if (Array.isArray(passedDrivers) && passedDrivers.length > 0) {
      return passedDrivers.map((d) => ({
        driver_id: d.driver_id,
        rating: 5,
        trip_id: d.trip_id,
        driver_name: d.driver_name || 'Driver',
        vehicle_number: d.vehicle_number || 'Vehicle',
      }));
    }
    return [
      {
        driver_id: '6a5dc8a5569c4b6fa1fcc9fc',
        rating: 5,
        trip_id: '6abca11a6a8fdd30a448ebd9',
        driver_name: 'Ajay Sharma',
        vehicle_number: 'HR05DJ1200',
      },
    ];
  });

  // Derived Company Name and Email
  const companyName =
    passedCompanyName ||
    userProfile?.company_info?.brand_name ||
    userProfile?.company_info?.company_legal_name ||
    'Maersk Pvt Ltd';

  const userEmail =
    passedEmail ||
    userProfile?.email ||
    'saqib.chaudhary@transporter.com';

  const handleDriverRatingChange = useCallback((driverId: string, newRating: number) => {
    setDriverRatings((prev) =>
      prev.map((d) => (d.driver_id === driverId ? { ...d, rating: newRating } : d))
    );
  }, []);

  const handleSubmit = async () => {
    if (shipperRating <= 0) {
      Alert.alert('Rating Required', 'Please provide a rating for the shipper.');
      return;
    }

    try {
      await submitFeedbackMutation.mutateAsync({
        shipper_rating: shipperRating,
        shipper_comment: comment.trim(),
        drivers: driverRatings.map((d) => ({
          driver_id: d.driver_id ,
          rating: d.rating,
          trip_id: d.trip_id ,
        })),
      });

      Alert.alert(
        'Feedback Submitted',
        'Thank you for your feedback! Your review helps us continuously improve our logistics services.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Submission Failed',
        formatErrorMessage(
          err,
          'Unable to submit feedback. Please check your internet connection and try again.'
        )
      );
    }
  };

  const isSubmitting = submitFeedbackMutation.isPending;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        {/* Top Header Navigation */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
          >
            <BackArrowIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Survey Header Info */}
          <View style={styles.surveyHeader}>
            <View style={styles.rateServiceLabelRow}>
              <View style={styles.redAccentBar} />
              <Text style={styles.rateServiceLabel}>Rate our services</Text>
            </View>

            <Text style={styles.mainHeading}>Transporter Feedback Survey</Text>
            <Text style={styles.subHeading}>
              We value your opinion! Please take a moment to share your thoughts.
            </Text>
          </View>

          {/* 1. Personal Information Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Personal information</Text>
            <View style={styles.sectionDivider} />

            {/* Company Name Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Company Name</Text>
              <View style={styles.readOnlyInput}>
                <Text style={styles.readOnlyText} numberOfLines={1}>
                  {companyName}
                </Text>
                <BuildingIcon size={ms(18)} color="#64748B" />
              </View>
            </View>

            {/* Email Address Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Email address<Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.readOnlyInput}>
                <Text style={styles.readOnlyText} numberOfLines={1}>
                  {userEmail}
                </Text>
                <MailIcon size={ms(18)} color="#64748B" />
              </View>
            </View>
          </View>

          {/* 2. Your Experience Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Your experience</Text>

            {/* Shipper Rating */}
            <View style={styles.ratingSubSection}>
              <Text style={styles.ratingSubHeading}>
                Rate your experience with respect to Shipper
              </Text>
              <Text style={styles.ratingSubDescription}>
                How was your overall experience with the services of Shipper
              </Text>

              <View style={styles.shipperStarsWrapper}>
                <StarRatingGroup
                  rating={shipperRating}
                  onRatingChange={setShipperRating}
                  starSize={ms(30)}
                  gap={ms(10)}
                  disabled={isSubmitting}
                />
              </View>
            </View>

            {/* Driver Rating */}
            <View style={styles.ratingSubSection}>
              <Text style={styles.ratingSubHeading}>
                Rate your experience with respect to Driver
              </Text>
              <Text style={styles.ratingSubDescription}>
                How was your experience with the services of Driver
              </Text>

              {/* Driver Rating Rows */}
              <View style={styles.driverListContainer}>
                {driverRatings.map((driver) => (
                  <View key={driver.driver_id} style={styles.driverCard}>
                    <View style={styles.driverInfoLeft}>
                      <Text style={styles.driverNameText} numberOfLines={1}>
                        {driver.driver_name || 'Driver'}
                      </Text>
                      <Text style={styles.driverVehicleText} numberOfLines={1}>
                        {driver.vehicle_number || 'Vehicle'}
                      </Text>
                    </View>

                    <StarRatingGroup
                      rating={driver.rating}
                      onRatingChange={(r) =>
                        handleDriverRatingChange(driver.driver_id, r)
                      }
                      starSize={ms(20)}
                      gap={ms(4)}
                      disabled={isSubmitting}
                    />
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* 3. Written Feedback Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.feedbackSectionHeading}>
              We urge to share your feedback
            </Text>
            <TextInput
              style={styles.commentInput}
              placeholder="Please share any additional feedback or suggestions..."
              placeholderTextColor="#94A3B8"
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={4}
              editable={!isSubmitting}
            />
          </View>

          {/* 4. Submit Feedback Button */}
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            activeOpacity={0.85}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Submit feedback</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default TransporterFeedbackScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardContainer: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
  },
  backBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: ms(20),
    paddingBottom: mvs(40),
  },
  surveyHeader: {
    marginTop: mvs(4),
    marginBottom: mvs(20),
  },
  rateServiceLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    marginBottom: mvs(6),
  },
  redAccentBar: {
    width: ms(18),
    height: mvs(3),
    backgroundColor: '#CA1C24',
    borderRadius: ms(2),
  },
  rateServiceLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#CA1C24',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mainHeading: {
    fontFamily: FontFamily.bold,
    fontSize: rf(21),
    color: '#0F172A',
    marginBottom: mvs(6),
  },
  subHeading: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    lineHeight: mvs(19),
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    backgroundColor: '#FEF2F2',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
    marginBottom: mvs(16),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#CA1C24',
  },
  sectionContainer: {
    marginBottom: mvs(24),
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    marginBottom: mvs(8),
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginBottom: mvs(16),
  },
  fieldGroup: {
    marginBottom: mvs(14),
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#334155',
    marginBottom: mvs(6),
  },
  requiredStar: {
    color: '#DC2626',
  },
  readOnlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9', // Subtle soft grey as in reference screenshot
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(14),
    height: mvs(44),
  },
  readOnlyText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#1E293B',
    marginRight: ms(8),
  },
  ratingSubSection: {
    marginTop: mvs(14),
  },
  ratingSubHeading: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#1E293B',
    marginBottom: mvs(3),
  },
  ratingSubDescription: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginBottom: mvs(12),
  },
  shipperStarsWrapper: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    paddingVertical: mvs(12),
    paddingHorizontal: ms(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignSelf: 'flex-start',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starTouchArea: {
    padding: ms(2),
  },
  driverListContainer: {
    marginTop: mvs(8),
    gap: mvs(10),
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(12),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  driverInfoLeft: {
    flex: 1,
    marginRight: ms(12),
  },
  driverNameText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  driverVehicleText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },
  feedbackSectionHeading: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginBottom: mvs(10),
  },
  commentInput: {
    minHeight: mvs(96),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(12),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#CA1C24', // Brand red
    borderRadius: ms(8),
    height: mvs(48),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(10),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
});
