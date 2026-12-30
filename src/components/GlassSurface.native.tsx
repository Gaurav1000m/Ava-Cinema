import React, { createContext, forwardRef, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  DimensionValue,
  LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';

export interface GlassSurfaceProps {
  children?: React.ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  shape?: string;
  refraction?: number;
  depth?: number;
  zoom?: number;
  dispersion?: number;
  frost?: number;
  tint?: string;
  tintOpacity?: number;
  saturation?: number;
  brightness?: number;
  shine?: number;
  lightAngle?: number;
  shadow?: number;
  elasticity?: number;
  interactive?: boolean;
  followPointer?: boolean;
  adaptive?: boolean;
  intro?: boolean;
  introDelay?: number;
  backdrop?: React.RefObject<HTMLElement | null>;
  cutout?: boolean;
  bare?: boolean;
  showFps?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle> | React.CSSProperties;
  onPointerDown?: (event: any) => void;
  [key: string]: any;
}

export interface GlassGroupProps {
  children?: React.ReactNode;
  backdrop?: React.RefObject<HTMLElement | null>;
  merge?: number;
  refraction?: number;
  depth?: number;
  zoom?: number;
  dispersion?: number;
  frost?: number;
  saturation?: number;
  brightness?: number;
  shine?: number;
  lightAngle?: number;
  shadow?: number;
  followPointer?: boolean;
  showFps?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle> | React.CSSProperties;
  [key: string]: any;
}

export interface GlassLensProps {
  children?: React.ReactNode;
  control?: 'tabs' | 'segments' | 'slider' | 'switch';
  value?: number;
  width?: number;
  height?: number;
  inset?: number;
  tint?: string;
  vibrant?: boolean;
  onChange?: (value: number) => void;
}

interface GlassNativeContextValue {
  containerWidth: number;
  containerHeight: number;
  borderRadius: number;
}

const GlassNativeContext = createContext<GlassNativeContextValue>({
  containerWidth: 200,
  containerHeight: 80,
  borderRadius: 28,
});

const resolveSize = (val: number | string | undefined, fallback: number): DimensionValue | undefined => {
  if (val === undefined) return fallback;
  if (typeof val === 'number') return val;
  if (val === 'auto') return undefined;
  if (val.endsWith('%')) return val as `${number}%`;
  const parsed = parseFloat(val);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const resolveTintColor = (tint: string, tintOpacity: number): string => {
  if (tint === 'auto') {
    return `rgba(18, 22, 34, ${Math.min(0.85, Math.max(0.18, tintOpacity * 0.72))})`;
  }
  return tint;
};

export const GlassGroup = forwardRef<React.ComponentRef<typeof View>, GlassGroupProps>(
  ({ children, style, ...rest }, ref) => (
    <View ref={ref} style={style as StyleProp<ViewStyle>} {...rest}>
      {children}
    </View>
  )
);

GlassGroup.displayName = 'GlassGroup';

export const GlassLens: React.FC<GlassLensProps> = ({
  control = 'tabs',
  value = 0,
  width,
  height,
  inset = 4,
  tint = 'auto',
}) => {
  const { containerWidth, containerHeight, borderRadius } = useContext(GlassNativeContext);
  const animX = useRef(new Animated.Value(0)).current;
  const itemWidth = width || Math.max(44, Math.min(110, containerWidth / 3 - inset * 2));
  const itemHeight = height || Math.max(30, containerHeight - inset * 2);

  useEffect(() => {
    const targetX =
      control === 'slider'
        ? Math.max(inset, Math.min(containerWidth - itemWidth - inset, value * (containerWidth - itemWidth)))
        : Math.max(inset, value * itemWidth + inset);

    Animated.spring(animX, {
      toValue: targetX,
      damping: 18,
      stiffness: 240,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  }, [value, control, containerWidth, itemWidth, inset, animX]);

  if (containerWidth <= 0) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.nativeLens,
        {
          width: itemWidth,
          height: itemHeight,
          top: (containerHeight - itemHeight) / 2,
          borderRadius: Math.min(borderRadius, itemHeight / 2),
          backgroundColor: tint === 'auto' ? 'rgba(255, 255, 255, 0.16)' : tint,
          transform: [{ translateX: animX }],
        },
      ]}
    />
  );
};

const GlassSurface = forwardRef<React.ComponentRef<typeof View>, GlassSurfaceProps>(
  (
    {
      children,
      width = 200,
      height = 80,
      borderRadius = 28,
      frost = 10,
      tint = 'auto',
      tintOpacity = 0.7,
      shine = 1,
      shadow = 0.5,
      elasticity = 1,
      interactive = true,
      bare = false,
      style,
      ...rest
    },
    ref
  ) => {
    const [dims, setDims] = useState({
      w: typeof width === 'number' ? width : 200,
      h: typeof height === 'number' ? height : 80,
    });
    const scale = useRef(new Animated.Value(1)).current;

    const handleLayout = (e: LayoutChangeEvent) => {
      const { width: lw, height: lh } = e.nativeEvent.layout;
      if (lw > 0 && lh > 0 && (Math.abs(lw - dims.w) > 0.5 || Math.abs(lh - dims.h) > 0.5)) {
        setDims({ w: lw, h: lh });
      }
    };

    const handleTouchStart = () => {
      if (!interactive || bare || elasticity <= 0) return;
      Animated.spring(scale, {
        toValue: 1 + 0.025 * Math.min(1.5, elasticity),
        damping: 14,
        stiffness: 300,
        useNativeDriver: true,
      }).start();
    };

    const handleTouchEnd = () => {
      if (!interactive || bare || elasticity <= 0) return;
      Animated.spring(scale, {
        toValue: 1,
        damping: 12,
        stiffness: 240,
        useNativeDriver: true,
      }).start();
    };

    const resolvedW = resolveSize(width, 200);
    const resolvedH = resolveSize(height, 80);
    const blurIntensity = Math.min(100, Math.max(8, frost * 4.5));
    const rimAlpha = Math.min(0.45, Math.max(0.12, 0.24 * shine));

    const containerStyle: StyleProp<ViewStyle> = [
      styles.surface,
      {
        width: resolvedW,
        height: resolvedH,
        borderRadius,
        borderColor: bare ? 'transparent' : `rgba(255, 255, 255, ${rimAlpha})`,
        borderWidth: bare ? 0 : StyleSheet.hairlineWidth * 2,
        shadowOpacity: bare ? 0 : Math.min(0.6, 0.38 * shadow),
        transform: [{ scale }],
      },
      style as StyleProp<ViewStyle>,
    ];

    return (
      <Animated.View
        ref={ref as any}
        onLayout={handleLayout}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={containerStyle}
        {...rest}
      >
        {!bare && (
          <BlurView
            intensity={blurIntensity}
            tint="dark"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: resolveTintColor(tint, tintOpacity),
              },
            ]}
          />
        )}
        <GlassNativeContext.Provider
          value={{
            containerWidth: dims.w,
            containerHeight: dims.h,
            borderRadius,
          }}
        >
          <View style={styles.content}>{children}</View>
        </GlassNativeContext.Provider>
      </Animated.View>
    );
  }
);

GlassSurface.displayName = 'GlassSurface';

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 10,
  },
  content: {
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeLens: {
    position: 'absolute',
    left: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    zIndex: 0,
  },
});

export default GlassSurface;
