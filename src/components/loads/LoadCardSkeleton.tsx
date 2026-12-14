import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { ms, mvs } from '../../helpers';

export const LoadCardSkeleton: React.FC = () => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Animated.View style={[styles.avatar, { opacity: pulseAnim }]} />
        <View style={styles.metaCol}>
          <Animated.View style={[styles.lineLong, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.lineShort, { opacity: pulseAnim }]} />
        </View>
        <Animated.View style={[styles.badge, { opacity: pulseAnim }]} />
      </View>

      {/* Route */}
      <View style={styles.routeSection}>
        <Animated.View style={[styles.lineMedium, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.lineTiny, { opacity: pulseAnim }]} />

        <View style={styles.distanceRow}>
          <Animated.View style={[styles.distancePill, { opacity: pulseAnim }]} />
        </View>

        <Animated.View style={[styles.lineMedium, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.lineTiny, { opacity: pulseAnim }]} />
      </View>

      {/* Tags */}
      <View style={styles.tagsRow}>
        <Animated.View style={[styles.tag, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.tag, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.tag, { opacity: pulseAnim }]} />
      </View>
    </View>
  );
};

export default LoadCardSkeleton;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(6),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: mvs(12),
  },
  avatar: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: '#E2E8F0',
    marginRight: ms(12),
  },
  metaCol: {
    flex: 1,
    gap: mvs(6),
  },
  lineLong: {
    width: '60%',
    height: mvs(14),
    borderRadius: ms(4),
    backgroundColor: '#E2E8F0',
  },
  lineShort: {
    width: '40%',
    height: mvs(10),
    borderRadius: ms(4),
    backgroundColor: '#E2E8F0',
  },
  badge: {
    width: ms(70),
    height: mvs(22),
    borderRadius: ms(11),
    backgroundColor: '#E2E8F0',
  },
  routeSection: {
    gap: mvs(4),
    marginVertical: mvs(8),
  },
  lineMedium: {
    width: '75%',
    height: mvs(13),
    borderRadius: ms(4),
    backgroundColor: '#E2E8F0',
  },
  lineTiny: {
    width: '35%',
    height: mvs(9),
    borderRadius: ms(3),
    backgroundColor: '#E2E8F0',
    marginBottom: mvs(4),
  },
  distanceRow: {
    paddingVertical: mvs(4),
    paddingLeft: ms(10),
  },
  distancePill: {
    width: ms(80),
    height: mvs(20),
    borderRadius: ms(10),
    backgroundColor: '#E2E8F0',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: ms(8),
    marginTop: mvs(8),
  },
  tag: {
    width: ms(85),
    height: mvs(26),
    borderRadius: ms(8),
    backgroundColor: '#E2E8F0',
  },
});
