import React, { useState } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { Eye, EyeOff, ChevronLeft, Check } from 'lucide-react-native';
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

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

const LoginScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const { error } = await insforge.auth.signInWithPassword({ email, password });
      if (error) {
        // If the error is about email confirmation, navigate to verification
        if (error.message?.toLowerCase().includes('email not confirmed') || 
            error.message?.toLowerCase().includes('verify your email')) {
          Alert.alert(
            'Email Not Verified',
            'Please verify your email address to continue.',
            [
              { 
                text: 'Verify Now', 
                onPress: () => navigation.navigate('Verification', { email, type: 'signup' }) 
              },
              { text: 'Cancel', style: 'cancel' }
            ]
          );
          return;
        }
        throw error;
      }
      await refreshUser();
    } catch (error: any) {
      Alert.alert('Login Failed', error.message);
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
            <ThemeText style={styles.title}>Login</ThemeText>
            <ThemeText style={styles.subtitle}>Welcome back you've been missed</ThemeText>
          </Animated.View>

          <View style={styles.formContainer}>
            <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.inputGroup}>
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

            <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.inputGroup}>
              <ThemeText style={styles.label}>Password</ThemeText>
              <View style={[styles.passwordWrapper, focusedInput === 'password' && styles.inputActive]}>
                <TextInput
                  style={[styles.passwordInput, { outlineStyle: 'none' } as any]}
                  placeholder="Enter Password"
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
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.row}>
              <TouchableOpacity 
                style={styles.checkboxContainer}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                  {rememberMe && (
                    <Animated.View entering={ZoomIn.duration(200)} exiting={ZoomOut.duration(200)}>
                      <Check color="#000000" size={14} strokeWidth={3.5} />
                    </Animated.View>
                  )}
                </View>
                <ThemeText style={styles.checkboxLabel}>Remember me</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                <ThemeText style={styles.forgotPassword}>Forget Password?</ThemeText>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(500).duration(400)}>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={handleLogin}
                disabled={loading}
              >
                <ThemeText style={styles.continueButtonText}>{loading ? 'LOGGING IN...' : 'Continue'}</ThemeText>
              </TouchableOpacity>

              <ThemeText style={styles.privacyText}>
                By continuing, you accept our <ThemeText style={{textDecorationLine: 'underline'}}>Privacy Policy</ThemeText>
              </ThemeText>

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

          <Animated.View entering={FadeInDown.delay(600).duration(400)} style={styles.footer}>
            <ThemeText style={styles.footerText}>Don't have an account? </ThemeText>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <ThemeText style={styles.signInText}>Sign up</ThemeText>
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
    marginBottom: 40,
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
    marginBottom: 20,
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  forgotPassword: {
    fontSize: 13,
    color: '#2496FF',
    textDecorationLine: 'underline',
  },
  continueButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  continueButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
  privacyText: {
    textAlign: 'center',
    color: '#828282',
    fontSize: 12,
    marginBottom: 40,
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
  signInText: {
    fontSize: 14,
    color: '#2496FF',
    fontWeight: 'bold',
  },
});

export default LoginScreen;
