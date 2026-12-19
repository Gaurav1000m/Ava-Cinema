import React, { memo, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
  ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Mail } from 'lucide-react-native';
import ThemeText from './ThemeText';

const { width } = Dimensions.get('window');

export interface ProfileCardProps {
  avatarUrl?: string | ImageSourcePropType;
  iconUrl?: string | ImageSourcePropType;
  miniAvatarUrl?: string | ImageSourcePropType;
  name?: string;
  title?: string;
  handle?: string;
  status?: string;
  statusColor?: string;
  contactText?: string;
  showUserInfo?: boolean;
  onContactClick?: () => void;
  theme?: 'dark' | 'light';
  backdropColor?: string;
  radius?: number;
  holo?: number;
  glare?: number;
  enableTilt?: boolean;
  tiltStrength?: number;
  parallax?: number;
  enableMobileTilt?: boolean;
  mobileTiltSensitivity?: number;
  intro?: boolean;
  className?: string;
}

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

const toImageSource = (src?: string | ImageSourcePropType): ImageSourcePropType | undefined => {
  if (!src) return undefined;
  if (typeof src === 'string') return { uri: src };
  return src;
};

const ProfileCard: React.FC<ProfileCardProps> = ({
  avatarUrl = '',
  miniAvatarUrl,
  name = 'Javi A. Torres',
  title = 'Software Engineer',
  handle = 'javicodes',
  status = 'Online',
  statusColor = '#22c55e',
  contactText = 'Contact',
  showUserInfo = true,
  onContactClick,
  theme = 'dark',
  backdropColor,
  radius = 16,
  holo = 0.8,
  glare = 0.5,
  enableTilt = true,
  tiltStrength = 12,
  parallax = 8,
  intro = true,
}) => {
  const isLight = theme === 'light';
  const cardWidth = Math.min(width - 48, 340);

  const tiltX = useRef(new Animated.Value(0)).current;
  const tiltY = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(intro ? 0.8 : 0.25)).current;

  useEffect(() => {
    if (!intro) return;
    tiltX.setValue(0.6);
    tiltY.setValue(-0.5);
    Animated.parallel([
      Animated.spring(tiltX, {
        toValue: 0,
        damping: 12,
        stiffness: 65,
        useNativeDriver: true,
      }),
      Animated.spring(tiltY, {
        toValue: 0,
        damping: 12,
        stiffness: 65,
        useNativeDriver: true,
      }),
      Animated.timing(shimmer, {
        toValue: 0.28,
        duration: 1300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [intro, tiltX, tiltY, shimmer]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => enableTilt,
      onMoveShouldSetPanResponder: () => enableTilt,
      onPanResponderGrant: () => {
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gs) => {
        if (!enableTilt) return;
        const nx = clamp(gs.dx / (cardWidth * 0.5), -1, 1);
        const ny = clamp(gs.dy / (cardWidth * 0.6), -1, 1);
        tiltX.setValue(nx);
        tiltY.setValue(ny);
      },
      onPanResponderRelease: () => {
        Animated.parallel([
          Animated.spring(tiltX, {
            toValue: 0,
            damping: 14,
            stiffness: 120,
            useNativeDriver: true,
          }),
          Animated.spring(tiltY, {
            toValue: 0,
            damping: 14,
            stiffness: 120,
            useNativeDriver: true,
          }),
          Animated.timing(shimmer, {
            toValue: 0.28,
            duration: 420,
            useNativeDriver: true,
          }),
        ]).start();
      },
      onPanResponderTerminate: () => {
        Animated.parallel([
          Animated.spring(tiltX, { toValue: 0, useNativeDriver: true }),
          Animated.spring(tiltY, { toValue: 0, useNativeDriver: true }),
          Animated.timing(shimmer, { toValue: 0.28, duration: 300, useNativeDriver: true }),
        ]).start();
      },
    })
  ).current;

  const rotateX = tiltY.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${tiltStrength}deg`, `${tiltStrength}deg`],
  });
  const rotateY = tiltX.interpolate({
    inputRange: [-1, 1],
    outputRange: [`${tiltStrength}deg`, `-${tiltStrength}deg`],
  });
  const shiftX = tiltX.interpolate({
    inputRange: [-1, 1],
    outputRange: [-parallax, parallax],
  });
  const shiftY = tiltY.interpolate({
    inputRange: [-1, 1],
    outputRange: [-parallax, parallax],
  });
  const holoOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [holo * 0.14, holo * 0.44],
  });
  const glareOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0, glare * 0.35],
  });

  const avatarSrc = toImageSource(avatarUrl);
  const miniSrc = toImageSource(miniAvatarUrl);

  const frameBg = isLight ? 'rgba(240, 240, 243, 0.92)' : 'rgba(38, 35, 46, 0.84)';
  const frameEdge = isLight ? 'rgba(24, 24, 27, 0.1)' : 'rgba(255, 255, 255, 0.12)';
  const tileBg = backdropColor || (isLight ? '#F6F6F8' : '#27242F');
  const inkColor = isLight ? '#27272A' : '#F4F4F5';
  const mutedColor = isLight ? 'rgba(39, 39, 42, 0.65)' : 'rgba(244, 244, 245, 0.65)';
  const btnBg = isLight ? '#FFFFFF' : '#322F3C';
  const btnBorder = isLight ? 'rgba(24, 24, 27, 0.1)' : 'rgba(255, 255, 255, 0.14)';

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.cardRoot,
        {
          width: cardWidth,
          transform: [
            { perspective: 1000 },
            { rotateX },
            { rotateY },
          ],
        },
      ]}
    >
      <BlurView
        intensity={45}
        tint={isLight ? 'light' : 'dark'}
        style={[
          styles.cardBody,
          {
            borderRadius: radius + 10,
            backgroundColor: frameBg,
            borderColor: frameEdge,
          },
        ]}
      >
        {/* Portrait Tile */}
        <View style={[styles.tile, { borderRadius: radius, backgroundColor: tileBg }]}>
          {avatarSrc && (
            <Animated.Image
              source={avatarSrc}
              style={[
                styles.photo,
                {
                  top: -parallax,
                  left: -parallax,
                  right: -parallax,
                  bottom: -parallax,
                  transform: [{ translateX: shiftX }, { translateY: shiftY }],
                },
              ]}
              resizeMode="cover"
            />
          )}

          {/* Holographic Rainbow Foil Overlay */}
          {holo > 0 && (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: holoOpacity }]}>
              <LinearGradient
                colors={[
                  'rgba(255, 117, 117, 0.55)',
                  'rgba(255, 232, 97, 0.45)',
                  'rgba(105, 255, 148, 0.45)',
                  'rgba(133, 255, 247, 0.55)',
                  'rgba(122, 162, 255, 0.55)',
                  'rgba(199, 133, 255, 0.55)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}

          {/* Glare Highlight */}
          {glare > 0 && (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: glareOpacity }]}>
              <LinearGradient
                colors={['rgba(255,255,255,0.65)', 'rgba(255,255,255,0.12)', 'transparent']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 0.9 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}

          {/* Bottom Scrim + Name & Title */}
          {(name || title) && (
            <>
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.72)']}
                locations={[0.42, 0.7, 1]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.infoOverlay}>
                {!!name && <ThemeText style={styles.nameText}>{name}</ThemeText>}
                {!!title && <ThemeText style={styles.titleText}>{title}</ThemeText>}
              </View>
            </>
          )}

          {/* Inner Tile Rim */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: radius,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.14)',
              },
            ]}
          />
        </View>

        {/* Footer with Handle, Status & Contact Button */}
        {showUserInfo && (
          <View style={styles.footer}>
            {miniSrc && (
              <View style={[styles.miniAvatarWrap, { borderColor: btnBorder }]}>
                <Image source={miniSrc} style={styles.miniAvatarImg} resizeMode="cover" />
              </View>
            )}
            <View style={styles.metaCol}>
              {!!handle && (
                <ThemeText style={[styles.handleText, { color: inkColor }]} numberOfLines={1}>
                  @{handle}
                </ThemeText>
              )}
              {!!status && (
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                  <ThemeText style={[styles.statusText, { color: mutedColor }]} numberOfLines={1}>
                    {status}
                  </ThemeText>
                </View>
              )}
            </View>
            {!!contactText && (
              <TouchableOpacity
                style={[styles.contactBtn, { backgroundColor: btnBg, borderColor: btnBorder, borderRadius: radius * 0.75 }]}
                onPress={onContactClick}
                activeOpacity={0.82}
              >
                <Mail color={inkColor} size={15} strokeWidth={2} />
                <ThemeText style={[styles.contactBtnText, { color: inkColor }]}>{contactText}</ThemeText>
              </TouchableOpacity>
            )}
          </View>
        )}
      </BlurView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardRoot: {
    alignSelf: 'center',
  },
  cardBody: {
    padding: 10,
    gap: 10,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.65,
    shadowRadius: 28,
    elevation: 20,
  },
  tile: {
    width: '100%',
    aspectRatio: 4 / 5,
    overflow: 'hidden',
    position: 'relative',
  },
  photo: {
    position: 'absolute',
    width: '106%',
    height: '106%',
  },
  infoOverlay: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 16,
  },
  nameText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  titleText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 13.5,
    fontWeight: '500',
    marginTop: 3,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 6,
  },
  miniAvatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
  },
  miniAvatarImg: {
    width: '100%',
    height: '100%',
  },
  metaCol: {
    flex: 1,
    gap: 2,
  },
  handleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  contactBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

export default memo(ProfileCard);
