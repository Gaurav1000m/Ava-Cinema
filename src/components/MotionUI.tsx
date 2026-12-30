import React, { useEffect, useRef, useState } from 'react';
import {
  TouchableOpacity,
  View,
  Animated as RNAnimated,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { Colors } from '../constants/theme';
import { triggerSelection } from '../utils/haptics';
import ThemeText from './ThemeText';

interface SquashToggleProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  activeOpacity?: number;
}

/**
 * Toggle button with spring squash-and-stretch micro-interaction on tap.
 */
export const SquashToggle: React.FC<SquashToggleProps> = ({
  children,
  onPress,
  style,
  activeOpacity = 0.88,
}) => {
  const scaleX = useRef(new RNAnimated.Value(1)).current;
  const scaleY = useRef(new RNAnimated.Value(1)).current;

  const handlePressIn = () => {
    RNAnimated.parallel([
      RNAnimated.spring(scaleX, { toValue: 1.09, damping: 12, stiffness: 320, useNativeDriver: true }),
      RNAnimated.spring(scaleY, { toValue: 0.88, damping: 12, stiffness: 320, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    RNAnimated.parallel([
      RNAnimated.spring(scaleX, { toValue: 1, damping: 10, stiffness: 260, useNativeDriver: true }),
      RNAnimated.spring(scaleY, { toValue: 1, damping: 10, stiffness: 260, useNativeDriver: true }),
    ]).start();
  };

  return (
    <RNAnimated.View style={{ transform: [{ scaleX }, { scaleY }] }}>
      <TouchableOpacity
        style={style}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={activeOpacity}
      >
        {children}
      </TouchableOpacity>
    </RNAnimated.View>
  );
};

export interface GlidingTabOption<T extends string> {
  id: T;
  label: string;
  Icon?: React.ComponentType<{ size?: number; color?: string }>;
}

interface GlidingTabBarProps<T extends string> {
  tabs: GlidingTabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  containerStyle?: StyleProp<ViewStyle>;
  compact?: boolean;
  variant?: 'default' | 'liquidGlass';
  fullWidth?: boolean;
}

/**
 * Gliding tab switcher with an animated pill indicator that glides smoothly
 * between tabs and applies toggle squash feedback.
 */
export function GlidingTabBar<T extends string>({
  tabs,
  activeId,
  onChange,
  containerStyle,
  compact = false,
  variant = 'default',
  fullWidth = false,
}: GlidingTabBarProps<T>) {
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const glideX = useSharedValue(0);
  const glideW = useSharedValue(compact ? 56 : 80);
  const gliderOpacity = useSharedValue(0);
  const hasInit = useRef(false);
  const isGlass = variant === 'liquidGlass';

  useEffect(() => {
    const target = layouts[activeId];
    if (!target) return;
    if (!hasInit.current) {
      glideX.value = target.x;
      glideW.value = target.width;
      gliderOpacity.value = 1;
      hasInit.current = true;
      return;
    }
    const timingConfig = {
      duration: 175,
      easing: Easing.out(Easing.cubic),
    };
    glideX.value = withTiming(target.x, timingConfig);
    glideW.value = withTiming(target.width, timingConfig);
    gliderOpacity.value = 1;
  }, [activeId, layouts, glideX, glideW, gliderOpacity]);

  const gliderAnimStyle = useAnimatedStyle(() => ({
    opacity: gliderOpacity.value,
    width: glideW.value,
    transform: [{ translateX: glideX.value }],
  }));

  const innerContent = (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glider,
          compact && styles.gliderCompact,
          isGlass && styles.gliderGlass,
          gliderAnimStyle,
        ]}
      />

      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeId === id;
        return (
          <View
            key={id}
            style={fullWidth ? { flex: 1 } : undefined}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              setLayouts((prev) => {
                const cur = prev[id];
                if (cur && Math.abs(cur.x - x) < 1 && Math.abs(cur.width - width) < 1) return prev;
                return { ...prev, [id]: { x, width } };
              });
            }}
          >
            <TouchableOpacity
              style={[
                styles.tabBtn,
                compact && styles.tabBtnCompact,
                fullWidth && { justifyContent: 'center', paddingHorizontal: 10 },
              ]}
              activeOpacity={0.78}
              onPress={() => {
                triggerSelection();
                onChange(id);
              }}
            >
              {Icon && (
                <Icon
                  size={compact ? 12 : 15}
                  color={isActive ? '#FFF' : 'rgba(255,255,255,0.65)'}
                />
              )}
              <ThemeText
                numberOfLines={1}
                style={[
                  styles.tabText,
                  compact && styles.tabTextCompact,
                  isActive && styles.tabTextActive,
                ]}
              >
                {label}
              </ThemeText>
            </TouchableOpacity>
          </View>
        );
      })}
    </>
  );

  if (isGlass) {
    return (
      <View style={[styles.glassOuter, fullWidth && { width: '100%', alignSelf: 'stretch' }, containerStyle]}>
        <BlurView
          intensity={55}
          tint="dark"
          style={[styles.track, compact && styles.trackCompact, styles.trackGlass, fullWidth && { width: '100%' }]}
        >
          {innerContent}
        </BlurView>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.track,
        compact && styles.trackCompact,
        fullWidth && { width: '100%', alignSelf: 'stretch' },
        containerStyle,
      ]}
    >
      {innerContent}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'center',
  },
  trackCompact: {
    padding: 3,
    borderRadius: 999,
  },
  glassOuter: {
    borderRadius: 999,
    overflow: 'hidden',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  trackGlass: {
    backgroundColor: 'rgba(14, 18, 28, 0.55)',
    borderColor: 'rgba(255,255,255,0.22)',
  },
  glider: {
    position: 'absolute',
    left: 0,
    top: 5,
    bottom: 5,
    borderRadius: 999,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.42,
    shadowRadius: 8,
    elevation: 5,
  },
  gliderCompact: {
    top: 3,
    bottom: 3,
    borderRadius: 999,
  },
  gliderGlass: {
    backgroundColor: 'rgba(0, 122, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 1,
  },
  tabBtnCompact: {
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  tabText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tabTextCompact: {
    fontSize: 12,
  },
  tabTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
});
