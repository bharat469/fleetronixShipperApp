import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AfterAuthParamList, HomeTabParamList } from './types';
import { DriverRequestsScreen } from '../screen/afterAuth/DriverRequestsScreen';
import { HomeScreen } from '../screen/afterAuth/HomeScreen';
import { ShipperDashboardScreen } from '../screen/afterAuth/ShipperDashboardScreen';
import { TransporterDashboardScreen } from '../screen/afterAuth/TransporterDashboardScreen';
import { ShipmentsScreen } from '../screen/afterAuth/ShipmentsScreen';
import { ProfileScreen } from '../screen/afterAuth/ProfileScreen';
import { LoadsScreen } from '../screen/afterAuth/LoadsScreen';
import { LoadChatScreen } from '../screen/afterAuth/LoadChatScreen';
import { TripAssignmentScreen } from '../screen/afterAuth/TripAssignmentScreen';
import { ChatsScreen } from '../screen/afterAuth/ChatsScreen';
import { PaymentsScreen } from '../screen/afterAuth/PaymentsScreen';
import { useChatUnreadCount } from '../hooks/chat/useLoadsOverview';
import { useNotificationSocket } from '../hooks/notifications/useNotificationSocket';
import { Colors, FontFamily, ms, mvs, rf } from '../helpers';
import useUserProfileQuery from '../hooks/user/useUserProfileQuery';
import useUserRole from '../hooks/user/useUserRole';

const Tab = createBottomTabNavigator<HomeTabParamList>();
const Stack = createNativeStackNavigator<AfterAuthParamList>();

import {
  TabHomeIcon,
  TabLoadsIcon,
  TabShipmentIcon,
  TabPaymentIcon,
  TabChatsIcon,
  SearchIcon,
} from '../helpers';
import { SearchTransportersScreen } from '../screen/afterAuth/SearchTransportersScreen';

import { UnreadMessageBadge } from '../components/common/UnreadMessageBadge';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ChatTabBadge: React.FC = () => {
  const unreadCount = useChatUnreadCount();
  return <UnreadMessageBadge count={unreadCount} variant="tab" testID="chat-tab-unread-badge" />;
};

const TabItem: React.FC<{
  focused: boolean;
  label: string;
  icon: (color: string) => React.ReactNode;
  badge?: React.ReactNode;
}> = ({ focused, label, icon, badge }) => {
  const activeColor = '#DC2626';
  const inactiveColor = '#64748B';
  const color = focused ? activeColor : inactiveColor;

  return (
    <View style={tabStyles.tabItem}>
      <View style={tabStyles.iconWrapper}>
        {icon(color)}
        {badge}
      </View>
      <Text
        numberOfLines={1}
        style={[tabStyles.tabLabel, focused ? tabStyles.tabLabelActive : tabStyles.tabLabelInactive]}
      >
        {label}
      </Text>
    </View>
  );
};

const getCommonTabScreenOptions = (insets: any) => ({
  headerShown: false,
  tabBarShowLabel: false,
  tabBarStyle: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: mvs(56) + Math.max(insets.bottom, 0),
    paddingTop: mvs(6),
    paddingBottom: Math.max(insets.bottom, mvs(6)),
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  tabBarItemStyle: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    flex: 1,
  },
});

const ShipperTabs: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={getCommonTabScreenOptions(insets)}
    >
      <Tab.Screen
        name="Dashboard"
        component={ShipperDashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Home"
              icon={(color) => <TabHomeIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Loads"
        component={LoadsScreen}
        options={{
          tabBarLabel: 'Loads',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Loads"
              icon={(color) => <TabLoadsIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchTransportersScreen}
        options={{
          tabBarLabel: 'Search',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Search"
              icon={(color) => <SearchIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Shipments',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Shipments"
              icon={(color) => <TabShipmentIcon width={ms(22)} height={mvs(18)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{
          tabBarLabel: 'Payments',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Payments"
              icon={(color) => <TabPaymentIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          tabBarLabel: 'Chats',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Chats"
              icon={(color) => <TabChatsIcon width={ms(20)} height={mvs(18)} color={color} />}
              badge={<ChatTabBadge />}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

import { TransporterLoadsScreen } from '../screen/afterAuth/TransporterLoadsScreen';

const TransporterTabs: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={getCommonTabScreenOptions(insets)}
    >
      <Tab.Screen
        name="Dashboard"
        component={TransporterDashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Home"
              icon={(color) => <TabHomeIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Loads"
        component={TransporterLoadsScreen}
        options={{
          tabBarLabel: 'Loads',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Loads"
              icon={(color) => <TabLoadsIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchDriversScreen}
        options={{
          tabBarLabel: 'Search',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Search"
              icon={(color) => <SearchIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Shipments',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Shipments"
              icon={(color) => <TabShipmentIcon width={ms(22)} height={mvs(18)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{
          tabBarLabel: 'Payments',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Payments"
              icon={(color) => <TabPaymentIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          tabBarLabel: 'Chats',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Chats"
              icon={(color) => <TabChatsIcon width={ms(20)} height={mvs(18)} color={color} />}
              badge={<ChatTabBadge />}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const tabStyles = StyleSheet.create({
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(2),
    width: '100%',
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: mvs(22),
  },
  tabLabel: {
    fontSize: rf(10.5),
    marginTop: mvs(3),
    includeFontPadding: false,
    textAlign: 'center',
  },
  tabLabelActive: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  tabLabelInactive: {
    fontFamily: FontFamily.medium,
    color: '#64748B',
  },
  chatBadge: {
    position: 'absolute',
    top: mvs(-4),
    right: ms(-9),
    minWidth: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    paddingHorizontal: ms(2),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  chatBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(8),
    color: '#FFFFFF',
    textAlign: 'center',
    includeFontPadding: false,
  },
});

const FallbackTabs: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={getCommonTabScreenOptions(insets)}
    >
      <Tab.Screen
        name="Dashboard"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Home"
              icon={(color) => <TabHomeIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchTransportersScreen}
        options={{
          tabBarLabel: 'Search',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Search"
              icon={(color) => <SearchIcon width={ms(20)} height={mvs(20)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Shipments',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Shipments"
              icon={(color) => <TabShipmentIcon width={ms(22)} height={mvs(18)} color={color} />}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          tabBarLabel: 'Chats',
          tabBarIcon: ({ focused }) => (
            <TabItem
              focused={focused}
              label="Chats"
              icon={(color) => <TabChatsIcon width={ms(20)} height={mvs(18)} color={color} />}
              badge={<ChatTabBadge />}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

import { ShipmentTrackingScreen } from '../screen/afterAuth/ShipmentTrackingScreen';
import { TransporterFeedbackScreen } from '../screen/afterAuth/TransporterFeedbackScreen';
import { HandoverScreen } from '../screen/afterAuth/HandoverScreen';
import { AddPaymentScreen } from '../screen/afterAuth/AddPaymentScreen';
import { FreightAgreementScreen } from '../screen/afterAuth/FreightAgreementScreen';
import { SearchDriversScreen } from '../screen/afterAuth/SearchDriversScreen';
import { IndependentTripScreen } from '../screen/afterAuth/IndependentTripScreen';
import { NotificationsScreen } from '../screen/afterAuth/NotificationsScreen';

import { TransporterDrawerProvider } from '../components/navigation/TransporterDrawerContext';
import { TransporterDrawerModal } from '../components/navigation/TransporterDrawerModal';

export const AfterAuthNavigator: React.FC = () => {
  const { isLoading } = useUserProfileQuery();
  const role = useUserRole();

  // Global real-time socket listener for notifications, messages, and unread counts
  useNotificationSocket();

  if (isLoading) {
    return (
      <View style={styles.splashContainer}>
        <ActivityIndicator size="large" color={Colors.primary.main} />
        <Text style={styles.splashText}>Loading User Profile...</Text>
      </View>
    );
  }

  const Component = role === 'shipper' ? ShipperTabs : role === 'transporter' ? TransporterTabs : FallbackTabs;

  const content = (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeTabs" component={Component} />
      {/* Reached via "View Profile" in the header sheet; shippers resolve to their Profile tab first */}
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="LoadChat" component={LoadChatScreen} />
      <Stack.Screen name="TripAssignment" component={TripAssignmentScreen} />
      <Stack.Screen name="ShipmentTracking" component={ShipmentTrackingScreen} />
      <Stack.Screen name="Feedback" component={TransporterFeedbackScreen} />
      <Stack.Screen name="Handover" component={HandoverScreen} />
      <Stack.Screen name="AddPayment" component={AddPaymentScreen} />
      <Stack.Screen name="FreightAgreement" component={FreightAgreementScreen} />
      <Stack.Screen name="SearchDrivers" component={SearchDriversScreen} />
      <Stack.Screen name="SearchTransporters" component={SearchTransportersScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="DriverRequests" component={DriverRequestsScreen} />
      <Stack.Screen name="IndependentTrip" component={IndependentTripScreen} />
    </Stack.Navigator>
  );

  if (role === 'transporter') {
    return (
      <TransporterDrawerProvider>
        {content}
        <TransporterDrawerModal />
      </TransporterDrawerProvider>
    );
  }

  return content;
};

export default AfterAuthNavigator;

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    gap: mvs(12),
  },
  splashText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#697386',
  },
});

