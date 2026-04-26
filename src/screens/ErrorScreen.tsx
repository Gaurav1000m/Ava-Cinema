import React from 'react';
import { View, StyleSheet, TouchableOpacity, StatusBar, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { AlertCircle, Home, RefreshCcw } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ErrorScreenProps {
  error?: string;
  onReset: () => void;
  onGoHome?: () => void;
}

const ErrorScreen: React.FC<ErrorScreenProps> = ({ error, onReset, onGoHome }) => {
  const [shakeAnim] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    const shake = () => {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 100, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
      ]).start();
    };
    
    const interval = setInterval(shake, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#111111', '#1a1111', '#111111']}
        style={StyleSheet.absoluteFill}
      />
      
      <View style={styles.content}>
        <Animated.View style={[styles.iconContainer, { transform: [{ translateX: shakeAnim }] }]}>
          <View style={styles.errorCircle}>
            <AlertCircle color="#FF4B4B" size={80} strokeWidth={1.5} />
          </View>
          <View style={styles.glitchBox}>
            <ThemeText style={styles.glitchText}>404</ThemeText>
          </View>
        </Animated.View>

        <ThemeText style={styles.title}>Oops! Something went wrong</ThemeText>
        <ThemeText style={styles.description}>
          {error || "We encountered an unexpected error. Don't worry, it's not your fault. Our team of space monkeys is fixing it!"}
        </ThemeText>

        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={styles.button} 
            onPress={onReset}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#333', '#222']}
              style={styles.buttonGradient}
            >
              <RefreshCcw color="#FFF" size={20} style={styles.buttonIcon} />
              <ThemeText style={styles.buttonText}>Try Again</ThemeText>
            </LinearGradient>
          </TouchableOpacity>

          {onGoHome && (
            <TouchableOpacity 
              style={[styles.button, styles.homeButton]} 
              onPress={onGoHome}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#2496FF', '#007AFF']}
                style={styles.buttonGradient}
              >
                <Home color="#000" size={20} style={styles.buttonIcon} />
                <ThemeText style={[styles.buttonText, { color: '#000' }]}>Go Home</ThemeText>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  errorCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 75, 75, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 75, 0.2)',
  },
  glitchBox: {
    position: 'absolute',
    bottom: -10,
    backgroundColor: '#FF4B4B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    transform: [{ rotate: '-5deg' }],
  },
  glitchText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#828282',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#333',
  },
  homeButton: {
    borderColor: 'transparent',
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default ErrorScreen;
