import React, { useState } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { Eye, EyeOff, ChevronLeft, AlertCircle, Check } from 'lucide-react-native';
import { Svg, Path } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { insforge } from '../services/insforge';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Animated, { FadeInDown, ZoomIn, ZoomOut } from 'react-native-reanimated';

WebBrowser.maybeCompleteAuthSession();

const GoogleIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24">
    <Path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <Path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <Path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <Path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </Svg>
);

const GithubIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF">
    <Path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57C20.565 21.795 24 17.31 24 12c0-6.63-5.37-12-12-12z" />
  </Svg>
);

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Signup'>;

const SignupScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refreshUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const isPasswordMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSignup = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (!agreeTerms) {
      Alert.alert('Error', 'You must agree to the terms and conditions');
      return;
    }

    setLoading(true);
    try {
      const { error } = await insforge.auth.signUp({
        email,
        password,
        name: fullName,
      });
      if (error) throw error;
      
      // If signup is successful, we navigate to Verification screen
      // The backend should have sent the OTP automatically
      navigation.navigate('Verification', { email, type: 'signup' });
    } catch (error: any) {
      Alert.alert('Signup Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    try {
      setLoading(true);
      const redirectUrl = Linking.createURL('/auth/callback');
      const { data, error } = await insforge.auth.signInWithOAuth({
        provider,
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      });

      if (error) throw error;
      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
        if (result.type === 'success' && result.url) {
          const { queryParams } = Linking.parse(result.url);
          const code = queryParams?.insforge_code as string;
          if (code) {
             await insforge.auth.exchangeOAuthCode(code, data.codeVerifier);
          }
          await refreshUser();
        }
      }
    } catch (e: any) {
      Alert.alert('OAuth Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#111111" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft color="#FFFFFF" size={28} />
          </TouchableOpacity>

          <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.header}>
            <ThemeText style={styles.title}>Sign up</ThemeText>
            <ThemeText style={styles.subtitle}>Just a few quick things to get started</ThemeText>
          </Animated.View>

          <View style={styles.formContainer}>
            <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.inputGroup}>
              <ThemeText style={styles.label}>Full name</ThemeText>
              <TextInput
                style={[styles.input, focusedInput === 'fullName' && styles.inputActive, { outlineStyle: 'none' } as any]}
                placeholder="Enter your name"
                placeholderTextColor="#666"
                value={fullName}
                onChangeText={setFullName}
                onFocus={() => setFocusedInput('fullName')}
                onBlur={() => setFocusedInput(null)}
              />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.inputGroup}>
              <ThemeText style={styles.label}>Email</ThemeText>
              <TextInput
                style={[styles.input, focusedInput === 'email' && styles.inputActive, { outlineStyle: 'none' } as any]}
                placeholder="Enter Email"
                placeholderTextColor="#666"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedInput('email')}
                onBlur={() => setFocusedInput(null)}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.inputGroup}>
              <ThemeText style={styles.label}>Password</ThemeText>
              <View style={[styles.passwordWrapper, focusedInput === 'password' && styles.inputActive]}>
                <TextInput
                  style={[styles.passwordInput, { outlineStyle: 'none' } as any]}
                  placeholder="Enter password"
                  placeholderTextColor="#666"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedInput('password')}
                  onBlur={() => setFocusedInput(null)}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity 
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                  style={{ paddingLeft: 10 }}
                >
                  {showPassword ? <Eye color="#828282" size={22} /> : <EyeOff color="#828282" size={22} />}
                </TouchableOpacity>
              </View>
              <ThemeText style={styles.inputHint}>must contain 8 char.</ThemeText>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(500).duration(400)} style={styles.inputGroup}>
              <ThemeText style={styles.label}>Confirm password</ThemeText>
              <View style={[styles.passwordWrapper, isPasswordMismatch ? styles.inputError : focusedInput === 'confirmPassword' && styles.inputActive]}>
                <TextInput
                  style={[styles.passwordInput, { outlineStyle: 'none' } as any]}
                  placeholder="Confirm password"
                  placeholderTextColor="#666"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setFocusedInput('confirmPassword')}
                  onBlur={() => setFocusedInput(null)}
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity 
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                  style={{ paddingLeft: 10 }}
                >
                  {showConfirmPassword ? <Eye color="#828282" size={22} /> : <EyeOff color="#828282" size={22} />}
                </TouchableOpacity>
              </View>
              {isPasswordMismatch && (
                <View style={styles.errorTextContainer}>
                  <AlertCircle color="#FF4B4B" size={14} />
                  <ThemeText style={styles.errorText}>The passwords you entered do not match.</ThemeText>
                </View>
              )}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(600).duration(400)}>
              <TouchableOpacity 
                style={styles.checkboxContainer}
                onPress={() => setAgreeTerms(!agreeTerms)}
              >
                <View style={[styles.checkbox, agreeTerms && styles.checkboxActive]}>
                  {agreeTerms && (
                    <Animated.View entering={ZoomIn.duration(200)} exiting={ZoomOut.duration(200)}>
                      <Check color="#000000" size={14} strokeWidth={3.5} />
                    </Animated.View>
                  )}
                </View>
                <ThemeText style={styles.checkboxLabel}>I Agree With The Terms And Conditions</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.signupButton}
                onPress={handleSignup}
                disabled={loading}
              >
                <ThemeText style={styles.signupButtonText}>{loading ? 'SIGNING UP...' : 'Sign up'}</ThemeText>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.line} />
                <ThemeText style={styles.dividerText}>Or with</ThemeText>
                <View style={styles.line} />
              </View>

              <View style={styles.socialContainer}>
                <TouchableOpacity style={styles.socialBtn} onPress={() => handleOAuth('github')} disabled={loading}>
                  <GithubIcon />
                  <ThemeText style={styles.socialBtnText}>Github</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialBtn} onPress={() => handleOAuth('google')} disabled={loading}>
                  <GoogleIcon />
                  <ThemeText style={styles.socialBtnText}>Google</ThemeText>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.delay(700).duration(400)} style={styles.footer}>
            <ThemeText style={styles.footerText}>Already have an account? </ThemeText>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <ThemeText style={styles.loginText}>Login</ThemeText>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  backButton: {
    marginBottom: 30,
    marginTop: 10,
    marginLeft: -8,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#828282',
  },
  formContainer: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#2A2D36',
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    color: '#FFF',
    fontSize: 14,
    padding: 0,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2D36',
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
  },
  passwordInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    padding: 0,
    height: '100%',
  },
  inputActive: {
    borderWidth: 1,
    borderColor: '#2496FF',
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  inputError: {
    borderWidth: 1,
    borderColor: '#FF4B4B',
    backgroundColor: 'rgba(255, 75, 75, 0.05)',
  },
  inputHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    marginLeft: 10,
  },
  errorTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginLeft: 10,
  },
  errorText: {
    color: '#FF4B4B',
    fontSize: 12,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 30,
    marginTop: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: '#2A2D36',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#3A3D46',
  },
  checkboxActive: {
    backgroundColor: '#2496FF',
    borderColor: '#2496FF',
  },
  checkboxLabel: {
    fontSize: 13,
    color: '#AAA',
  },
  signupButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  signupButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 30,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#2A2D36',
  },
  dividerText: {
    fontSize: 14,
    color: '#828282',
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 40,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#2A2D36',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  socialBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 30,
  },
  footerText: {
    fontSize: 14,
    color: '#AAA',
  },
  loginText: {
    fontSize: 14,
    color: '#2496FF',
    fontWeight: 'bold',
  },
});

export default SignupScreen;
