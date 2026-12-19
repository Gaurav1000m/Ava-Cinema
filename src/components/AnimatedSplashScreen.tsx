import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Animated,
  Easing,
} from 'react-native';
import ThemeText from './ThemeText';

interface AnimatedSplashScreenProps {
  onFinish: () => void;
}

const APP_NAME_CHARS = 'AVA CINEMA'.split('');

const DISASSEMBLE_OFFSETS = [
  { x: -75, y: -60, r: '-28deg' },
  { x: -45, y: 55, r: '22deg' },
  { x: -20, y: -70, r: '-18deg' },
  { x: 0, y: 40, r: '12deg' },
  { x: 25, y: -55, r: '25deg' },
  { x: 50, y: 65, r: '-24deg' },
  { x: -35, y: 75, r: '30deg' },
  { x: 40, y: -75, r: '-20deg' },
  { x: 70, y: 45, r: '26deg' },
  { x: 90, y: -50, r: '-32deg' },
];

const AnimatedSplashScreen: React.FC<AnimatedSplashScreenProps> = ({ onFinish }) => {
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(1.55)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  const charAnims = useRef(
    APP_NAME_CHARS.map(() => ({
      progress: new Animated.Value(0),
      disassemble: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    // 1. App Icon Zoom-Out entrance
    const logoZoomOut = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 950,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
    ]);

    // 2. Word-time staggered reveal for "AVA CINEMA"
    const wordTimeReveal = Animated.stagger(
      55,
      charAnims.map((c) =>
        Animated.spring(c.progress, {
          toValue: 1,
          damping: 14,
          stiffness: 180,
          useNativeDriver: true,
        })
      )
    );

    // 3. Disassemble animation (letters scatter + logo zoom out & fade)
    const disassembleAll = Animated.parallel([
      Animated.stagger(
        28,
        charAnims.map((c) =>
          Animated.timing(c.disassemble, {
            toValue: 1,
            duration: 520,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          })
        )
      ),
      Animated.timing(logoScale, {
        toValue: 0.72,
        duration: 550,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 0,
        duration: 480,
        delay: 120,
        useNativeDriver: true,
      }),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 420,
        delay: 240,
        useNativeDriver: true,
      }),
    ]);

    Animated.sequence([
      logoZoomOut,
      wordTimeReveal,
      Animated.delay(550),
      disassembleAll,
    ]).start(() => {
      onFinish();
    });
  }, [charAnims, containerOpacity, logoOpacity, logoScale, onFinish]);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      <Animated.View
        style={[
          styles.logoWrap,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <Image
          source={require('../../assets/icon.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      <View style={styles.wordRow}>
        {APP_NAME_CHARS.map((char, idx) => {
          const anim = charAnims[idx];
          const offset = DISASSEMBLE_OFFSETS[idx % DISASSEMBLE_OFFSETS.length];

          const enterY = anim.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [18, 0],
          });

          const scatterX = anim.disassemble.interpolate({
            inputRange: [0, 1],
            outputRange: [0, offset.x],
          });

          const scatterY = anim.disassemble.interpolate({
            inputRange: [0, 1],
            outputRange: [0, offset.y],
          });

          const scatterRotate = anim.disassemble.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', offset.r],
          });

          const scatterScale = anim.disassemble.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.35],
          });

          const charOpacity = Animated.multiply(
            anim.progress,
            anim.disassemble.interpolate({
              inputRange: [0, 0.85, 1],
              outputRange: [1, 0.35, 0],
            })
          );

          return (
            <Animated.View
              key={`${char}-${idx}`}
              style={{
                opacity: charOpacity,
                transform: [
                  { translateX: scatterX },
                  { translateY: Animated.add(enterY, scatterY) },
                  { rotate: scatterRotate },
                  { scale: scatterScale },
                ],
              }}
            >
              <ThemeText style={styles.appNameChar}>
                {char === ' ' ? '  ' : char}
              </ThemeText>
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  logoWrap: {
    width: 112,
    height: 112,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#0D0E12',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appNameChar: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 3,
  },
});

export default AnimatedSplashScreen;
