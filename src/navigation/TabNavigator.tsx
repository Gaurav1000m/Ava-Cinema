import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  Home, 
  Tv, 
  Bookmark, 
  User, 
  Zap,
} from 'lucide-react-native';
import { View, StyleSheet, TouchableOpacity, Platform, Dimensions, Text, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  useSharedValue,
} from 'react-native-reanimated';
import HomeScreen from '../screens/HomeScreen';
import LiveTvScreen from '../screens/LiveTvScreen';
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

  let Icon: React.ComponentType<any> = Home;
  let label = route.name;

  if (route.name === 'Home') {
    Icon = Home;
    label = 'Home';
  } else if (route.name === 'LiveTV') {
    Icon = Tv;
    label = 'Live TV';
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
      accessibilityRole="button"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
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
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 18);

  return (
    <>
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.85)', '#000000']}
        locations={[0, 0.55, 1]}
        pointerEvents="none"
        style={[styles.bottomFade, { height: bottomInset + 92 }]}
      />
      <View style={[styles.tabBarWrapper, { bottom: bottomInset }]}>
        <View style={styles.tabBarContainer}>
          <BlurView intensity={55} tint="dark" style={styles.blurContainer}>
            <View style={styles.innerBar}>
              {state.routes.map((route: any, index: number) => {
                const isFocused = state.index === index;
                const onPress = () => {
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!isFocused && !event.defaultPrevented) {
                    navigation.navigate(route.name, route.params);
                  }
                };

                return (
                  <TabBarItem
                    key={route.key}
                    route={{ ...route, index }}
                    isFocused={isFocused}
                    onPress={onPress}
                  />
                );
              })}
            </View>
          </BlurView>
        </View>
      </View>
    </>
  );
};

const TabNavigator = () => {
  return (
    <Tab.Navigator
      id="TabNavigator"
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        lazy: true,
        freezeOnBlur: true,
      }}
    >
      <Tab.Screen name="Home"      component={HomeScreen} />
      <Tab.Screen name="LiveTV"    component={LiveTvScreen} />
      <Tab.Screen name="Spotlight"  component={NewReleasesScreen} />
      <Tab.Screen name="Library"   component={LibraryScreen} />
      <Tab.Screen name="Profile"   component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
  },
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
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.65,
    shadowRadius: 20,
    elevation: 16,
  },
  blurContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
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

