import React, { useState } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { Eye, EyeOff, ChevronLeft } from 'lucide-react-native';
import { insforge } from '../services/insforge';

type ResetPasswordRouteProp = RouteProp<RootStackParamList, 'ResetPassword'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ResetPassword'>;

const ResetPasswordScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ResetPasswordRouteProp>();
  const { email, code } = route.params;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Error', 'Password must contain at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { error } = await insforge.auth.resetPassword({ newPassword: password, otp: code });
      if (error) throw error;
      navigation.navigate('AuthCompletion', { type: 'reset' });
    } catch (error: any) {
      Alert.alert('Error', error.message);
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

          <View style={styles.header}>
            <ThemeText style={styles.title}>Create New Password</ThemeText>
            <ThemeText style={styles.subtitle}>
              Please enter and confirm your new password{'\n'}
              You will need to login after you reset.
            </ThemeText>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <ThemeText style={styles.label}>Password</ThemeText>
              <View style={[styles.inputWrapper, password.length > 0 && styles.inputActive]}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor="#666"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  {showPassword ? (
                    <Eye color="#666" size={20} />
                  ) : (
                    <EyeOff color="#666" size={20} />
                  )}
                </TouchableOpacity>
              </View>
              <ThemeText style={styles.hint}>must contain 8 char.</ThemeText>
            </View>

            <View style={styles.inputGroup}>
              <ThemeText style={styles.label}>Confirm password</ThemeText>
              <View style={[styles.inputWrapper, confirmPassword.length > 0 && styles.inputActive, (confirmPassword.length > 0 && password !== confirmPassword) && styles.inputError]}>
                <TextInput
                  style={styles.input}
                  placeholder="Confirm password"
                  placeholderTextColor="#666"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                  {showConfirmPassword ? (
                    <Eye color="#666" size={20} />
                  ) : (
                    <EyeOff color="#666" size={20} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.resetButton}
              onPress={handleReset}
              disabled={loading}
            >
              <ThemeText style={styles.resetButtonText}>
                {loading ? 'RESETTING...' : 'Reset Password'}
              </ThemeText>
            </TouchableOpacity>
          </View>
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
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#828282',
    lineHeight: 22,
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
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2D36',
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
  },
  inputActive: {
    borderWidth: 1,
    borderColor: '#2496FF',
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  inputError: {
    borderColor: '#FF4B4B',
    backgroundColor: 'rgba(255, 75, 75, 0.05)',
  },
  input: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
  },
  eyeIcon: {
    padding: 10,
  },
  hint: {
    color: '#666',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  resetButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  resetButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default ResetPasswordScreen;
