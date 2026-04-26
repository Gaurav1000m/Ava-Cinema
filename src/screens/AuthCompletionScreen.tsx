import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Dimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';

const { width } = Dimensions.get('window');

type CompletionRouteProp = RouteProp<RootStackParamList, 'AuthCompletion'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'AuthCompletion'>;

const AuthCompletionScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<CompletionRouteProp>();
  const { type } = route.params;

  const isSignup = type === 'signup';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#111111" />

      <View style={styles.content}>
        <View style={styles.header}>
          <ThemeText style={styles.title}>
            {isSignup ? 'Account Created!' : 'Password Changed!'}
          </ThemeText>
          <ThemeText style={styles.subtitle}>
            {isSignup 
              ? 'Your account has been created successfully'
              : 'Your password has been reset successfully'}
          </ThemeText>
        </View>
        
        <View style={styles.illustrationContainer}>
          <Image
            source={
              isSignup 
                ? require('../../assets/account-created-illustration.png')
                : require('../../assets/password-changed-illustration.png')
            }
            style={styles.illustration}
            resizeMode="contain"
          />
        </View>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => navigation.navigate('Login')}
        >
          <ThemeText style={styles.continueButtonText}>Continue</ThemeText>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#828282',
    textAlign: 'center',
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustration: {
    width: width * 0.7,
    height: width * 0.5,
  },
  continueButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  continueButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default AuthCompletionScreen;
