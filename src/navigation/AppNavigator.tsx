import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import VerificationScreen from '../screens/VerificationScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import AuthCompletionScreen from '../screens/AuthCompletionScreen';
import TabNavigator from './TabNavigator';
import SearchEmptyScreen from '../screens/SearchEmptyScreen';
import MovieDetailScreen from '../screens/MovieDetailScreen';
import SearchScreen from '../screens/SearchScreen';
import ActorProfileScreen from '../screens/ActorProfileScreen';
import GenreScreen from '../screens/GenreScreen';
import WishlistScreen from '../screens/WishlistScreen';
import NewReleasesScreen from '../screens/NewReleasesScreen';
import TrailerScreen from '../screens/TrailerScreen';
import WatchMovieScreen from '../screens/WatchMovieScreen';
import MostPopularScreen from '../screens/MostPopularScreen';
import NotificationScreen from '../screens/NotificationScreen';
import { useAuth } from '../context/AuthContext';
import { ActivityIndicator, View, Platform } from 'react-native';
import ThemeText from '../components/ThemeText';

import { RootStackParamList } from '../types/navigation';


const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const { user, loading } = useAuth();

  // Removed intermediate loading screen to allow Splash to be the first visual
  // Auth state determination happens while Splash is displayed

  return (
    <Stack.Navigator
      id="AppNavigator"
      key={user ? 'authenticated' : 'unauthenticated'}
      screenOptions={{ 
        headerShown: false, 
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#111111' }
      }}
    >
      {user ? (
        <>
          <Stack.Screen name="MainTabs" component={TabNavigator} />
          <Stack.Screen
            name="MovieDetail"
            component={MovieDetailScreen}
          />
          <Stack.Screen name="ActorProfile" component={ActorProfileScreen} />
          <Stack.Screen
            name="Trailer"
            component={TrailerScreen}
          />
          <Stack.Screen
            name="WatchMovie"
            component={WatchMovieScreen}
          />
          <Stack.Screen
            name="SearchEmpty"
            component={SearchEmptyScreen}
          />
          <Stack.Screen
            name="Genre"
            component={GenreScreen}
          />
          <Stack.Screen
            name="Wishlist"
            component={WishlistScreen}
          />
          <Stack.Screen
            name="Spotlight"
            component={NewReleasesScreen}
          />
          <Stack.Screen
            name="MostPopular"
            component={MostPopularScreen}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationScreen}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="Verification" component={VerificationScreen} />
          <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          <Stack.Screen name="AuthCompletion" component={AuthCompletionScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
