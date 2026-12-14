import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FontFamily, RedCrossIcon, ms, mvs, rf } from '../../helpers';

interface LoadsErrorStateProps {
  errorMessage?: string;
  onRetry: () => void;
}

export const LoadsErrorState: React.FC<LoadsErrorStateProps> = ({
  errorMessage,
  onRetry,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <RedCrossIcon width={ms(24)} height={mvs(24)} color="#DC2626" />
      </View>
      <Text style={styles.title}>Unable to load requests</Text>
      <Text style={styles.subtitle}>
        {errorMessage || 'Something went wrong while fetching loads. Please check your connection and try again.'}
      </Text>
      <TouchableOpacity
        onPress={onRetry}
        activeOpacity={0.7}
        style={styles.retryBtn}
      >
        <Text style={styles.retryBtnText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
};

export default LoadsErrorState;

const styles = StyleSheet.create({
  container: {
    paddingVertical: mvs(48),
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    maxWidth: ms(280),
  },
  retryBtn: {
    marginTop: mvs(16),
    paddingHorizontal: ms(24),
    paddingVertical: mvs(10),
    borderRadius: ms(10),
    backgroundColor: '#DC2626',
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
