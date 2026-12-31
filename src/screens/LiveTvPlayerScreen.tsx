import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  StatusBar,
  Dimensions,
  Platform,
  Pressable,
  Animated,
  PanResponder,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Sun,
  Maximize,
  Minimize,
  Lock,
  Unlock,
  PictureInPicture2,
  Gauge,
  Scan,
  Layers,
  Radio,
  ShieldCheck,
  RotateCcw,
  RotateCw,
} from 'lucide-react-native';
import ThemeText from '../components/ThemeText';
import LiveTvPlayer, { LiveTvPlayerError, PlayerEngine } from '../components/LiveTvPlayer';
import HlsPlayer from '../components/HlsPlayer';
import { Colors } from '../constants/theme';
import {
  LiveChannel,
  fallbackAvatarUrl,
  getSavedFavorites,
  saveFavorites,
  getWebStreamUrl,
  resolveFreshStreamUrl,
} from '../services/livetv';
import { safeGoBack } from '../utils/navigation';
import { triggerLight, triggerSelection } from '../utils/haptics';

const { width: INIT_W } = Dimensions.get('window');
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];
const FIT_MODES: Array<{ mode: 'contain' | 'cover' | 'fill'; label: string }> = [
  { mode: 'contain', label: 'Fit' },
  { mode: 'cover', label: 'Crop' },
  { mode: 'fill', label: 'Stretch' },
];

const IconBtn: React.FC<{
  onPress?: () => void;
  disabled?: boolean;
  style?: any;
  children: React.ReactNode;
}> = ({ onPress, disabled, style, children }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (v: number) =>
    Animated.spring(scale, {
      toValue: v,
      damping: 15,
      stiffness: 320,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  return (
    <Animated.View style={{ transform: [{ scale }], opacity: disabled ? 0.35 : 1 }}>
      <TouchableOpacity
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => go(0.84)}
        onPressOut={() => go(1)}
        style={style}
        activeOpacity={0.9}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};

const LiveTvPlayerScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const initialChannel: LiveChannel = route.params?.channel;
  const channelList: LiveChannel[] = Array.isArray(route.params?.channels)
    ? route.params.channels
    : initialChannel
    ? [initialChannel]
    : [];

  const [activeChannel, setActiveChannel] = useState<LiveChannel>(initialChannel);
  const [streamIdx, setStreamIdx] = useState(0);
  const [playerError, setPlayerError] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);
  const [fallbackToast, setFallbackToast] = useState('');
  const [favorites, setFavorites] = useState<LiveChannel[]>([]);
  const [engine, setEngine] = useState<PlayerEngine>('auto');

  // YouTube-style player states
  const [paused, setPaused] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [fitIdx, setFitIdx] = useState(0); // 0=Fit(contain), 1=Crop(cover), 2=Stretch(fill)
  const [speedIdx, setSpeedIdx] = useState(1); // 1=1x
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [pipRequestId, setPipRequestId] = useState(0);
  const [seekRequest, setSeekRequest] = useState<{ delta: number; id: number } | null>(null);
  const seekCounterRef = useRef(0);
  const [doubleTapSide, setDoubleTapSide] = useState<'none' | 'left' | 'right'>('none');
  const [doubleTapTotal, setDoubleTapTotal] = useState(5);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const singleTapTimerRef = useRef<any>(null);
  const rippleAnim = useRef(new Animated.Value(0)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;
  const rippleTimerRef = useRef<any>(null);

  const triggerSeek = (delta: number) => {
    triggerLight();
    seekCounterRef.current += 1;
    setSeekRequest({ delta, id: seekCounterRef.current });
    const side: 'left' | 'right' = delta < 0 ? 'left' : 'right';
    setDoubleTapTotal((prev) => (doubleTapSide === side ? prev + 5 : 5));
    setDoubleTapSide(side);
    rippleAnim.setValue(0);
    waveAnim.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(rippleAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(rippleAnim, {
          toValue: 0,
          duration: 380,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
      Animated.timing(waveAnim, {
        toValue: 1,
        duration: 520,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
    if (rippleTimerRef.current) clearTimeout(rippleTimerRef.current);
    rippleTimerRef.current = setTimeout(() => {
      setDoubleTapSide('none');
      setDoubleTapTotal(5);
    }, 620);
  };

  const handleStageTap = (evt: any) => {
    const now = Date.now();
    const x = evt?.nativeEvent?.locationX ?? stageWidthRef.current / 2;
    const side: 'left' | 'right' = x < stageWidthRef.current / 2 ? 'left' : 'right';
    const prev = lastTapRef.current;

    if (!isLockedRef.current && prev && now - prev.time < 280 && prev.side === side) {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      lastTapRef.current = null;
      triggerSeek(side === 'left' ? -5 : 5);
      return;
    }

    lastTapRef.current = { time: now, side };
    if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = setTimeout(() => {
      setShowOverlay((v) => !v);
    }, 220);
  };
  const [showOverlay, setShowOverlay] = useState(true);
  const [hudType, setHudType] = useState<'none' | 'volume' | 'brightness'>('none');

  const overlayFade = useRef(new Animated.Value(1)).current;
  const livePulse = useRef(new Animated.Value(1)).current;
  const hudTimerRef = useRef<any>(null);
  const stageWidthRef = useRef(INIT_W);
  const gestureStartRef = useRef<{ side: 'left' | 'right'; val: number } | null>(null);
  const volumeRef = useRef(volume);
  const brightnessRef = useRef(brightness);
  const isLockedRef = useRef(isLocked);
  volumeRef.current = volume;
  brightnessRef.current = brightness;
  isLockedRef.current = isLocked;

  const currentFit = FIT_MODES[fitIdx];
  const currentSpeed = SPEED_OPTIONS[speedIdx];

  useEffect(() => {
    getSavedFavorites().then(setFavorites);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, { toValue: 0.3, duration: 800, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(livePulse, { toValue: 1, duration: 800, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    pulse.start();
    return () => {
      pulse.stop();
      if (Platform.OS !== 'web') {
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      }
    };
  }, [livePulse]);

  useEffect(() => {
    Animated.timing(overlayFade, {
      toValue: showOverlay ? 1 : 0,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [showOverlay, overlayFade]);

  useEffect(() => {
    if (!showOverlay || paused || playerError || isLocked) return;
    const t = setTimeout(() => setShowOverlay(false), 4000);
    return () => clearTimeout(t);
  }, [showOverlay, paused, playerError, isLocked]);

  useEffect(() => {
    if (!fallbackToast) return;
    const t = setTimeout(() => setFallbackToast(''), 3500);
    return () => clearTimeout(t);
  }, [fallbackToast]);

  const showHud = useCallback((kind: 'volume' | 'brightness') => {
    setHudType(kind);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => setHudType('none'), 900);
  }, []);

  // Vertical slide gesture on LEFT side = Brightness, RIGHT side = Volume
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, g) =>
        !isLockedRef.current && Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        const side: 'left' | 'right' = x < stageWidthRef.current / 2 ? 'left' : 'right';
        gestureStartRef.current = {
          side,
          val: side === 'left' ? brightnessRef.current : volumeRef.current,
        };
      },
      onPanResponderMove: (_evt, g) => {
        if (!gestureStartRef.current || isLockedRef.current) return;
        const delta = -g.dy / 160;
        if (gestureStartRef.current.side === 'left') {
          const next = Math.max(0.22, Math.min(1, gestureStartRef.current.val + delta));
          setBrightness(next);
          showHud('brightness');
        } else {
          const next = Math.max(0, Math.min(1, gestureStartRef.current.val + delta));
          setVolume(next);
          setMuted(next <= 0.01);
          showHud('volume');
        }
      },
      onPanResponderRelease: () => {
        gestureStartRef.current = null;
      },
      onPanResponderTerminate: () => {
        gestureStartRef.current = null;
      },
    })
  ).current;

  const streams =
    activeChannel?.urls?.length > 0
      ? activeChannel.urls
      : activeChannel?.url
      ? [activeChannel.url]
      : [];
  const activeVariant = activeChannel?.streams?.[streamIdx];
  const [freshUrlOverride, setFreshUrlOverride] = useState<string | null>(null);
  const metaRefreshAttemptedRef = useRef<Record<string, boolean>>({});
  const rawStreamUrl =
    freshUrlOverride || activeVariant?.url || streams[streamIdx] || activeChannel?.url || '';
  const needsLazyResolve = /\.json(\?|$)|^stalker:/i.test(rawStreamUrl);
  const currentStreamUrl = needsLazyResolve ? '' : rawStreamUrl;
  const activeMetadataUrl = activeVariant?.metadataUrl || activeChannel?.metadataUrl;

  // Lazy-resolve .json (Sony LIV) or stalker:// (MAC create_link) URLs before playback
  useEffect(() => {
    setFreshUrlOverride(null);
    if (!needsLazyResolve || !activeMetadataUrl) return;
    let cancelled = false;
    resolveFreshStreamUrl(activeMetadataUrl).then((fresh) => {
      if (!cancelled && fresh) {
        setFreshUrlOverride(fresh);
        setPlayerError(false);
        setPlayerKey((k) => k + 1);
      } else if (!cancelled) {
        setPlayerError(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeChannel?.id, streamIdx, needsLazyResolve, activeMetadataUrl]);
  const hasMultipleStreams = streams.length > 1;
  const activeIsMpd = Boolean(
    activeVariant?.isMpd ?? (/\.mpd(\?|$)/i.test(currentStreamUrl) || activeChannel?.isMpd)
  );
  const activeDrm = activeVariant?.drm ?? activeChannel?.drm;
  const activeClearKeys = activeVariant?.clearKeys ?? activeChannel?.clearKeys;
  const activeHeaders = activeVariant?.headers ?? activeChannel?.headers;
  const activeCookie = activeVariant?.cookie ?? activeChannel?.cookie;
  const activeUserAgent = activeVariant?.userAgent ?? activeChannel?.userAgent;

  const isFav = favorites.some(
    (c) => c.id === activeChannel?.id && c.url === activeChannel?.url
  );

  const toggleFavorite = async () => {
    if (!activeChannel) return;
    triggerSelection();
    const next = isFav
      ? favorites.filter((c) => !(c.id === activeChannel.id && c.url === activeChannel.url))
      : [activeChannel, ...favorites].slice(0, 60);
    setFavorites(next);
    await saveFavorites(next);
  };

  const toggleFullscreen = async () => {
    triggerLight();
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (Platform.OS !== 'web') {
      try {
        await ScreenOrientation.lockAsync(
          next
            ? ScreenOrientation.OrientationLock.LANDSCAPE
            : ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
      } catch {
        // ignore if unsupported
      }
    }
  };

  const handleStreamError = useCallback(async () => {
    const metaKey = `${activeChannel?.id || ''}-${streamIdx}`;
    if (activeMetadataUrl && !metaRefreshAttemptedRef.current[metaKey]) {
      metaRefreshAttemptedRef.current[metaKey] = true;
      const fresh = await resolveFreshStreamUrl(activeMetadataUrl);
      if (fresh && fresh !== currentStreamUrl) {
        setFreshUrlOverride(fresh);
        setPlayerError(false);
        setPlayerKey((k) => k + 1);
        return;
      }
    }
    if (streamIdx + 1 < streams.length) {
      const nextIdx = streamIdx + 1;
      setFallbackToast(
        `Stream ${streamIdx + 1} unavailable — switching to Stream ${nextIdx + 1}/${streams.length}...`
      );
      setFreshUrlOverride(null);
      setStreamIdx(nextIdx);
      setPlayerError(false);
      setPlayerKey((k) => k + 1);
    } else {
      setFallbackToast('');
      setPlayerError(true);
    }
  }, [activeChannel?.id, activeMetadataUrl, currentStreamUrl, streamIdx, streams.length]);

  const handleRetry = () => {
    triggerLight();
    metaRefreshAttemptedRef.current = {};
    setFreshUrlOverride(null);
    setPaused(false);
    setPlayerError(false);
    setPlayerKey((k) => k + 1);
  };

  const cycleEngine = () => {
    triggerLight();
    const order: PlayerEngine[] = ['auto', 'native', 'hlsjs', 'shaka'];
    const next = order[(order.indexOf(engine) + 1) % order.length];
    setEngine(next);
    setPlayerError(false);
    setPlayerKey((k) => k + 1);
  };

  const switchNextBackup = () => {
    if (!hasMultipleStreams) return;
    triggerLight();
    const nextIdx = (streamIdx + 1) % streams.length;
    setFallbackToast(`Stream ${nextIdx + 1}/${streams.length}`);
    setFreshUrlOverride(null);
    setStreamIdx(nextIdx);
    setPaused(false);
    setPlayerError(false);
    setPlayerKey((k) => k + 1);
  };

  const selectChannel = (ch: LiveChannel) => {
    triggerLight();
    metaRefreshAttemptedRef.current = {};
    setFreshUrlOverride(null);
    setActiveChannel(ch);
    setStreamIdx(0);
    setPaused(false);
    setPlayerError(false);
    setFallbackToast('');
    setPlayerKey((k) => k + 1);
  };

  const activeIdx = channelList.findIndex(
    (c) => c.id === activeChannel?.id && c.url === activeChannel?.url
  );

  const stepChannel = (delta: number) => {
    if (channelList.length <= 1) return;
    const cur = activeIdx === -1 ? 0 : activeIdx;
    const nextIdx = (cur + delta + channelList.length) % channelList.length;
    selectChannel(channelList[nextIdx]);
  };

  const similarChannels = useMemo(() => {
    if (!activeChannel || channelList.length <= 1) return [];
    const activeCat = (activeChannel.category || '').toLowerCase();
    const activeSrc = (activeChannel.source || '').toLowerCase();
    const activeLangs = new Set((activeChannel.languages || []).map((l) => l.toLowerCase()));

    return channelList
      .filter((c) => !(c.id === activeChannel.id && c.url === activeChannel.url))
      .map((c) => {
        let score = 0;
        const cCat = (c.category || '').toLowerCase();
        const cSrc = (c.source || '').toLowerCase();
        if (activeCat && cCat === activeCat) score += 4;
        else if (activeCat && cCat && (cCat.includes(activeCat) || activeCat.includes(cCat))) score += 2;
        if (activeSrc && cSrc === activeSrc) score += 2;
        if (Array.isArray(c.languages) && c.languages.some((l) => activeLangs.has(l.toLowerCase()))) score += 1;
        return { ch: c, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((x) => x.ch);
  }, [activeChannel, channelList]);

  if (!activeChannel) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ThemeText style={{ color: '#FFF' }}>No channel selected.</ThemeText>
      </View>
    );
  }

  const dimOpacity = Math.max(0, Math.min(0.78, 1 - brightness));

  return (
    <View style={[styles.container, { paddingTop: isFullscreen ? 0 : insets.top }]}>
      <StatusBar barStyle="light-content" hidden={isFullscreen} />

      {/* Video Stage — respects Safe Area insets in horizontal/landscape mode */}
      <View
        style={[
          styles.playerWrap,
          isFullscreen && {
            ...styles.playerFullscreen,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingTop: Math.max(insets.top, 0),
            paddingBottom: Math.max(insets.bottom, 0),
          },
        ]}
        onLayout={(e) => {
          stageWidthRef.current = e.nativeEvent.layout.width || INIT_W;
        }}
        {...panResponder.panHandlers}
      >
        {currentStreamUrl ? (
          Platform.OS === 'web' &&
          !activeIsMpd &&
          engine === 'auto' &&
          !/extension=ts|\.ts(\?|$)/i.test(currentStreamUrl) ? (
            <HlsPlayer
              key={`${activeChannel.id}-${streamIdx}-${playerKey}`}
              src={getWebStreamUrl(currentStreamUrl)}
              poster={activeChannel.logo}
              autoPlay
              paused={paused}
              volume={muted ? 0 : volume}
              seekRequest={seekRequest}
              muted={muted}
              contentFit={currentFit.mode}
              isLive
              hasBackup={streamIdx + 1 < streams.length}
              onError={handleStreamError}
            />
          ) : (
            <LiveTvPlayer
              key={`${currentStreamUrl}-${engine}-${playerKey}`}
              src={currentStreamUrl}
              isMpd={activeIsMpd}
              drm={activeDrm}
              clearKeys={activeClearKeys}
              headers={activeHeaders}
              cookie={activeCookie}
              userAgent={activeUserAgent}
              engine={engine}
              autoPlay
              paused={paused}
              volume={muted ? 0 : volume}
              playbackRate={currentSpeed}
              pipRequestId={pipRequestId}
              seekRequest={seekRequest}
              muted={muted}
              contentFit={currentFit.mode}
              showControls={false}
              showLiveBadge={false}
              hasBackup={streamIdx + 1 < streams.length}
              onError={handleStreamError}
            />
          )
        ) : null}

        {/* Brightness Dim Layer */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: `rgba(0,0,0,${dimOpacity.toFixed(2)})` },
          ]}
        />

        {/* Tap Surface: single tap toggles overlay, double tap left/right seeks -5s/+5s like YouTube */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleStageTap}
        />

        {/* Upgraded YouTube Double-Tap Seek Chevron Wave + Liquid Glass Ripple */}
        {doubleTapSide !== 'none' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.doubleTapRipple,
              doubleTapSide === 'left' ? styles.doubleTapLeft : styles.doubleTapRight,
              {
                opacity: rippleAnim,
                transform: [
                  {
                    scale: rippleAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.85, 1.02],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.chevronWaveRow}>
              {[0, 1, 2].map((i) => {
                const start = doubleTapSide === 'right' ? i * 0.2 : (2 - i) * 0.2;
                const opacity = waveAnim.interpolate({
                  inputRange: [0, start, Math.min(start + 0.25, 0.99), 1],
                  outputRange: [0.25, 0.25, 1, 0.3],
                  extrapolate: 'clamp',
                });
                return (
                  <Animated.View key={i} style={{ opacity }}>
                    {doubleTapSide === 'left' ? (
                      <ChevronLeft color="#FFF" size={24} strokeWidth={2.8} />
                    ) : (
                      <ChevronRight color="#FFF" size={24} strokeWidth={2.8} />
                    )}
                  </Animated.View>
                );
              })}
            </View>
            <ThemeText style={styles.doubleTapText}>
              {doubleTapSide === 'left' ? `-${doubleTapTotal}s` : `+${doubleTapTotal}s`}
            </ThemeText>
          </Animated.View>
        )}

        {/* Floating Vertical Slide HUD (Brightness / Volume) */}
        {hudType !== 'none' && (
          <View style={styles.hudBox} pointerEvents="none">
            {hudType === 'brightness' ? (
              <>
                <Sun color="#FFF" size={20} />
                <View style={styles.hudTrack}>
                  <View style={[styles.hudFill, { width: `${Math.round(brightness * 100)}%` }]} />
                </View>
                <ThemeText style={styles.hudText}>{Math.round(brightness * 100)}%</ThemeText>
              </>
            ) : (
              <>
                {muted || volume <= 0 ? (
                  <VolumeX color="#FFF" size={20} />
                ) : (
                  <Volume2 color="#FFF" size={20} />
                )}
                <View style={styles.hudTrack}>
                  <View style={[styles.hudFill, { width: `${Math.round((muted ? 0 : volume) * 100)}%` }]} />
                </View>
                <ThemeText style={styles.hudText}>
                  {Math.round((muted ? 0 : volume) * 100)}%
                </ThemeText>
              </>
            )}
          </View>
        )}

        {/* YouTube-Style Overlay Controls */}
        {!playerError && (
          <Animated.View
            style={[StyleSheet.absoluteFill, { opacity: overlayFade }]}
            pointerEvents={showOverlay ? 'box-none' : 'none'}
          >
            {/* Top Scrim Bar */}
            <LinearGradient
              colors={['rgba(0,0,0,0.78)', 'transparent']}
              style={styles.topOverlayBar}
              pointerEvents="box-none"
            >
              <View style={styles.topLeftGroup}>
                {!isLocked && (
                  <IconBtn
                    style={styles.bareBtn}
                    onPress={() => (isFullscreen ? toggleFullscreen() : safeGoBack(navigation))}
                  >
                    <ChevronLeft color="#FFF" size={24} />
                  </IconBtn>
                )}
                <ThemeText style={styles.overlayTitle} numberOfLines={1}>
                  {activeChannel.name}
                </ThemeText>
              </View>

              <View style={styles.topRightGroup}>
                {!isLocked && (
                  <>
                    {/* Speed Button */}
                    <IconBtn
                      style={styles.bareBtn}
                      onPress={() => {
                        triggerSelection();
                        const next = (speedIdx + 1) % SPEED_OPTIONS.length;
                        setSpeedIdx(next);
                        setFallbackToast(`Speed ${SPEED_OPTIONS[next]}x`);
                      }}
                    >
                      <Gauge color="#FFF" size={18} />
                      <ThemeText style={styles.miniLabel}>{currentSpeed}x</ThemeText>
                    </IconBtn>

                    {/* PiP Button */}
                    <IconBtn
                      style={styles.bareBtn}
                      onPress={() => {
                        triggerLight();
                        setPipRequestId((id) => id + 1);
                      }}
                    >
                      <PictureInPicture2 color="#FFF" size={19} />
                    </IconBtn>
                  </>
                )}

                {/* Lock / Unlock Button */}
                <IconBtn
                  style={styles.bareBtn}
                  onPress={() => {
                    triggerSelection();
                    setIsLocked((l) => !l);
                  }}
                >
                  {isLocked ? (
                    <Lock color={Colors.primary} size={19} />
                  ) : (
                    <Unlock color="#FFF" size={19} />
                  )}
                </IconBtn>
              </View>
            </LinearGradient>

            {/* Center Playback Controls: Prev | Play/Pause | Next (5s seek via YouTube double-tap) */}
            {!isLocked && (
              <View style={styles.centerRow} pointerEvents="box-none">
                <IconBtn
                  style={styles.centerBtn}
                  disabled={channelList.length <= 1}
                  onPress={() => stepChannel(-1)}
                >
                  <SkipBack color="#FFF" size={26} fill="#FFF" />
                </IconBtn>

                <IconBtn
                  style={styles.centerPlayBtn}
                  onPress={() => {
                    triggerLight();
                    setPaused((p) => !p);
                  }}
                >
                  {paused ? (
                    <Play color="#FFF" size={34} fill="#FFF" />
                  ) : (
                    <Pause color="#FFF" size={34} fill="#FFF" />
                  )}
                </IconBtn>

                <IconBtn
                  style={styles.centerBtn}
                  disabled={channelList.length <= 1}
                  onPress={() => stepChannel(1)}
                >
                  <SkipForward color="#FFF" size={26} fill="#FFF" />
                </IconBtn>
              </View>
            )}

            {/* Bottom YouTube-Style Bar (hidden when locked) */}
            {!isLocked && (
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.82)']}
                style={styles.bottomOverlayBar}
                pointerEvents="box-none"
              >
                <View style={styles.bottomLeftGroup}>
                  <Animated.View style={[styles.liveDot, { opacity: livePulse }]} />
                  <ThemeText style={styles.liveLabel}>LIVE</ThemeText>
                  <IconBtn
                    style={[styles.bareBtn, { marginLeft: 8 }]}
                    onPress={() => {
                      triggerLight();
                      setMuted((m) => !m);
                    }}
                  >
                    {muted || volume <= 0 ? (
                      <VolumeX color="#FFF" size={18} />
                    ) : (
                      <Volume2 color="#FFF" size={18} />
                    )}
                  </IconBtn>
                </View>

                <View style={styles.bottomRightGroup}>
                  {hasMultipleStreams && (
                    <IconBtn style={styles.bareBtn} onPress={switchNextBackup}>
                      <Layers color={Colors.primary} size={18} />
                      <ThemeText style={styles.miniLabel}>
                        {streamIdx + 1}/{streams.length}
                      </ThemeText>
                    </IconBtn>
                  )}

                  {/* Display Size Button: Fit / Crop / Stretch */}
                  <IconBtn
                    style={styles.bareBtn}
                    onPress={() => {
                      triggerSelection();
                      const next = (fitIdx + 1) % FIT_MODES.length;
                      setFitIdx(next);
                      setFallbackToast(`Display: ${FIT_MODES[next].label}`);
                    }}
                  >
                    <Scan color="#FFF" size={18} />
                    <ThemeText style={styles.miniLabel}>{currentFit.label}</ThemeText>
                  </IconBtn>

                  {/* Fullscreen Vertical <-> Horizontal Toggle */}
                  <IconBtn style={styles.bareBtn} onPress={toggleFullscreen}>
                    {isFullscreen ? (
                      <Minimize color="#FFF" size={20} />
                    ) : (
                      <Maximize color="#FFF" size={20} />
                    )}
                  </IconBtn>
                </View>
              </LinearGradient>
            )}
          </Animated.View>
        )}

        {/* Thin YouTube-red LIVE rail */}
        <View style={styles.liveRail} pointerEvents="none" />

        {playerError && (
          <LiveTvPlayerError
            channelName={activeChannel.name}
            hasBackup={hasMultipleStreams}
            onRetry={handleRetry}
            onNextBackup={switchNextBackup}
            onSwitchEngine={cycleEngine}
          />
        )}

        {!!fallbackToast && (
          <View style={styles.toast} pointerEvents="none">
            <ThemeText style={styles.toastText}>{fallbackToast}</ThemeText>
          </View>
        )}
      </View>

      {/* Channel Info, Engine Tabs & Similar Channels (Portrait only) */}
      {!isFullscreen && (
        <ScrollView
          style={styles.body}
          contentContainerStyle={{ paddingBottom: insets.bottom + 36 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoRow}>
            <Image
              source={{ uri: activeChannel.logo || fallbackAvatarUrl(activeChannel.name) }}
              style={styles.channelLogo}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <ThemeText style={styles.channelName}>{activeChannel.name}</ThemeText>
              <View style={styles.metaRow}>
                <Radio color={Colors.primary} size={12} />
                <ThemeText style={styles.metaText}>{activeChannel.category}</ThemeText>
                <ThemeText style={styles.metaDot}>•</ThemeText>
                <ThemeText style={styles.metaText}>
                  {activeVariant?.sourceName || activeChannel.sourceName}
                </ThemeText>
                {(activeDrm || activeClearKeys) && (
                  <>
                    <ThemeText style={styles.metaDot}>•</ThemeText>
                    <ShieldCheck color="#C084FC" size={12} />
                    <ThemeText style={[styles.metaText, { color: '#C084FC' }]}>DRM</ThemeText>
                  </>
                )}
              </View>
            </View>
            <IconBtn style={styles.bareBtn} onPress={toggleFavorite}>
              <Star
                color={isFav ? Colors.star : '#AEAEB2'}
                fill={isFav ? Colors.star : 'none'}
                size={22}
              />
            </IconBtn>
          </View>

          {/* Underline Engine Selector */}
          <View style={styles.engineRow}>
            {(['auto', 'native', 'hlsjs', 'shaka'] as PlayerEngine[]).map((eng) => {
              const active = engine === eng;
              const label =
                eng === 'auto' ? 'Auto' : eng === 'native' ? 'Native' : eng === 'hlsjs' ? 'HLS.js' : 'Shaka';
              return (
                <TouchableOpacity
                  key={eng}
                  style={[styles.engineTab, active && styles.engineTabActive]}
                  onPress={() => {
                    triggerSelection();
                    setEngine(eng);
                    setPlayerError(false);
                    setPlayerKey((k) => k + 1);
                  }}
                >
                  <ThemeText style={[styles.engineTabText, active && styles.engineTabTextActive]}>
                    {label}
                  </ThemeText>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Similar Channels (divider-only flat list) */}
          {similarChannels.length > 0 && (
            <View style={styles.upNextSection}>
              <ThemeText style={styles.sectionTitle}>
                Similar {activeChannel.category ? `${activeChannel.category} ` : ''}Channels
              </ThemeText>
              {similarChannels.map((ch) => (
                <TouchableOpacity
                  key={`${ch.id}-${ch.url}`}
                  style={styles.upNextRow}
                  onPress={() => selectChannel(ch)}
                  activeOpacity={0.78}
                >
                  <Image
                    source={{ uri: ch.logo || fallbackAvatarUrl(ch.name) }}
                    style={styles.upNextLogo}
                    resizeMode="contain"
                  />
                  <View style={{ flex: 1 }}>
                    <ThemeText style={styles.upNextName} numberOfLines={1}>
                      {ch.name}
                    </ThemeText>
                    <ThemeText style={styles.upNextMeta} numberOfLines={1}>
                      {ch.sourceName} • {ch.category}
                      {ch.streamCount > 1 ? ` • ${ch.streamCount} streams` : ''}
                    </ThemeText>
                  </View>
                  <ThemeText style={styles.liveChipText}>LIVE</ThemeText>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  playerWrap: {
    width: '100%',
    height: Math.min(INIT_W * 0.5625, 340),
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  playerFullscreen: {
    flex: 1,
    height: '100%',
  },
  topOverlayBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 22,
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  overlayTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  miniLabel: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  headerAbovePlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#000',
  },
  headerLogo: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1C1C1E',
  },
  headerChannelName: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  headerChannelMeta: {
    color: '#8E8E93',
    fontSize: 11,
    marginTop: 1,
  },
  seekMini: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '800',
    marginTop: -2,
    textAlign: 'center',
  },
  chevronWaveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doubleTapRipple: {
    position: 'absolute',
    top: '8%',
    bottom: '8%',
    width: '44%',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  doubleTapLeft: {
    left: 0,
    borderTopRightRadius: 180,
    borderBottomRightRadius: 180,
    borderRightWidth: 1,
  },
  doubleTapRight: {
    right: 0,
    borderTopLeftRadius: 180,
    borderBottomLeftRadius: 180,
    borderLeftWidth: 1,
  },
  doubleTapText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  bareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  centerRow: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
  },
  centerBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPlayBtn: {
    padding: 10,
  },
  bottomOverlayBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 22,
    paddingBottom: 8,
  },
  bottomLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bottomRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF453A',
  },
  liveLabel: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  liveRail: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    backgroundColor: '#FF453A',
  },
  hudBox: {
    position: 'absolute',
    top: '38%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  hudTrack: {
    width: 90,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  hudFill: {
    height: 3,
    backgroundColor: '#FFF',
  },
  hudText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    width: 34,
    textAlign: 'right',
  },
  toast: {
    position: 'absolute',
    top: 48,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.82)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toastText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  channelLogo: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#1C1C1E',
  },
  channelName: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  metaText: {
    color: '#AEAEB2',
    fontSize: 12,
    fontWeight: '600',
  },
  metaDot: {
    color: '#636366',
    fontSize: 12,
  },
  gestureHint: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 8,
  },
  engineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  engineTab: {
    paddingBottom: 5,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  engineTabActive: {
    borderBottomColor: Colors.primary,
  },
  engineTabText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    fontWeight: '700',
  },
  engineTabTextActive: {
    color: '#FFFFFF',
  },
  upNextSection: {
    marginTop: 18,
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  upNextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  upNextLogo: {
    width: 42,
    height: 42,
    borderRadius: 9,
    backgroundColor: '#1C1C1E',
  },
  upNextName: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  upNextMeta: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  liveChipText: {
    color: '#FF453A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});

export default LiveTvPlayerScreen;
