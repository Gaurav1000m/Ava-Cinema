import React, { useState } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { ChevronLeft } from 'lucide-react-native';
import { insforge } from '../services/insforge';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ForgotPassword'>;

const ForgotPasswordScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const { error } = await insforge.auth.sendResetPasswordEmail({ email });
      if (error) throw error;
      navigation.navigate('Verification', { email, type: 'reset' });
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
            <ThemeText style={styles.title}>Forgot Password</ThemeText>
            <ThemeText style={styles.subtitle}>
              Enter your email address below and we will send{'\n'}
              you a code to reset password.
            </ThemeText>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <ThemeText style={styles.label}>Email</ThemeText>
              <TextInput
                style={[styles.input, email.length > 0 && styles.inputActive]}
                placeholder="Enter Email"
                placeholderTextColor="#666"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendCode}
              disabled={loading}
            >
              <ThemeText style={styles.sendButtonText}>
                {loading ? 'SENDING...' : 'Send Reset Instruction'}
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
    marginBottom: 40,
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
  },
  inputActive: {
    borderWidth: 1,
    borderColor: '#2496FF',
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  sendButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default ForgotPasswordScreen;
