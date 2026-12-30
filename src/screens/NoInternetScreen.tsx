import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import ThemeText from '../components/ThemeText';
import { RefreshCw } from 'lucide-react-native';
import { triggerLight } from '../utils/haptics';

const { width } = Dimensions.get('window');

interface NoInternetScreenProps {
  onRetry: () => void;
}

const NoInternetScreen: React.FC<NoInternetScreenProps> = ({ onRetry }) => {
  const gapAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(gapAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(gapAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [gapAnim]);

  const plugShift = gapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  const socketShift = gapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6],
  });

  const halfW = width * 0.5;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Center-Left/Right Disconnected Plug Illustration */}
      <View style={styles.plugStage}>
        <Animated.View style={[styles.plugHalf, { transform: [{ translateX: plugShift }] }]}>
          <Svg width={halfW} height={90} viewBox={`0 0 ${halfW} 90`}>
            {/* Left cord */}
            <Rect x={0} y={40} width={Math.max(0, halfW - 68)} height={10} fill="#2A2A2A" />
            {/* Plug body */}
            <Path
              d={`M ${halfW - 70} 20 H ${halfW - 34} V 70 H ${halfW - 70} C ${halfW - 80} 70 ${halfW - 84} 62 ${halfW - 84} 52 V 38 C ${halfW - 84} 28 ${halfW - 80} 20 ${halfW - 70} 20 Z`}
              fill="#2A2A2A"
            />
            {/* Top & bottom prongs */}
            <Rect x={halfW - 34} y={29} width={18} height={8} rx={3} fill="#2A2A2A" />
            <Rect x={halfW - 34} y={53} width={18} height={8} rx={3} fill="#2A2A2A" />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.plugHalf, { transform: [{ translateX: socketShift }] }]}>
          <Svg width={halfW} height={90} viewBox={`0 0 ${halfW} 90`}>
            {/* Socket body */}
            <Path
              d={`M 24 18 H 48 C 58 18 62 26 62 36 V 54 C 62 64 58 72 48 72 H 24 C 20 72 18 69 18 65 V 25 C 18 21 20 18 24 18 Z`}
              fill="#2A2A2A"
            />
            {/* Right cord */}
            <Rect x={60} y={40} width={Math.max(0, halfW - 60)} height={10} fill="#2A2A2A" />
          </Svg>
        </Animated.View>
      </View>

      {/* Bottom-Left Editorial Copy */}
      <View style={styles.bottomSection}>
        <ThemeText style={styles.title}>
          {'LOST\nCONNECTION'}
        </ThemeText>
        <ThemeText style={styles.description}>
          {'It looks like you are not\nconnected to the internet'}
        </ThemeText>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            triggerLight();
            onRetry();
          }}
          activeOpacity={0.82}
        >
          <RefreshCw color="#141414" size={16} strokeWidth={2.5} />
          <ThemeText style={styles.retryText}>Retry Connection</ThemeText>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414',
    justifyContent: 'space-between',
  },
  plugStage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  plugHalf: {
    width: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSection: {
    paddingHorizontal: 32,
    paddingBottom: 56,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#F2F2F2',
    lineHeight: 42,
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  description: {
    fontSize: 15,
    color: '#737373',
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 28,
  },
  retryButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F2F2F2',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
  },
  retryText: {
    color: '#141414',
    fontSize: 14.5,
    fontWeight: '800',
  },
});

export default NoInternetScreen;
