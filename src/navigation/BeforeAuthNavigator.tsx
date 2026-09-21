import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BeforeAuthParamList } from './types';
import { OnboardingScreen } from '../screen/beforeAuth/OnboardingScreen';
import { LoginScreen } from '../screen/beforeAuth/LoginScreen';
import { SignUpScreen } from '../screen/beforeAuth/SignUpScreen';
import { ChangePasswordScreen } from '../screen/beforeAuth/ChangePasswordScreen';
import { RegistrationSuccessScreen } from '../screen/beforeAuth/RegistrationSuccessScreen';

const Stack = createNativeStackNavigator<BeforeAuthParamList>();

export const BeforeAuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="Onboarding"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="RegistrationSuccess" component={RegistrationSuccessScreen} />
    </Stack.Navigator>
  );
};

export default BeforeAuthNavigator;
