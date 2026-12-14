import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FontFamily, BriefcaseIcon, TruckIcon, ms, mvs, rf } from '../../helpers';

interface CompanyFleetStepperProps {
  activeStep?: 'company' | 'fleet';
  showFleet?: boolean;
  onStepPress?: (step: 'company' | 'fleet') => void;
}

export const CompanyFleetStepper: React.FC<CompanyFleetStepperProps> = ({
  activeStep = 'company',
  showFleet = false,
  onStepPress,
}) => {
  const isCompanyActive = activeStep === 'company';

  return (
    <View style={styles.container}>
      {/* Company Details Step */}
      <View style={styles.stepWrapper}>
        <TouchableOpacity
          activeOpacity={onStepPress ? 0.7 : 1}
          disabled={!onStepPress}
          onPress={() => onStepPress?.('company')}
          style={[
            styles.stepBadge,
            isCompanyActive ? styles.activeStepBadge : styles.inactiveStepBadge,
          ]}
        >
          <BriefcaseIcon
            width={ms(14)}
            height={mvs(14)}
            color={isCompanyActive ? '#CA1C24' : '#697386'}
          />
          <Text
            style={[
              styles.stepText,
              isCompanyActive ? styles.activeStepText : styles.inactiveStepText,
            ]}
          >
            Company Details
          </Text>
        </TouchableOpacity>
      </View>

      {/* Fleet Details Step — Only rendered if showFleet is true */}
      {showFleet && (
        <>
          <View style={styles.dashedConnector} />
          <View style={styles.stepWrapper}>
            <TouchableOpacity
              activeOpacity={onStepPress ? 0.7 : 1}
              disabled={!onStepPress}
              onPress={() => onStepPress?.('fleet')}
              style={[
                styles.stepBadge,
                !isCompanyActive ? styles.activeStepBadge : styles.inactiveStepBadge,
              ]}
            >
              <TruckIcon
                width={ms(14)}
                height={mvs(14)}
                color={!isCompanyActive ? '#CA1C24' : '#888999'}
              />
              <Text
                style={[
                  styles.stepText,
                  !isCompanyActive ? styles.activeStepText : styles.inactiveStepText,
                ]}
              >
                Fleet Details
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};

export default CompanyFleetStepper;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(14),
    paddingHorizontal: ms(20),
    backgroundColor: '#FFFFFF',
  },
  stepWrapper: {
    alignItems: 'center',
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(7),
    borderRadius: ms(20),
  },
  activeStepBadge: {
    backgroundColor: '#FDE8E9',
    borderWidth: 1,
    borderColor: '#F8BCC0',
  },
  inactiveStepBadge: {
    backgroundColor: '#F5F6F8',
    borderWidth: 1,
    borderColor: '#E2E5E9',
  },
  stepText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
  },
  activeStepText: {
    color: '#CA1C24',
  },
  inactiveStepText: {
    color: '#697386',
  },
  dashedConnector: {
    flex: 0.5,
    height: 1,
    borderWidth: 1,
    borderColor: '#D2D6DC',
    borderStyle: 'dashed',
    marginHorizontal: ms(8),
  },
});

