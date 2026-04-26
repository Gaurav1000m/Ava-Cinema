import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform, 
  Alert, 
  StatusBar,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';

import { ChevronLeft } from 'lucide-react-native';
import { Colors } from '../constants/theme';
import { insforge } from '../services/insforge';

type VerificationRouteProp = RouteProp<RootStackParamList, 'Verification'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Verification'>;

const VerificationScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<VerificationRouteProp>();
  const { email, type } = route.params;
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [focusedInput, setFocusedInput] = useState<number | null>(null);
  const inputs = useRef<Array<TextInput | null>>([]);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(59);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCodeChange = (text: string, index: number) => {
    const newCode = [...code];
    // Take only the last character if multiple are entered (e.g. paste or fast typing)
    const char = text.slice(-1);
    newCode[index] = char;
    setCode(newCode);

    if (char && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      Alert.alert('Error', 'Please enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      if (type === 'reset') {
        const { data, error } = await insforge.auth.exchangeResetPasswordToken({ email, code: fullCode });
        if (error) throw error;
        
        // Pass the exchanged token to ResetPassword
        navigation.navigate('ResetPassword', { email, code: data.token });
      } else {
        const { error } = await insforge.auth.verifyEmail({ email, otp: fullCode });
        if (error) throw error;
        
        // Success!
        Alert.alert('Success', 'Email verified successfully!', [
          { text: 'Continue', onPress: () => navigation.navigate('AuthCompletion', { type: 'signup' }) }
        ]);
      }
    } catch (error: any) {
      Alert.alert('Verification Failed', error.message || 'The code you entered is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    
    try {
      setLoading(true);
      if (type === 'reset') {
        const { error } = await insforge.auth.sendResetPasswordEmail({ email });
        if (error) throw error;
      } else {
        const { error } = await insforge.auth.resendVerificationEmail({ email });
        if (error) throw error;
      }
      setTimer(59);
      Alert.alert('Success', 'A new verification code has been sent to your email.');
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
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft color="#FFFFFF" size={28} />
          </TouchableOpacity>

          <View style={styles.header}>
            <ThemeText style={styles.title}>Verify Account</ThemeText>
            <ThemeText style={styles.subtitle}>
              We have sent a 6-digit verification code to {'\n'}
              <ThemeText style={{ color: '#FFF', fontWeight: 'bold' }}>{email}</ThemeText>
            </ThemeText>
          </View>

          <View style={styles.content}>
            <View style={styles.codeContainer}>
              {code.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => { inputs.current[index] = ref; }}
                  style={[
                    styles.codeInput, 
                    digit.length > 0 && styles.codeInputActive,
                    focusedInput === index && styles.codeInputFocused
                  ]}
                  value={digit}
                  onChangeText={(text) => handleCodeChange(text, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  onFocus={() => setFocusedInput(index)}
                  onBlur={() => setFocusedInput(null)}
                  keyboardType="number-pad"
                  maxLength={1}
                  placeholderTextColor="#666"
                  selectTextOnFocus
                />
              ))}
            </View>

            <View style={styles.resendContainer}>
              <ThemeText style={styles.resendText}>Didn't Receive Code? </ThemeText>
              <TouchableOpacity onPress={handleResend} disabled={timer > 0 || loading}>
                <ThemeText style={[styles.resendLink, (timer > 0 || loading) && styles.resendLinkDisabled]}>
                  Resend Code
                </ThemeText>
              </TouchableOpacity>
            </View>
            
            {timer > 0 && (
              <ThemeText style={styles.timerText}>
                Resend code in 00:{timer.toString().padStart(2, '0')}
              </ThemeText>
            )}

            <TouchableOpacity
              style={[styles.verifyButton, (code.join('').length < 6 || loading) && styles.verifyButtonDisabled]}
              onPress={handleVerify}
              disabled={loading || code.join('').length < 6}
            >
              <ThemeText style={styles.verifyButtonText}>
                {loading ? 'VERIFYING...' : 'Verify Account'}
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
    fontSize: 15,
    color: '#828282',
    lineHeight: 24,
  },
  content: {
    flex: 1,
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  codeInput: {
    width: (Dimensions.get('window').width - 48 - 50) / 6,
    height: 60,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#2A2D36',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    backgroundColor: '#2A2D36',
  },
  codeInputActive: {
    borderColor: '#2496FF',
    backgroundColor: 'rgba(36, 150, 255, 0.05)',
  },
  codeInputFocused: {
    borderColor: '#2496FF',
    backgroundColor: 'rgba(36, 150, 255, 0.1)',
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  resendText: {
    fontSize: 14,
    color: '#828282',
  },
  resendLink: {
    fontSize: 14,
    color: '#2496FF',
    fontWeight: '700',
  },
  resendLinkDisabled: {
    color: '#444',
  },
  timerText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  verifyButton: {
    backgroundColor: '#2496FF',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginBottom: 30,
    shadowColor: '#2496FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  verifyButtonDisabled: {
    backgroundColor: '#1E2B3C',
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});

export default VerificationScreen;
