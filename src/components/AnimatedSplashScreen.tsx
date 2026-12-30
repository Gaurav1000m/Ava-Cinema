import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient,
  Stop,
  Path,
  Polygon,
  Rect,
  Circle,
  Ellipse,
  G,
  Text as SvgText,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

interface AnimatedSplashScreenProps {
  onFinish: () => void;
}

const SPLASH_VIDEO_SOURCE = require('../../assets/ava-cinema-splash.mp4');
const VIDEO_MAX_DURATION_MS = 7400;
const VIDEO_START_TIMEOUT_MS = 2200;
const FADE_OUT_MS = 380;

function isExpoVideoAvailable(): boolean {
  if (Platform.OS === 'web') return true;
  try {
    return requireOptionalNativeModule('ExpoVideo') != null;
  } catch {
    return false;
  }
}

const VideoSplashPlayer: React.FC<{
  onFinish: () => void;
  onFallback: () => void;
}> = ({ onFinish, onFallback }) => {
  const { VideoView, useVideoPlayer } = require('expo-video') as typeof import('expo-video');

  const containerOpacity = useRef(new Animated.Value(1)).current;
  const completedRef = useRef(false);
  const startedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  const onFallbackRef = useRef(onFallback);
  onFinishRef.current = onFinish;
  onFallbackRef.current = onFallback;

  const [isFadingOut, setIsFadingOut] = useState(false);

  const player = useVideoPlayer(SPLASH_VIDEO_SOURCE, (p) => {
    p.loop = false;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
  });

  const finishWithFade = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsFadingOut(true);
    Animated.timing(containerOpacity, {
      toValue: 0,
      duration: FADE_OUT_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      onFinishRef.current();
    });
  }, [containerOpacity]);

  useEffect(() => {
    let active = true;

    const tryPlay = () => {
      if (!active || completedRef.current) return;
      try {
        player.play();
      } catch {
        // Fallback timer handles environments where playback cannot start
      }
    };

    tryPlay();

    const subStatus = player.addListener('statusChange', ({ status }) => {
      if (!active || completedRef.current) return;
      if (status === 'readyToPlay' && !player.playing) {
        tryPlay();
      } else if (status === 'error') {
        completedRef.current = true;
        onFallbackRef.current();
      }
    });

    const subPlaying = player.addListener('playingChange', ({ isPlaying }) => {
      if (isPlaying) {
        startedRef.current = true;
      }
    });

    const subEnd = player.addListener('playToEnd', () => {
      finishWithFade();
    });

    // If playback never begins within 2.2s (e.g. decoder/autoplay failure), fall back smoothly
    const startGuard = setTimeout(() => {
      if (active && !completedRef.current && !startedRef.current && !player.playing) {
        completedRef.current = true;
        onFallbackRef.current();
      }
    }, VIDEO_START_TIMEOUT_MS);

    // Hard ceiling so splash never stalls past the 6s animation + buffer
    const maxGuard = setTimeout(() => {
      if (active) {
        finishWithFade();
      }
    }, VIDEO_MAX_DURATION_MS);

    return () => {
      active = false;
      clearTimeout(startGuard);
      clearTimeout(maxGuard);
      subStatus.remove();
      subPlaying.remove();
      subEnd.remove();
    };
  }, [finishWithFade, player]);

  return (
    <Animated.View
      style={[styles.container, { opacity: containerOpacity }]}
      pointerEvents={isFadingOut ? 'none' : 'auto'}
    >
      <View style={styles.videoWrap} pointerEvents="none">
        <VideoView
          style={styles.videoView}
          player={player}
          nativeControls={false}
          contentFit="contain"
          playsInline={true}
          allowsPictureInPicture={false}
          fullscreenOptions={{ enable: false }}
          surfaceType="textureView"
          useExoShutter={false}
          onFirstFrameRender={() => {
            startedRef.current = true;
          }}
        />
      </View>
    </Animated.View>
  );
};

const VIEW_W = 1373;
const VIEW_H = 688;

// Subtle ambient floating cinema dust particles
const PARTICLES = [
  { x: 140, y: 540, r: 2.2, delay: 0, dx: 12, dy: -90 },
  { x: 260, y: 490, r: 1.6, delay: 200, dx: -10, dy: -110 },
  { x: 390, y: 160, r: 2.0, delay: 100, dx: 18, dy: -70 },
  { x: 520, y: 600, r: 1.8, delay: 350, dx: -8, dy: -105 },
  { x: 640, y: 120, r: 2.5, delay: 150, dx: 6, dy: -85 },
  { x: 760, y: 560, r: 1.5, delay: 400, dx: -14, dy: -95 },
  { x: 890, y: 180, r: 2.1, delay: 250, dx: 15, dy: -75 },
  { x: 1030, y: 520, r: 1.7, delay: 50, dx: -12, dy: -115 },
  { x: 1140, y: 240, r: 2.3, delay: 300, dx: 10, dy: -80 },
  { x: 1250, y: 470, r: 1.9, delay: 180, dx: -16, dy: -100 },
  { x: 310, y: 310, r: 1.4, delay: 450, dx: 14, dy: -75 },
  { x: 960, y: 390, r: 1.6, delay: 220, dx: -10, dy: -90 },
];

// Top filmstrip sprocket holes along the upper sweeping arc
const TOP_SPROCKETS = [
  { x: 315, y: 80, rot: -26 },
  { x: 368, y: 56, rot: -22 },
  { x: 423, y: 36, rot: -18 },
  { x: 480, y: 21, rot: -13 },
  { x: 538, y: 13, rot: -7 },
  { x: 596, y: 11, rot: -1 },
  { x: 654, y: 17, rot: 7 },
  { x: 710, y: 29, rot: 15 },
  { x: 764, y: 48, rot: 24 },
  { x: 814, y: 74, rot: 35 },
  { x: 858, y: 106, rot: 46 },
];

const TOP_SPROCKETS_INNER = [
  { x: 618, y: 148, rot: -18 },
  { x: 668, y: 130, rot: -11 },
  { x: 718, y: 120, rot: -4 },
  { x: 768, y: 118, rot: 4 },
  { x: 816, y: 126, rot: 13 },
  { x: 860, y: 142, rot: 22 },
];

// Bottom-left filmstrip sprocket holes along the lower sweeping arc
const BOTTOM_SPROCKETS_OUTER = [
  { x: 36, y: 412, rot: 68 },
  { x: 56, y: 458, rot: 54 },
  { x: 88, y: 498, rot: 41 },
  { x: 130, y: 530, rot: 29 },
  { x: 180, y: 554, rot: 19 },
  { x: 234, y: 571, rot: 11 },
  { x: 290, y: 582, rot: 5 },
  { x: 348, y: 587, rot: 0 },
];

const FallbackSvgSplash: React.FC<AnimatedSplashScreenProps> = ({ onFinish }) => {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Compute responsive logo canvas maintaining 1373:688 ratio
  const maxLogoW = Math.min(screenW * 0.92, 620);
  const maxLogoH = screenH * 0.56;
  let logoW = maxLogoW;
  let logoH = (logoW * VIEW_H) / VIEW_W;
  if (logoH > maxLogoH) {
    logoH = maxLogoH;
    logoW = (logoH * VIEW_W) / VIEW_H;
  }

  // Animation drivers
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const masterScale = useRef(new Animated.Value(0.92)).current;
  const ambientGlow = useRef(new Animated.Value(0)).current;

  const filmStripOpacity = useRef(new Animated.Value(0)).current;
  const filmStripScale = useRef(new Animated.Value(0.86)).current;
  const filmStripRotate = useRef(new Animated.Value(0)).current;

  const letterA1Opacity = useRef(new Animated.Value(0)).current;
  const letterA1X = useRef(new Animated.Value(-48)).current;
  const letterA1Y = useRef(new Animated.Value(18)).current;
  const letterA1Scale = useRef(new Animated.Value(0.88)).current;

  const letterVOpacity = useRef(new Animated.Value(0)).current;
  const letterVY = useRef(new Animated.Value(-36)).current;
  const letterVScale = useRef(new Animated.Value(0.86)).current;

  const letterA2Opacity = useRef(new Animated.Value(0)).current;
  const letterA2X = useRef(new Animated.Value(48)).current;
  const letterA2Y = useRef(new Animated.Value(18)).current;
  const letterA2Scale = useRef(new Animated.Value(0.88)).current;

  const playOpacity = useRef(new Animated.Value(0)).current;
  const playScale = useRef(new Animated.Value(0.25)).current;
  const playRotate = useRef(new Animated.Value(0)).current;
  const playPulseRing = useRef(new Animated.Value(0)).current;
  const playBreathe = useRef(new Animated.Value(0)).current;

  const cinemaOpacity = useRef(new Animated.Value(0)).current;
  const cinemaY = useRef(new Animated.Value(28)).current;

  const flareScaleX = useRef(new Animated.Value(0)).current;
  const flareOpacity = useRef(new Animated.Value(0)).current;
  const flarePulse = useRef(new Animated.Value(0)).current;

  const shimmerX = useRef(new Animated.Value(0)).current;
  const particleDrift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Run full choreographed parallel timeline with precise delays
    Animated.parallel([
      // Ambient glow
      Animated.timing(ambientGlow, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // Floating dust
      Animated.timing(particleDrift, {
        toValue: 1,
        duration: 3900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      // Subtle camera push
      Animated.timing(masterScale, {
        toValue: 1.02,
        duration: 2900,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),

      // Filmstrip arc sweeps in first (0 -> 950ms)
      Animated.timing(filmStripOpacity, {
        toValue: 1,
        duration: 650,
        delay: 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(filmStripScale, {
        toValue: 1,
        duration: 900,
        delay: 100,
        easing: Easing.out(Easing.back(1.12)),
        useNativeDriver: true,
      }),
      Animated.timing(filmStripRotate, {
        toValue: 1,
        duration: 950,
        delay: 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      // Left 'A' slides in (340ms)
      Animated.parallel([
        Animated.timing(letterA1Opacity, {
          toValue: 1,
          duration: 420,
          delay: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(letterA1X, {
          toValue: 0,
          duration: 580,
          delay: 340,
          easing: Easing.out(Easing.back(1.3)),
          useNativeDriver: true,
        }),
        Animated.timing(letterA1Y, {
          toValue: 0,
          duration: 580,
          delay: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(letterA1Scale, {
          toValue: 1,
          duration: 580,
          delay: 340,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),

      // Center 'V' drops in (520ms)
      Animated.parallel([
        Animated.timing(letterVOpacity, {
          toValue: 1,
          duration: 420,
          delay: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(letterVY, {
          toValue: 0,
          duration: 600,
          delay: 520,
          easing: Easing.out(Easing.back(1.35)),
          useNativeDriver: true,
        }),
        Animated.timing(letterVScale, {
          toValue: 1,
          duration: 600,
          delay: 520,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),

      // Right 'A' slides in (680ms)
      Animated.parallel([
        Animated.timing(letterA2Opacity, {
          toValue: 1,
          duration: 420,
          delay: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(letterA2X, {
          toValue: 0,
          duration: 580,
          delay: 680,
          easing: Easing.out(Easing.back(1.3)),
          useNativeDriver: true,
        }),
        Animated.timing(letterA2Y, {
          toValue: 0,
          duration: 580,
          delay: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(letterA2Scale, {
          toValue: 1,
          duration: 580,
          delay: 680,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),

      // Electric cyan Play button pops inside the 'V' (980ms)
      Animated.parallel([
        Animated.timing(playOpacity, {
          toValue: 1,
          duration: 280,
          delay: 980,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(playScale, {
          toValue: 1,
          friction: 5,
          tension: 95,
          delay: 980,
          useNativeDriver: true,
        }),
        Animated.timing(playRotate, {
          toValue: 1,
          duration: 520,
          delay: 980,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: true,
        }),
      ]),

      // Expanding electric pulse ring from Play button (1080ms)
      Animated.timing(playPulseRing, {
        toValue: 1,
        duration: 850,
        delay: 1080,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      // Subtle breathing glow on play button
      Animated.sequence([
        Animated.delay(1500),
        Animated.timing(playBreathe, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(playBreathe, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),

      // "Cinema" subtitle rises in smoothly (1180ms)
      Animated.parallel([
        Animated.timing(cinemaOpacity, {
          toValue: 1,
          duration: 580,
          delay: 1180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cinemaY, {
          toValue: 0,
          duration: 620,
          delay: 1180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Anamorphic blue lens flare streaks shoot horizontally (1360ms)
      Animated.parallel([
        Animated.timing(flareOpacity, {
          toValue: 1,
          duration: 280,
          delay: 1360,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(flareScaleX, {
          toValue: 1,
          duration: 720,
          delay: 1360,
          easing: Easing.out(Easing.exp),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(2050),
          Animated.timing(flarePulse, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(flarePulse, {
            toValue: 0,
            duration: 500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Diagonal metallic specular shimmer sweep across AVA (1580ms)
      Animated.timing(shimmerX, {
        toValue: 1,
        duration: 920,
        delay: 1580,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),

      // Exit: gentle cinematic zoom + fade out (3350ms -> 3850ms)
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 500,
        delay: 3350,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinishRef.current();
    });
  }, [
    ambientGlow,
    cinemaOpacity,
    cinemaY,
    containerOpacity,
    filmStripOpacity,
    filmStripRotate,
    filmStripScale,
    flareOpacity,
    flarePulse,
    flareScaleX,
    letterA1Opacity,
    letterA1Scale,
    letterA1X,
    letterA1Y,
    letterA2Opacity,
    letterA2Scale,
    letterA2X,
    letterA2Y,
    letterVOpacity,
    letterVScale,
    letterVY,
    masterScale,
    particleDrift,
    playBreathe,
    playOpacity,
    playPulseRing,
    playRotate,
    playScale,
    shimmerX,
  ]);

  const filmRotateDeg = filmStripRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-10deg', '0deg'],
  });

  const playRotateDeg = playRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-22deg', '0deg'],
  });

  const pulseRingScale = playPulseRing.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 2.3],
  });
  const pulseRingOpacity = playPulseRing.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.85, 0],
  });

  const playGlowScale = playBreathe.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const flareCombinedOpacity = Animated.multiply(
    flareOpacity,
    flarePulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1],
    })
  );

  const shimmerTranslateX = shimmerX.interpolate({
    inputRange: [0, 1],
    outputRange: [-logoW * 1.15, logoW * 1.25],
  });

  const exitZoomScale = containerOpacity.interpolate({
    inputRange: [0, 1],
    outputRange: [1.14, 1],
  });

  const combinedStageScale = Animated.multiply(masterScale, exitZoomScale);

  // Remove ClipPath from shared defs and scope IDs per layer for safe Web/iOS/Android rendering
  const renderSharedDefs = (prefix: string) => (
    <Defs>
      {/* Metallic silver-blue vertical bevel gradient for A V A */}
      <SvgLinearGradient id={`${prefix}_metalGrad`} x1="0" y1="0" x2="0.15" y2="1">
        <Stop offset="0%" stopColor="#F5F8FC" />
        <Stop offset="42%" stopColor="#DCE6F5" />
        <Stop offset="75%" stopColor="#A9C3EA" />
        <Stop offset="100%" stopColor="#6E9CE2" />
      </SvgLinearGradient>

      {/* Subtle bright top highlight edge */}
      <SvgLinearGradient id={`${prefix}_metalEdge`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <Stop offset="55%" stopColor="#3B6FB8" stopOpacity="0.65" />
        <Stop offset="100%" stopColor="#007BFF" stopOpacity="0.95" />
      </SvgLinearGradient>

      {/* Metallic silver gradient for "Cinema" */}
      <SvgLinearGradient id={`${prefix}_cinemaGrad`} x1="0" y1="0" x2="0.2" y2="1">
        <Stop offset="0%" stopColor="#FFFFFF" />
        <Stop offset="48%" stopColor="#E1EAF7" />
        <Stop offset="85%" stopColor="#B8CAE4" />
        <Stop offset="100%" stopColor="#89A9D9" />
      </SvgLinearGradient>

      {/* Vibrant cyan-to-electric-blue play button gradient */}
      <SvgLinearGradient id={`${prefix}_playGrad`} x1="0" y1="0" x2="0.85" y2="1">
        <Stop offset="0%" stopColor="#5BE9FF" />
        <Stop offset="45%" stopColor="#00A2FF" />
        <Stop offset="100%" stopColor="#003BDB" />
      </SvgLinearGradient>

      {/* Filmstrip electric blue gradient */}
      <SvgLinearGradient id={`${prefix}_filmTopGrad`} x1="0" y1="0" x2="1" y2="0.5">
        <Stop offset="0%" stopColor="#001D54" />
        <Stop offset="35%" stopColor="#0066FF" />
        <Stop offset="72%" stopColor="#00B8FF" />
        <Stop offset="100%" stopColor="#0055E6" />
      </SvgLinearGradient>

      <SvgLinearGradient id={`${prefix}_filmBottomGrad`} x1="0" y1="0" x2="1" y2="0.2">
        <Stop offset="0%" stopColor="#007BFF" />
        <Stop offset="32%" stopColor="#00CCFF" />
        <Stop offset="68%" stopColor="#0055D4" />
        <Stop offset="100%" stopColor="#001B4D" />
      </SvgLinearGradient>

      {/* Deep ambient radial sapphire glow */}
      <RadialGradient id={`${prefix}_bgGlow`} cx="50%" cy="46%" r="50%">
        <Stop offset="0%" stopColor="#0072FF" stopOpacity="0.34" />
        <Stop offset="45%" stopColor="#002C7A" stopOpacity="0.18" />
        <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </RadialGradient>

      {/* Horizontal lens flare gradients */}
      <SvgLinearGradient id={`${prefix}_flareGradRight`} x1="0" y1="0.5" x2="1" y2="0.5">
        <Stop offset="0%" stopColor="#0077FF" stopOpacity="0" />
        <Stop offset="35%" stopColor="#00BFFF" stopOpacity="0.8" />
        <Stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
        <Stop offset="75%" stopColor="#0095FF" stopOpacity="0.7" />
        <Stop offset="100%" stopColor="#0055FF" stopOpacity="0" />
      </SvgLinearGradient>

      <SvgLinearGradient id={`${prefix}_flareGradBottom`} x1="0" y1="0.5" x2="1" y2="0.5">
        <Stop offset="0%" stopColor="#0066FF" stopOpacity="0" />
        <Stop offset="28%" stopColor="#009DFF" stopOpacity="0.7" />
        <Stop offset="62%" stopColor="#6CE5FF" stopOpacity="1" />
        <Stop offset="85%" stopColor="#0077FF" stopOpacity="0.55" />
        <Stop offset="100%" stopColor="#0044AA" stopOpacity="0" />
      </SvgLinearGradient>
    </Defs>
  );

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      {/* Deep obsidian background with subtle top-bottom sapphire vignette */}
      <LinearGradient
        colors={['#00040A', '#000000', '#000612']}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient radial glow pulsing softly behind the logo */}
      <Animated.View
        style={[
          styles.glowBackdrop,
          {
            width: logoW * 1.45,
            height: logoH * 1.8,
            opacity: ambientGlow,
          },
        ]}
        pointerEvents="none"
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
          {renderSharedDefs('bg')}
          <Ellipse cx={VIEW_W / 2} cy={VIEW_H * 0.48} rx="640" ry="310" fill="url(#bg_bgGlow)" />
        </Svg>
      </Animated.View>

      {/* Main animated logo stage */}
      <Animated.View
        style={[
          styles.stage,
          {
            width: logoW,
            height: logoH,
            transform: [{ scale: combinedStageScale }],
          },
        ]}
      >
        {/* Layer 1: Ambient drifting cinema dust motes */}
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: ambientGlow }]}
          pointerEvents="none"
        >
          {PARTICLES.map((p, i) => {
            const tx = particleDrift.interpolate({
              inputRange: [0, 1],
              outputRange: [0, p.dx],
            });
            const ty = particleDrift.interpolate({
              inputRange: [0, 1],
              outputRange: [0, p.dy],
            });
            const op = particleDrift.interpolate({
              inputRange: [0, 0.25, 0.75, 1],
              outputRange: [0, 0.8, 0.55, 0],
            });
            return (
              <Animated.View
                key={i}
                style={[
                  styles.particle,
                  {
                    left: `${(p.x / VIEW_W) * 100}%`,
                    top: `${(p.y / VIEW_H) * 100}%`,
                    width: p.r * 2.2,
                    height: p.r * 2.2,
                    borderRadius: p.r * 1.1,
                    opacity: op,
                    transform: [{ translateX: tx }, { translateY: ty }],
                  },
                ]}
              />
            );
          })}
        </Animated.View>

        {/* Layer 2: Swirling Blue Filmstrip Arc (behind letters) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: filmStripOpacity,
              transform: [{ scale: filmStripScale }, { rotate: filmRotateDeg }],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('film')}

            {/* Soft dark outer halo behind upper arc */}
            <Path
              d="M110 290 C 215 110, 440 -8, 690 22 C 815 38, 885 88, 898 145"
              stroke="#001D54"
              strokeWidth="62"
              strokeLinecap="round"
              fill="none"
              opacity={0.48}
            />

            {/* Upper filmstrip band */}
            <Path
              d="M108 295 C 218 106, 444 -6, 686 24 C 808 40, 876 88, 888 140 L 826 154 C 770 112, 690 120, 616 156 L 560 132 C 625 90, 725 65, 795 82 C 742 52, 650 38, 558 40 C 402 44, 240 134, 152 308 Z"
              fill="url(#film_filmTopGrad)"
              opacity={0.96}
            />

            {/* Upper filmstrip inner dark frames */}
            <G opacity={0.85}>
              <Path
                d="M726 56 L770 68 L742 128 L698 118 Z"
                fill="#00163B"
                stroke="#3CCBFF"
                strokeWidth="2.5"
              />
              <Path
                d="M792 78 L830 100 L798 150 L762 134 Z"
                fill="#002875"
                stroke="#3CCBFF"
                strokeWidth="2.5"
              />
              <Path
                d="M846 112 L878 138 L850 170 L818 152 Z"
                fill="#0052CC"
                stroke="#5BE9FF"
                strokeWidth="2"
              />
            </G>

            {/* Upper filmstrip bright cyan edge highlight */}
            <Path
              d="M112 292 C 222 104, 446 -6, 686 24 C 808 40, 876 88, 888 140"
              stroke="#6CE5FF"
              strokeWidth="3.5"
              fill="none"
              opacity={0.85}
            />

            {/* Upper sprocket holes */}
            {TOP_SPROCKETS.map((s, idx) => (
              <Rect
                key={`ts-${idx}`}
                x={s.x}
                y={s.y}
                width={20}
                height={14}
                rx={2.5}
                fill="#EAF6FF"
                opacity={0.92}
                transform={`rotate(${s.rot} ${s.x + 10} ${s.y + 7})`}
              />
            ))}
            {TOP_SPROCKETS_INNER.map((s, idx) => (
              <Rect
                key={`tsi-${idx}`}
                x={s.x}
                y={s.y}
                width={17}
                height={12}
                rx={2}
                fill="#D6F0FF"
                opacity={0.88}
                transform={`rotate(${s.rot} ${s.x + 8.5} ${s.y + 6})`}
              />
            ))}

            {/* Lower-left sweeping filmstrip halo */}
            <Path
              d="M68 320 C -20 450, 48 585, 290 606 C 365 612, 430 608, 465 604"
              stroke="#00266B"
              strokeWidth="66"
              strokeLinecap="round"
              fill="none"
              opacity={0.45}
            />

            {/* Lower-left sweeping filmstrip band */}
            <Path
              d="M68 318 C -16 446, 52 578, 298 602 C 365 608, 420 605, 456 599 L 444 562 C 392 567, 326 565, 256 550 C 98 516, 40 426, 94 334 Z"
              fill="url(#film_filmBottomGrad)"
              opacity={0.97}
            />

            {/* Lower-left bright cyan edge ribbon */}
            <Path
              d="M68 318 C -16 446, 52 578, 298 602 C 365 608, 420 605, 456 599"
              stroke="#4CE3FF"
              strokeWidth="4"
              fill="none"
              opacity={0.92}
            />

            {/* Bottom sprocket holes */}
            {BOTTOM_SPROCKETS_OUTER.map((s, idx) => (
              <Rect
                key={`bs-${idx}`}
                x={s.x}
                y={s.y}
                width={20}
                height={15}
                rx={2.5}
                fill="#E8F6FF"
                opacity={0.92}
                transform={`rotate(${s.rot} ${s.x + 10} ${s.y + 7.5})`}
              />
            ))}
          </Svg>
        </Animated.View>

        {/* Layer 3: Left 'A' */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: letterA1Opacity,
              transform: [
                { translateX: letterA1X },
                { translateY: letterA1Y },
                { scale: letterA1Scale },
              ],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('a1')}
            {/* Subtle blue shadow bevel */}
            <Path
              d="M294 114 L82 414 L188 414 L227 352 L365 352 L404 414 L512 414 Z M294 204 L338 280 L250 280 Z"
              fill="#00235E"
              opacity={0.7}
            />
            <Path
              d="M294 106 L80 406 L186 406 L225 344 L363 344 L402 406 L510 406 Z M294 196 L338 272 L250 272 Z"
              fill="url(#a1_metalGrad)"
              stroke="url(#a1_metalEdge)"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Bottom electric blue rim */}
            <Polygon points="82,404 186,404 186,396 86,396" fill="#0095FF" opacity={0.75} />
            <Polygon points="402,404 508,404 504,396 402,396" fill="#0095FF" opacity={0.75} />
          </Svg>
        </Animated.View>

        {/* Layer 4: Center 'V' */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: letterVOpacity,
              transform: [{ translateY: letterVY }, { scale: letterVScale }],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('v1')}
            <Path
              d="M372 114 L576 414 L690 414 L894 114 L786 114 L633 346 L480 114 Z"
              fill="#00235E"
              opacity={0.72}
            />
            <Path
              d="M372 106 L576 406 L690 406 L894 106 L786 106 L633 338 L480 106 Z"
              fill="url(#v1_metalGrad)"
              stroke="url(#v1_metalEdge)"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Glowing bottom rim under V */}
            <Polygon points="576,404 690,404 686,396 580,396" fill="#00B8FF" opacity={0.85} />
          </Svg>
        </Animated.View>

        {/* Layer 5: Right 'A' */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: letterA2Opacity,
              transform: [
                { translateX: letterA2X },
                { translateY: letterA2Y },
                { scale: letterA2Scale },
              ],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('a2')}
            <Path
              d="M998 114 L786 414 L892 414 L931 352 L1069 352 L1108 414 L1216 414 Z M998 204 L1042 280 L954 280 Z"
              fill="#00235E"
              opacity={0.7}
            />
            <Path
              d="M998 106 L784 406 L890 406 L929 344 L1067 344 L1106 406 L1214 406 Z M998 196 L1042 272 L954 272 Z"
              fill="url(#a2_metalGrad)"
              stroke="url(#a2_metalEdge)"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <Polygon points="786,404 890,404 890,396 790,396" fill="#0095FF" opacity={0.75} />
            <Polygon points="1106,404 1212,404 1208,396 1106,396" fill="#0095FF" opacity={0.75} />
          </Svg>
        </Animated.View>

        {/* Layer 6: Diagonal metallic specular shimmer sweep across AVA */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: shimmerX.interpolate({
                inputRange: [0, 0.15, 0.85, 1],
                outputRange: [0, 0.85, 0.85, 0],
              }),
              overflow: 'hidden',
            },
          ]}
          pointerEvents="none"
        >
          <Animated.View
            style={[
              styles.shimmerBeam,
              {
                width: logoW * 0.22,
                height: logoH * 2.2,
                transform: [{ translateX: shimmerTranslateX }, { rotate: '22deg' }],
              },
            ]}
          >
            <LinearGradient
              colors={[
                'rgba(255,255,255,0)',
                'rgba(200,240,255,0.42)',
                'rgba(255,255,255,0.68)',
                'rgba(0,180,255,0.28)',
                'rgba(255,255,255,0)',
              ]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </Animated.View>

        {/* Layer 7: Expanding electric pulse ring around Play button */}
        <Animated.View
          style={[
            styles.pulseRingWrap,
            {
              left: `${(612 / VIEW_W) * 100}%`,
              top: `${(198 / VIEW_H) * 100}%`,
              width: logoW * 0.14,
              height: logoW * 0.14,
              marginLeft: -(logoW * 0.07),
              marginTop: -(logoW * 0.07),
              opacity: pulseRingOpacity,
              transform: [{ scale: pulseRingScale }],
            },
          ]}
          pointerEvents="none"
        >
          <View style={styles.pulseRing} />
        </Animated.View>

        {/* Layer 8: Electric Cyan-Blue Play Triangle inside the V */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: playOpacity,
              transform: [
                { scale: Animated.multiply(playScale, playGlowScale) },
                { rotate: playRotateDeg },
              ],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('play')}
            {/* Soft cyan outer bloom */}
            <Path
              d="M542 136 Q542 118 559 124 L696 198 Q714 208 698 220 L578 292 Q562 302 558 282 Z"
              fill="#0095FF"
              opacity={0.45}
              transform="translate(0, 6)"
            />
            {/* Main glossy rounded play button */}
            <Path
              d="M542 130 Q542 112 559 118 L698 194 Q716 204 700 216 L580 288 Q564 298 560 278 Z"
              fill="url(#play_playGrad)"
              stroke="#A3F2FF"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Crisp specular inner highlight */}
            <Path
              d="M554 134 L658 192 Q620 184 560 202 Z"
              fill="#FFFFFF"
              opacity={0.28}
            />
          </Svg>
        </Animated.View>

        {/* Layer 9: Metallic Italic "Cinema" subtitle */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: cinemaOpacity,
              transform: [{ translateY: cinemaY }],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('cin')}
            <SvgText
              x="795"
              y="552"
              textAnchor="middle"
              fontSize="168"
              fontWeight="700"
              fontStyle="italic"
              letterSpacing="14"
              fill="url(#cin_cinemaGrad)"
              stroke="#1C3F78"
              strokeWidth="4"
            >
              Cinema
            </SvgText>
          </Svg>
        </Animated.View>

        {/* Layer 10: Anamorphic Electric Blue Lens Flare Streaks */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: flareCombinedOpacity,
              transform: [{ scaleX: flareScaleX }],
            },
          ]}
          pointerEvents="none"
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
            {renderSharedDefs('flare')}

            {/* Right-side flare beam beneath right A */}
            <Rect x="945" y="401" width="420" height="8" rx="4" fill="url(#flare_flareGradRight)" />
            <Ellipse cx="1175" cy="405" rx="68" ry="12" fill="#00C8FF" opacity={0.55} />
            <Circle cx="1175" cy="405" r="5" fill="#FFFFFF" opacity={0.95} />

            {/* Long bottom laser streak beneath Cinema */}
            <Rect x="390" y="592" width="845" height="7" rx="3.5" fill="url(#flare_flareGradBottom)" />
            <Ellipse cx="920" cy="595" rx="120" ry="10" fill="#00BFFF" opacity={0.45} />
            <Circle cx="920" cy="595" r="4" fill="#E8FAFF" opacity={0.95} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
};

const AnimatedSplashScreen: React.FC<AnimatedSplashScreenProps> = ({ onFinish }) => {
  const [useVideo, setUseVideo] = useState<boolean>(() => isExpoVideoAvailable());

  if (useVideo) {
    return (
      <VideoSplashPlayer
        onFinish={onFinish}
        onFallback={() => setUseVideo(false)}
      />
    );
  }

  return <FallbackSvgSplash onFinish={onFinish} />;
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
    overflow: 'hidden',
  },
  videoWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoView: {
    width: '100%',
    height: '100%',
  },
  glowBackdrop: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stage: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  particle: {
    position: 'absolute',
    backgroundColor: '#7CE8FF',
    shadowColor: '#00A2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 6,
  },
  pulseRingWrap: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: '#5BE9FF',
    shadowColor: '#00A2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 14,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -120,
    left: 0,
  },
});

export default AnimatedSplashScreen;
