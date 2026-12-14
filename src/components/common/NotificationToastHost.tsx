import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import toastBus, { ToastPayload } from '../../services/toastBus';

const VISIBLE_MS = 4000;

/**
 * Shows incoming notifications as a toast at the top of the screen, one at a time.
 * Mount once at the app root; notificationService publishes via toastBus.
 */
export const NotificationToastHost: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<ToastPayload | null>(null);
  const queue = useRef<ToastPayload[]>([]);
  const isShowing = useRef(false);
  const translateY = useRef(new Animated.Value(-200)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  };

  // Ref so showNext and dismiss can call each other without stale closures
  const showNextRef = useRef<() => void>(() => {});

  const dismiss = useCallback(() => {
    clearTimer();
    Animated.timing(translateY, { toValue: -200, duration: 180, useNativeDriver: true }).start(() =>
      showNextRef.current()
    );
  }, [translateY]);

  showNextRef.current = () => {
    const next = queue.current.shift();
    if (!next) {
      isShowing.current = false;
      setCurrent(null);
      return;
    }
    isShowing.current = true;
    setCurrent(next);
    translateY.setValue(-200);
    Animated.timing(translateY, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    hideTimer.current = setTimeout(dismiss, VISIBLE_MS);
  };

  useEffect(() => {
    const unsubscribe = toastBus.subscribe((toast) => {
      queue.current.push(toast);
      if (!isShowing.current) {
        showNextRef.current();
      }
    });
    return () => {
      unsubscribe();
      clearTimer();
    };
  }, []);

  if (!current) return null;

  const handlePress = () => {
    const action = current.onPress;
    dismiss();
    action?.();
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + mvs(8), transform: [{ translateY }] }]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        style={styles.toast}
        testID="notification-toast"
        accessibilityRole="alert"
      >
        <View style={styles.accent} />
        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={1}>
            {current.title}
          </Text>
          {current.body ? (
            <Text style={styles.body} numberOfLines={2}>
              {current.body}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={dismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID="notification-toast-close"
          accessibilityLabel="Dismiss notification"
        >
          <Text style={styles.close}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default NotificationToastHost;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: ms(12),
    right: ms(12),
    zIndex: 1000,
    elevation: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    paddingVertical: mvs(10),
    paddingRight: ms(12),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },
  accent: {
    width: ms(4),
    alignSelf: 'stretch',
    backgroundColor: '#DC2626',
    marginRight: ms(10),
  },
  textCol: {
    flex: 1,
    marginRight: ms(8),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  body: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#475569',
    marginTop: mvs(2),
  },
  close: {
    fontSize: rf(14),
    color: '#94A3B8',
  },
});
