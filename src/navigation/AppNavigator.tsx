import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TabNavigator from './TabNavigator';
import SearchScreen from '../screens/SearchScreen';
import LiveTvPlayerScreen from '../screens/LiveTvPlayerScreen';
import SearchEmptyScreen from '../screens/SearchEmptyScreen';
import MovieDetailScreen from '../screens/MovieDetailScreen';
import ActorProfileScreen from '../screens/ActorProfileScreen';
import GenreScreen from '../screens/GenreScreen';
import WishlistScreen from '../screens/WishlistScreen';
import NewReleasesScreen from '../screens/NewReleasesScreen';
import TrailerScreen from '../screens/TrailerScreen';
import WatchMovieScreen from '../screens/WatchMovieScreen';
import MostPopularScreen from '../screens/MostPopularScreen';
import NotificationScreen from '../screens/NotificationScreen';
import DnsGuideScreen from '../screens/DnsGuideScreen';

import { RootStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <Stack.Navigator
      id="AppNavigator"
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#000000' },
      }}
    >
      <Stack.Screen name="MainTabs" component={TabNavigator} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="LiveTvPlayer" component={LiveTvPlayerScreen} />
      <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <Stack.Screen name="ActorProfile" component={ActorProfileScreen} />
      <Stack.Screen name="Trailer" component={TrailerScreen} />
      <Stack.Screen name="WatchMovie" component={WatchMovieScreen} />
      <Stack.Screen name="SearchEmpty" component={SearchEmptyScreen} />
      <Stack.Screen name="Genre" component={GenreScreen} />
      <Stack.Screen name="Wishlist" component={WishlistScreen} />
      <Stack.Screen name="Spotlight" component={NewReleasesScreen} />
      <Stack.Screen name="MostPopular" component={MostPopularScreen} />
      <Stack.Screen name="Notifications" component={NotificationScreen} />
      <Stack.Screen name="DnsGuide" component={DnsGuideScreen} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
