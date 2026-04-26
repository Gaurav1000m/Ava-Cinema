import React from 'react';
import { View, StyleSheet, TouchableOpacity, StatusBar, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeText from '../components/ThemeText';
import { WifiOff, RefreshCw, Zap } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface NoInternetScreenProps {
  onRetry: () => void;
}

const NoInternetScreen: React.FC<NoInternetScreenProps> = ({ onRetry }) => {
  const [pulseAnim] = React.useState(new Animated.Value(1));

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#111111', '#1a1a1a', '#111111']}
        style={StyleSheet.absoluteFill}
      />
      
      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <Animated.View style={[styles.iconCircle, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.iconInnerCircle}>
              <WifiOff color="#2496FF" size={60} strokeWidth={1.5} />
            </View>
          </Animated.View>
          
          <View style={styles.zapContainer}>
            <Zap color="#FFD700" size={30} fill="#FFD700" />
          </View>
        </View>

        <ThemeText style={styles.title}>No Internet Connection</ThemeText>
        <ThemeText style={styles.description}>
          No Internet connection found. Please check your connection or try again.
        </ThemeText>

        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={onRetry}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#2496FF', '#007AFF']}
            style={styles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <RefreshCw color="#000" size={20} style={styles.retryIcon} />
            <ThemeText style={styles.retryText}>Retry</ThemeText>
          </LinearGradient>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  illustrationContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(36, 150, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(36, 150, 255, 0.2)',
  },
  iconInnerCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(36, 150, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zapContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#111111',
    borderRadius: 20,
    padding: 8,
    borderWidth: 1,
    borderColor: '#333',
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
  retryButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryIcon: {
    marginRight: 10,
  },
  retryText: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '700',
  },
});

export default NoInternetScreen;
