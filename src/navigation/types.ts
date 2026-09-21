import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

export type BeforeAuthParamList = {
  Onboarding: undefined;
  Login: undefined;
  SignUp: undefined;
  ChangePassword?: { name?: string; email?: string; accountType?: string };
  RegistrationSuccess?: { accountType?: string };
};

export type AfterAuthParamList = {
  HomeTabs: undefined;
  ShipmentDetails: { shipmentId: string };
};

export type HomeTabParamList = {
  Dashboard: undefined;
  Loads: undefined;
  Search: undefined;
  Shipments: undefined;
  Payments: undefined;
  Chats: undefined;
  Profile: undefined;
};

export type BeforeAuthNavigationProp = NativeStackNavigationProp<BeforeAuthParamList>;
export type AfterAuthNavigationProp = NativeStackNavigationProp<AfterAuthParamList>;
export type HomeTabNavigationProp = BottomTabNavigationProp<HomeTabParamList>;
