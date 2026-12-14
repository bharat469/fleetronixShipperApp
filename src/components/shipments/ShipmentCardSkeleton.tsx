import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { ms, mvs } from '../../helpers';

export const ShipmentCardSkeleton: React.FC = () => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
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
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Animated.View style={[styles.skeletonBox, { width: ms(110), height: mvs(18), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonPill, { width: ms(70), height: mvs(16), opacity: pulseAnim }]} />
        </View>
        <Animated.View style={[styles.skeletonPill, { width: ms(75), height: mvs(22), opacity: pulseAnim }]} />
      </View>
      <Animated.View style={[styles.skeletonBox, { width: ms(130), height: mvs(12), marginTop: mvs(6), opacity: pulseAnim }]} />

      {/* Location Banner */}
      <Animated.View style={[styles.skeletonBanner, { opacity: pulseAnim }]} />

      {/* Route Row */}
      <View style={styles.routeRow}>
        <View>
          <Animated.View style={[styles.skeletonBox, { width: ms(70), height: mvs(15), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(90), height: mvs(11), marginTop: mvs(4), opacity: pulseAnim }]} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Animated.View style={[styles.skeletonBox, { width: ms(75), height: mvs(15), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(80), height: mvs(11), marginTop: mvs(4), opacity: pulseAnim }]} />
        </View>
      </View>

      {/* Timeline Bar */}
      <Animated.View style={[styles.skeletonTimeline, { opacity: pulseAnim }]} />

      {/* Details Panel */}
      <View style={styles.detailsPanel}>
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonBox, { width: ms(130), height: mvs(13), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(110), height: mvs(13), opacity: pulseAnim }]} />
        </View>
        <View style={styles.divider} />
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonBox, { width: ms(120), height: mvs(13), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(100), height: mvs(13), opacity: pulseAnim }]} />
        </View>
        <View style={styles.divider} />
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonBox, { width: ms(140), height: mvs(13), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(100), height: mvs(13), opacity: pulseAnim }]} />
        </View>
        <View style={styles.divider} />
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonBox, { width: ms(150), height: mvs(13), opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBox, { width: ms(90), height: mvs(13), opacity: pulseAnim }]} />
        </View>
      </View>

      {/* 2x2 Buttons Grid */}
      <View style={styles.actionsGrid}>
        <View style={styles.buttonRow}>
          <Animated.View style={[styles.skeletonBtn, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBtn, { opacity: pulseAnim }]} />
        </View>
        <View style={styles.buttonRow}>
          <Animated.View style={[styles.skeletonBtn, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBtn, { opacity: pulseAnim }]} />
        </View>
      </View>
    </View>
  );
};

export default ShipmentCardSkeleton;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(14),
    marginBottom: mvs(14),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  skeletonBox: {
    backgroundColor: '#E2E8F0',
    borderRadius: ms(4),
  },
  skeletonPill: {
    backgroundColor: '#E2E8F0',
    borderRadius: ms(12),
  },
  skeletonBanner: {
    height: mvs(36),
    backgroundColor: '#E0F2FE',
    borderRadius: ms(8),
    marginTop: mvs(10),
  },
  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: mvs(14),
  },
  skeletonTimeline: {
    height: mvs(24),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(6),
    marginTop: mvs(10),
  },
  detailsPanel: {
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    padding: ms(12),
    marginTop: mvs(14),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: mvs(4),
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: mvs(4),
  },
  actionsGrid: {
    marginTop: mvs(14),
    gap: mvs(8),
  },
  buttonRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  skeletonBtn: {
    flex: 1,
    height: mvs(38),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
});
