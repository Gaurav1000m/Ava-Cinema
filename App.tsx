import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { LogBox, View, StatusBar } from 'react-native';

LogBox.ignoreLogs([
  '[Reanimated] Dependencies should only be used on the web',
]);
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/context/AuthContext';
import { WatchlistProvider } from './src/context/WatchlistContext';
import { LanguageProvider } from './src/context/LanguageContext';
import AppStatusWrapper from './src/components/AppStatusWrapper';
import AnimatedSplashScreen from './src/components/AnimatedSplashScreen';
import AppUpdateModal from './src/components/AppUpdateModal';
import { checkAppUpdates, AppUpdateInfo } from './src/services/appUpdate';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [showAnimatedSplash, setShowAnimatedSplash] = useState(true);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const info = await checkAppUpdates();
      if (active && info.hasUpdate) {
        setUpdateInfo(info);
        setShowUpdateModal(true);
      }
    }, 2400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: '#000000' }}>
        <AuthProvider>
          <LanguageProvider>
            <WatchlistProvider>
              <View style={{ flex: 1, backgroundColor: '#000000' }} onLayout={onLayoutRootView}>
                <StatusBar barStyle="light-content" />
                <AppStatusWrapper>
                  <NavigationContainer
                    theme={{
                      ...DarkTheme,
                      colors: {
                        ...DarkTheme.colors,
                        background: '#000000',
                        card: '#000000',
                      },
                    }}
                  >
                    <AppNavigator />
                  </NavigationContainer>
                </AppStatusWrapper>
                {showAnimatedSplash && (
                  <AnimatedSplashScreen onFinish={() => setShowAnimatedSplash(false)} />
                )}
                <AppUpdateModal
                  visible={showUpdateModal && !showAnimatedSplash}
                  updateInfo={updateInfo}
                  onClose={() => setShowUpdateModal(false)}
                />
              </View>
            </WatchlistProvider>
          </LanguageProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
