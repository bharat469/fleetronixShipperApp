import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  BackHandler,
  Dimensions,
} from 'react-native';
import { ms } from '../../helpers/dimensions';
import { useTransporterDrawer } from './TransporterDrawerContext';
import { TransporterDrawerContent } from './TransporterDrawerContent';
import { navigationRef } from '../../navigation/navigationRef';

const DRAWER_WIDTH = ms(280);

export const TransporterDrawerModal: React.FC = () => {
  const { isDrawerOpen, closeDrawer } = useTransporterDrawer();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Track current active route name safely via navigationRef
  const currentRouteName = navigationRef.isReady()
    ? navigationRef.getCurrentRoute()?.name || 'Dashboard'
    : 'Dashboard';

  useEffect(() => {
    if (isDrawerOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isDrawerOpen, slideAnim, fadeAnim]);

  useEffect(() => {
    const onBackPress = () => {
      if (isDrawerOpen) {
        closeDrawer();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) {
    return null;
  }

  // Create mock props for TransporterDrawerContent
  const drawerProps: any = {
    state: {
      routes: [{ name: currentRouteName || 'Dashboard', key: 'active-key' }],
      index: 0,
      routeNames: ['Dashboard', 'DriverRequests'],
      history: [],
      type: 'drawer',
      stale: false,
    },
    navigation: {
      closeDrawer: () => closeDrawer(),
      openDrawer: () => {},
      toggleDrawer: () => closeDrawer(),
      navigate: (screen: string, params?: any) => {
        closeDrawer();
        if (navigationRef.isReady()) {
          if (screen === 'Dashboard') {
            navigationRef.navigate('HomeTabs', { screen: 'Dashboard' });
          } else if (screen === 'Loads') {
            navigationRef.navigate('HomeTabs', { screen: 'Loads' });
          } else if (screen === 'Shipments') {
            navigationRef.navigate('HomeTabs', { screen: 'Shipments' });
          } else if (screen === 'Payments') {
            navigationRef.navigate('HomeTabs', { screen: 'Payments' });
          } else {
            navigationRef.navigate(screen, params);
          }
        }
      },
    },
    descriptors: {},
  };

  return (
    <Modal
      transparent
      visible={isDrawerOpen}
      animationType="none"
      onRequestClose={closeDrawer}
      statusBarTranslucent
    >
      <View style={styles.overlayContainer}>
        {/* Semi-transparent Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeDrawer}
            testID="drawer-backdrop"
          />
        </Animated.View>

        {/* Slide-out Drawer Panel */}
        <Animated.View
          style={[
            styles.drawerPanel,
            {
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <TransporterDrawerContent {...drawerProps} />
        </Animated.View>
      </View>
    </Modal>
  );
};

export default TransporterDrawerModal;

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  drawerPanel: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#FFF8F8',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 16,
    zIndex: 1000,
  },
});
