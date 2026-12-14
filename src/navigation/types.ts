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
  Profile: undefined;
  ShipmentDetails: { shipmentId: string };
  LoadChat: {
    loadId: string;
    load_id?: string;
    quoteId?: string;
    quote_id?: string;
    quoteRequestId?: string;
    quote_request_id?: string;
    quote_data?: any;
    quoteData?: any;
    quotedAmount?: number | string;
    quoteStatus?: string;
    companyName?: string;
    loadNumber?: string;
    origin?: string;
    destination?: string;
    distance?: string;
    originDate?: string;
    destinationDate?: string;
    vehicleType?: string;
    weight?: string;
    status?: string;
    material?: string;
    rating?: number;
    isOnline?: boolean;
    transporterName?: string;
    /** Shipper opened the chat from Loads Requested: show the chat even before any quote */
    allowChatWithoutQuotes?: boolean;
    /** Transporter view: the shipper shown at the top of the chat */
    shipperCompanyName?: string;
    shipperContactName?: string;
  };
  TripAssignment: {
    loadId: string;
    load?: any;
    /** Driver approved via a driver request; selected automatically once drivers load */
    preselectedDriverId?: string;
    preselectedDriverPhone?: string;
  };
  ShipmentTracking: {
    shipmentId?: string;
    shipment?: any;
    mode?: 'preview' | 'live';
  };
  Feedback: {
    loadId: string;
    shipmentId?: string;
    lrNumber?: string;
    shipperName?: string;
    companyName?: string;
    email?: string;
    drivers?: Array<{
      driver_id: string;
      driver_name?: string;
      vehicle_number?: string;
      trip_id?: string;
    }>;
    initialRating?: number;
  };
  Handover: {
    loadId: string;
    tripId?: string;
    shipmentId?: string;
    mode?: 'handover' | 'breakdown';
    breakdownReason?: string;
    shipment?: any;
    load?: any;
    currentLocation?: string;
    currentDriverName?: string;
    currentDriverId?: string;
    currentVehicleNumber?: string;
    currentVehicleType?: string;
    currentVehicleTypeId?: string;
    currentLoadCapacity?: string | number;
    currentActualMaterialLoaded?: string | number;
  };
  FreightAgreement: {
    loadId: string;
    load?: any;
  };
  AddPayment?: {
    loadId?: string;
    loadNumber?: string;
  };
  SearchDrivers?: undefined;
  SearchTransporters?: undefined;
  Notifications?: undefined;
  DriverRequests?: undefined;
  IndependentTrip?: undefined;
};

export type TransporterDrawerParamList = {
  MainTabs: undefined;
  DriverRequests: undefined;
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
