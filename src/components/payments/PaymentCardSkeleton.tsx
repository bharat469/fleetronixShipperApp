import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { ms, mvs } from '../../helpers';

export const PaymentCardSkeleton: React.FC = () => {
  const animatedValue = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [animatedValue]);

  return (
    <View style={styles.card}>
      {/* Top Row Skeleton */}
      <View style={styles.topRow}>
        <Animated.View style={[styles.badgeSkeleton, { opacity: animatedValue }]} />
        <Animated.View style={[styles.statusSkeleton, { opacity: animatedValue }]} />
      </View>

      {/* Middle Row Skeleton */}
      <View style={styles.middleRow}>
        <View style={styles.col}>
          <Animated.View style={[styles.labelSkeleton, { opacity: animatedValue }]} />
          <Animated.View style={[styles.valueSkeleton, { opacity: animatedValue }]} />
        </View>
        <View style={[styles.col, styles.alignRight]}>
          <Animated.View style={[styles.labelSkeleton, { opacity: animatedValue }]} />
          <Animated.View style={[styles.modeSkeleton, { opacity: animatedValue }]} />
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Bottom Row Skeleton */}
      <View style={styles.bottomRow}>
        <Animated.View style={[styles.bottomSkeleton, { opacity: animatedValue }]} />
        <Animated.View style={[styles.bottomSkeleton, { opacity: animatedValue }]} />
      </View>
    </View>
  );
};

export default PaymentCardSkeleton;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(14),
    marginBottom: mvs(12),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  badgeSkeleton: {
    width: ms(100),
    height: mvs(22),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(6),
  },
  statusSkeleton: {
    width: ms(85),
    height: mvs(22),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(11),
  },
  middleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: mvs(14),
  },
  col: {
    flex: 1,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  labelSkeleton: {
    width: ms(70),
    height: mvs(12),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
    marginBottom: mvs(6),
  },
  valueSkeleton: {
    width: ms(90),
    height: mvs(20),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
  },
  modeSkeleton: {
    width: ms(50),
    height: mvs(16),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: mvs(10),
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomSkeleton: {
    width: '45%',
    height: mvs(14),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
  },
});
