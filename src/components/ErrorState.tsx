import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Polygon, Rect, Circle } from 'react-native-svg';
import { RefreshCw } from 'lucide-react-native';
import ThemeText from './ThemeText';
import { triggerLight } from '../utils/haptics';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  style?: any;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  message = 'We have some trouble with\nthe data. Please try to\nconnect later.',
  onRetry,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {/* Giant Cropped Octagon Warning Emblem (Top-Right) */}
      <View style={styles.octagonWrap} pointerEvents="none">
        <Svg width={270} height={270} viewBox="0 0 240 240">
          <Polygon
            points="72,14 168,14 226,72 226,168 168,226 72,226 14,168 14,72"
            fill="none"
            stroke="#242424"
            strokeWidth={24}
            strokeLinejoin="miter"
          />
          {/* Exclamation bar */}
          <Rect x={108} y={62} width={24} height={76} rx={4} fill="#242424" />
          {/* Exclamation dot */}
          <Circle cx={120} cy={166} r={14} fill="#242424" />
        </Svg>
      </View>

      {/* Lower-Left Editorial Copy */}
      <View style={styles.bottomSection}>
        <ThemeText style={styles.title}>
          {"SORRY..\nIT'S NOT YOU\nIT'S US."}
        </ThemeText>
        <ThemeText style={styles.message}>{message}</ThemeText>

        {onRetry && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              triggerLight();
              onRetry();
            }}
            activeOpacity={0.82}
          >
            <RefreshCw color="#141414" size={16} strokeWidth={2.5} />
            <ThemeText style={styles.retryText}>Try Again</ThemeText>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  octagonWrap: {
    position: 'absolute',
    top: 48,
    right: -76,
  },
  bottomSection: {
    paddingHorizontal: 32,
    paddingBottom: 64,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#F2F2F2',
    lineHeight: 43,
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  message: {
    fontSize: 15,
    color: '#737373',
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 28,
    maxWidth: 300,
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

export default ErrorState;
