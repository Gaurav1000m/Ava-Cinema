import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  Home, 
  Search, 
  Bookmark, 
  User, 
  Calendar,
  Zap,
} from 'lucide-react-native';
import { View, StyleSheet, TouchableOpacity, Platform, Dimensions, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, { 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  useSharedValue,
} from 'react-native-reanimated';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import NewReleasesScreen from '../screens/NewReleasesScreen';

import { Colors } from '../constants/theme';

const Tab = createBottomTabNavigator();

const { width } = Dimensions.get('window');

const TabBarItem = ({ route, isFocused, onPress }: any) => {
  const size = 26;
  const activeColor = Colors.primary; // Back to App Primary (Blue)
  const inactiveColor = '#8E8E93';

  let Icon;
  let label = route.name;

  if (route.name === 'Home') {
    Icon = Home;
    label = 'Home';
  } else if (route.name === 'Search') {
    Icon = Search;
    label = 'Explore';
  } else if (route.name === 'Spotlight') {
    Icon = Zap;
    label = 'Spotlight';
  } else if (route.name === 'Library') {
    Icon = Bookmark;
    label = 'Library';
  } else if (route.name === 'Profile') {
    Icon = User;
    label = 'Profile';
  }

  const rIconStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: withSpring(isFocused ? 1.15 : 1) },
      ],
    };
  });

  const rLabelStyle = useAnimatedStyle(() => {
    return {
      color: withTiming(isFocused ? activeColor : inactiveColor),
    };
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.tabButton}
      activeOpacity={0.7}
    >
      <Animated.View style={[styles.tabItemContent, rIconStyle]}>
        <Icon 
          color={isFocused ? activeColor : inactiveColor} 
          size={size} 
          strokeWidth={2.5}
          style={isFocused ? styles.activeGlow : {}}
        />
      </Animated.View>
      <Animated.Text style={[styles.tabLabel, rLabelStyle]}>
        {label}
      </Animated.Text>
    </TouchableOpacity>
  );
};

const CustomTabBar = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();
  
  // Dynamic bottom positioning based on device safety area
  const bottomInset = Platform.OS === 'ios' ? Math.max(insets.bottom, 20) : 25;

  return (
    <View style={[styles.tabBarWrapper, { bottom: bottomInset }]}>
      <View style={styles.tabBarContainer}>
        <BlurView intensity={25} tint="dark" style={styles.blurContainer}>
          <View style={styles.innerBar}>
            {state.routes.map((route: any, index: number) => {
              const isFocused = state.index === index;
              const onPress = () => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate(route.name);
              };

              return (
                <TabBarItem
                  key={index}
                  route={{...route, index}}
                  isFocused={isFocused}
                  onPress={onPress}
                />
              );
            })}
          </View>
        </BlurView>
      </View>
    </View>
  );
};

const TabNavigator = () => {
  return (
    <Tab.Navigator
      id="TabNavigator"
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home"      component={HomeScreen} />
      <Tab.Screen name="Search"    component={SearchScreen} />
      <Tab.Screen name="Spotlight"  component={NewReleasesScreen} />
      <Tab.Screen name="Library"   component={LibraryScreen} />
      <Tab.Screen name="Profile"   component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  tabBarContainer: {
    width: width * 0.94,
    maxWidth: 450,
    height: 70,
    borderRadius: 40,
    overflow: 'hidden',
    backgroundColor: '#111111', // Solid dark like image
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  blurContainer: {
    flex: 1,
  },
  innerBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
  },
  tabItemContent: {
    marginBottom: 4,
  },
  activeGlow: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default TabNavigator;

