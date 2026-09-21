import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AfterAuthParamList, HomeTabParamList } from './types';
import { HomeScreen } from '../screen/afterAuth/HomeScreen';
import { ShipperDashboardScreen } from '../screen/afterAuth/ShipperDashboardScreen';
import { ShipmentsScreen } from '../screen/afterAuth/ShipmentsScreen';
import { ProfileScreen } from '../screen/afterAuth/ProfileScreen';
import { Colors, FontFamily, ms, mvs, rf } from '../helpers';
import useUserProfileQuery from '../hooks/user/useUserProfileQuery';
import useUserRole from '../hooks/user/useUserRole';

const Tab = createBottomTabNavigator<HomeTabParamList>();
const Stack = createNativeStackNavigator<AfterAuthParamList>();

import { SearchIcon, LoadsIcon, HomeIcon, TruckIcon, PaymentsIcon, ChatsIcon, UserIcon } from '../helpers';

const DummyScreen: React.FC = () => <View style={{ flex: 1, backgroundColor: '#F8F9FB' }} />;

const ShipperTabs: React.FC = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#DC2626',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          borderTopColor: '#F1F5F9',
          backgroundColor: '#FFFFFF',
          height: mvs(64),
          paddingBottom: mvs(8),
          paddingTop: mvs(6),
        },
        tabBarItemStyle: {
          paddingHorizontal: 0,
          marginHorizontal: 0,
        },
        tabBarLabelStyle: {
          fontFamily: FontFamily.medium,
          fontSize: rf(8.5),
          marginTop: mvs(2),
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={ShipperDashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <View
              style={
                focused
                  ? {
                      width: ms(28),
                      height: ms(28),
                      borderRadius: ms(14),
                      backgroundColor: '#DC2626',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }
                  : {
                      width: ms(28),
                      height: ms(28),
                      justifyContent: 'center',
                      alignItems: 'center',
                    }
              }
            >
              <HomeIcon width={ms(16)} height={mvs(16)} color={focused ? '#FFFFFF' : '#64748B'} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Loads"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Loads',
          tabBarIcon: ({ color }) => <LoadsIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Shipments',
          tabBarIcon: ({ color }) => <TruckIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Payments"
        component={DummyScreen}
        options={{
          tabBarLabel: 'Payments',
          tabBarIcon: ({ color }) => <PaymentsIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Chats"
        component={DummyScreen}
        options={{
          tabBarLabel: 'Chats',
          tabBarIcon: ({ color }) => (
            <View style={{ position: 'relative' }}>
              <ChatsIcon width={ms(18)} height={mvs(18)} color={color} />
              <View
                style={{
                  position: 'absolute',
                  top: mvs(-3),
                  right: ms(-6),
                  width: ms(14),
                  height: ms(14),
                  borderRadius: ms(7),
                  backgroundColor: '#DC2626',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontFamily: FontFamily.bold, fontSize: rf(8.5), color: '#FFFFFF' }}>2</Text>
              </View>
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => <UserIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

const TransporterTabs: React.FC = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary.main,
        tabBarInactiveTintColor: Colors.text.secondary,
        tabBarStyle: {
          borderTopColor: Colors.border.primary,
          backgroundColor: '#FFFFFF',
          height: mvs(60),
          paddingBottom: mvs(8),
          paddingTop: mvs(8),
        },
        tabBarLabelStyle: {
          fontFamily: FontFamily.bold,
          fontSize: rf(12),
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Transporter Dashboard',
          tabBarIcon: ({ color }) => <HomeIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarLabel: 'Fleet Loads',
          tabBarIcon: ({ color }) => <TruckIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Fleet Profile',
          tabBarIcon: ({ color }) => <UserIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

const FallbackTabs: React.FC = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary.main,
        tabBarInactiveTintColor: Colors.text.secondary,
        tabBarStyle: {
          borderTopColor: Colors.border.primary,
          backgroundColor: '#FFFFFF',
          height: mvs(60),
          paddingBottom: mvs(8),
          paddingTop: mvs(8),
        },
        tabBarLabelStyle: {
          fontFamily: FontFamily.bold,
          fontSize: rf(12),
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => <HomeIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Shipments"
        component={ShipmentsScreen}
        options={{
          tabBarIcon: ({ color }) => <TruckIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color }) => <UserIcon width={ms(18)} height={mvs(18)} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

export const AfterAuthNavigator: React.FC = () => {
  const { isLoading } = useUserProfileQuery();
  const role = useUserRole();

  if (isLoading) {
    return (
      <View style={styles.splashContainer}>
        <ActivityIndicator size="large" color={Colors.primary.main} />
        <Text style={styles.splashText}>Loading User Profile...</Text>
      </View>
    );
  }

  const Component = role === 'shipper' ? ShipperTabs : role === 'transporter' ? TransporterTabs : FallbackTabs;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeTabs" component={Component} />
    </Stack.Navigator>
  );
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

