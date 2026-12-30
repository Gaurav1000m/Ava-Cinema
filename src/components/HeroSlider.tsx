import React, { useCallback, useState, useEffect } from 'react';
import { View, StyleSheet, Image, Dimensions, TouchableOpacity, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Carousel } from 'react-native-reanimated-carousel';
import { TMDBMovie } from '../types/tmdb';
import { posterUrl } from '../services/tmdb';
import ThemeText from './ThemeText';
import { LinearGradient } from 'expo-linear-gradient';
import { interpolate, Extrapolation } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const carouselWidth = Math.min(width, 900);
const cardWidth = Math.min(width * 0.72, 300);
const cardHeight = cardWidth * 1.48;

interface Props {
  data: TMDBMovie[];
  onSelect: (movie: TMDBMovie) => void;
  onIndexChange?: (index: number) => void;
}

const HeroSlider = ({ data, onSelect, onIndexChange }: Props) => {
  const itemWidth = cardWidth;
  const itemHeight = cardHeight;
  const [autoplay, setAutoplay] = useState(true);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('ava_autoplay')
        .then((val) => {
          if (val !== null) setAutoplay(val === 'true');
        })
        .catch(() => {});
    }, [])
  );

  const customAnimation = useCallback((value: number) => {
    'worklet';
    
    const scale = interpolate(
      value,
      [-1, 0, 1],
      [0.88, 1, 0.88],
      Extrapolation.CLAMP
    );

    const translateX = interpolate(
      value,
      [-1, 0, 1],
      [-cardWidth * 0.95, 0, cardWidth * 0.95],
      Extrapolation.CLAMP
    );

    const rotateY = interpolate(
      value,
      [-1, 0, 1],
      [28, 0, -28],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      value,
      [-1.5, -1, 0, 1, 1.5],
      [0, 0.9, 1, 0.9, 0],
      Extrapolation.CLAMP
    );

    return {
      transform: [
        { perspective: 1000 },
        { translateX },
        { scale },
        { rotateY: `${rotateY}deg` },
      ],
      zIndex: interpolate(value, [-1, 0, 1], [1, 10, 1]),
      opacity,
    } as any;
  }, []);

  if (!data || data.length === 0) return null;

  return (
    <View style={styles.container}>
      <Carousel
        loop={true}
        itemSize={carouselWidth}
        data={data}
        autoplay={autoplay}
        autoplayInterval={4000}
        onSnapToItem={onIndexChange}
        itemAnimation={customAnimation}
        style={{
          width: carouselWidth,
          height: itemHeight + 40,
          justifyContent: 'center',
          alignItems: 'center',
        }}
        renderItem={({ item }) => {
          const img = posterUrl(item.poster_path || item.backdrop_path, 'w780');
          return (
            <TouchableOpacity 
              onPress={() => onSelect(item)} 
              activeOpacity={1}
              style={styles.cardContainer}
            >
              <View style={styles.cardShadow}>
                <View style={styles.cardContent}>
                  {img ? (
                    <Image 
                      source={{ uri: img }} 
                      style={styles.image} 
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.image, styles.noImage]}>
                      <ThemeText style={{ fontSize: 40 }}>🎬</ThemeText>
                    </View>
                  )}
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.4)']}
                    style={styles.gradient}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 0,
    paddingBottom: 20,
    alignItems: 'center',
    overflow: 'visible',
  },
  cardContainer: {
    width: carouselWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
  },
  cardShadow: {
    width: cardWidth,
    height: cardHeight,
    borderRadius: 32,
    backgroundColor: '#1A1A1A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 25,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
  },
  cardContent: {
    flex: 1,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noImage: {
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '40%',
  },
});

export default HeroSlider;
