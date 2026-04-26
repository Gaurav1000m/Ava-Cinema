import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../constants/theme';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.7] });

  return (
    <Animated.View
      style={[
        styles.bone,
        { width: width as any, height, borderRadius, opacity },
        style,
      ]}
    />
  );
};

/** Skeleton card for horizontal movie lists */
export const MovieCardSkeleton = ({ style }: { style?: ViewStyle }) => (
  <View style={[skeletonStyles.card, style]}>
    <Skeleton width={140} height={200} borderRadius={14} />
    <Skeleton width={100} height={12} style={{ marginTop: 8 }} />
    <Skeleton width={60}  height={10} style={{ marginTop: 4 }} />
  </View>
);

/** Skeleton row for vertical movie lists */
export const MovieRowSkeleton = () => (
  <View style={skeletonStyles.row}>
    <Skeleton width={82} height={112} borderRadius={10} />
    <View style={{ flex: 1, gap: 8 }}>
      <Skeleton width="60%" height={14} />
      <Skeleton width="40%" height={11} />
      <Skeleton width="80%" height={11} />
      <Skeleton width="50%" height={11} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  bone: { backgroundColor: Colors.card },
});

const skeletonStyles = StyleSheet.create({
  card: { width: 140, marginRight: 14 },
  row: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    marginBottom: 12,
    padding: 10,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});

export default Skeleton;
