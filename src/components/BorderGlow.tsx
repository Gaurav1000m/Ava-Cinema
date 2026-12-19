import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export interface BorderGlowProps {
  children: React.ReactNode;
  className?: string;
  edgeSensitivity?: number;
  glowColor?: string;
  backgroundColor?: string;
  borderRadius?: number;
  glowRadius?: number;
  glowIntensity?: number;
  coneSpread?: number;
  animated?: boolean;
  colors?: string[];
  fillOpacity?: number;
}

const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  backgroundColor = '#120F17',
  borderRadius = 28,
  glowRadius = 40,
  glowIntensity = 1.0,
  animated = false,
  colors = ['#c084fc', '#f472b6', '#38bdf8'],
  fillOpacity = 0.5,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    if (!animated) {
      pulseAnim.setValue(0.85);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.55,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animated, pulseAnim]);

  const c0 = colors[0] || '#c084fc';
  const c1 = colors[1] || '#f472b6';
  const c2 = colors[2] || '#38bdf8';

  const glowAlpha = Math.min(0.85, 0.45 * glowIntensity);

  return (
    <View
      style={[
        styles.outerGlow,
        {
          borderRadius,
          shadowColor: c0,
          shadowRadius: glowRadius * 0.65,
          shadowOpacity: glowAlpha,
        },
      ]}
    >
      {/* Mesh-Gradient Border Layer */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius,
            overflow: 'hidden',
            opacity: pulseAnim,
          },
        ]}
      >
        <LinearGradient
          colors={[c0, c1, c2, c0]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Inner Card Surface */}
      <View
        style={[
          styles.innerSurface,
          {
            borderRadius: Math.max(0, borderRadius - 1.5),
            backgroundColor,
          },
        ]}
      >
        {/* Soft Edge Mesh Tint */}
        <LinearGradient
          pointerEvents="none"
          colors={[`${c0}22`, 'transparent', `${c2}22`]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { opacity: fillOpacity }]}
        />
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerGlow: {
    padding: 1.5,
    position: 'relative',
    shadowOffset: { width: 0, height: 0 },
    elevation: 18,
  },
  innerSurface: {
    overflow: 'hidden',
    position: 'relative',
  },
});

export default BorderGlow;
