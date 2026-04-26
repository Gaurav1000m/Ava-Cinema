import React from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  ActivityIndicator, 
  Dimensions,
  Platform,
  StatusBar
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Play, Star as StarIcon, Plus, Share2, Flame, Info, ChevronDown } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useNowPlaying } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
import { TMDBMovie } from '../types/tmdb';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  useAnimatedScrollHandler,
  Extrapolate
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const SpotlightItem = ({ item, index, scrollY }: { item: TMDBMovie; index: number; scrollY: any }) => {
  const navigation = useNavigation<any>();

  const rStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * height, index * height, (index + 1) * height];
    const scale = interpolate(scrollY.value, inputRange, [0.9, 1, 0.9], Extrapolate.CLAMP);
    const opacity = interpolate(scrollY.value, inputRange, [0.5, 1, 0.5], Extrapolate.CLAMP);
    
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const rImageStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * height, index * height, (index + 1) * height];
    const translateY = interpolate(scrollY.value, inputRange, [-height * 0.2, 0, height * 0.2], Extrapolate.CLAMP);
    
    return {
      transform: [{ translateY }],
    };
  });

  const navigateToDetail = () => {
    navigation.navigate('MovieDetail', {
      movie: {
        id: item.id,
        title: item.title,
        year: releaseYear(item.release_date),
        duration: 'N/A',
        rating: formatRating(item.vote_average),
        genre: 'Movie',
        synopsis: item.overview,
        posterPath: item.poster_path,
        backdropPath: item.backdrop_path,
      },
    });
  };

  return (
    <View style={styles.spotlightItem}>
      <Animated.View style={[StyleSheet.absoluteFill, rImageStyle]}>
        <Image 
          source={{ uri: backdropUrl(item.backdrop_path) || posterUrl(item.poster_path) }} 
          style={styles.fullBackdrop} 
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.5)', Colors.bg]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View style={[styles.contentOverlay, rStyle]}>
        <View style={styles.topInfo}>
          <View style={styles.badgeRow}>
            <View style={styles.hotBadge}>
              <Flame color="#FF453A" size={14} fill="#FF453A" />
              <ThemeText style={styles.hotBadgeText}>HOT NOW</ThemeText>
            </View>
            <View style={styles.ratingBadge}>
              <StarIcon color="#FFD700" size={14} fill="#FFD700" />
              <ThemeText style={styles.ratingBadgeText}>{formatRating(item.vote_average)}</ThemeText>
            </View>
          </View>
          
          <ThemeText style={styles.movieTitleSpotlight}>{item.title}</ThemeText>
          <ThemeText style={styles.movieOverviewSpotlight} numberOfLines={3}>
            {item.overview}
          </ThemeText>
        </View>

        <View style={styles.actionSection}>
          <TouchableOpacity 
            style={styles.letsGoBtn} 
            onPress={navigateToDetail}
            activeOpacity={0.8}
          >
            <ThemeText style={styles.letsGoText}>Let's Go</ThemeText>
            <View style={styles.letsGoIconCircle}>
              <Play color={Colors.primary} size={20} fill={Colors.primary} />
            </View>
          </TouchableOpacity>

          <View style={styles.scrollIndicator}>
            <ThemeText style={styles.scrollText}>Swipe up for more</ThemeText>
            <ChevronDown color="rgba(255,255,255,0.4)" size={20} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const NewReleasesScreen = () => {
  const { data, loading } = useNowPlaying();
  const scrollY = useSharedValue(0);
  const insets = useSafeAreaInsets();

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <View style={[styles.absoluteHeader, { top: insets.top + 10 }]}>
        <ThemeText style={styles.screenHeaderTitle}>Newly Launched</ThemeText>
        <View style={styles.liveIndicator}>
          <View style={styles.liveDot} />
          <ThemeText style={styles.liveText}>TRENDING</ThemeText>
        </View>
      </View>

      <Animated.FlatList
        data={data?.results?.slice(0, 15)}
        renderItem={({ item, index }) => <SpotlightItem item={item} index={index} scrollY={scrollY} />}
        keyExtractor={(item) => item.id.toString()}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
        snapToInterval={height}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spotlightItem: {
    width: width,
    height: height,
    justifyContent: 'flex-end',
  },
  fullBackdrop: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  contentOverlay: {
    paddingHorizontal: 25,
    paddingBottom: Platform.OS === 'ios' ? 140 : 120,
    width: '100%',
  },
  absoluteHeader: {
    position: 'absolute',
    left: 25,
    right: 25,
    zIndex: 100,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  screenHeaderTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -1,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.3)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginRight: 6,
  },
  liveText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  topInfo: {
    marginBottom: 30,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 15,
  },
  hotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 69, 58, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  hotBadgeText: {
    color: '#FF453A',
    fontSize: 11,
    fontWeight: '800',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  ratingBadgeText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '800',
  },
  movieTitleSpotlight: {
    color: '#FFF',
    fontSize: 42,
    fontWeight: '900',
    lineHeight: 48,
    marginBottom: 15,
    letterSpacing: -1.5,
  },
  movieOverviewSpotlight: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  actionSection: {
    gap: 25,
  },
  letsGoBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    height: 64,
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  letsGoText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  letsGoIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollIndicator: {
    alignItems: 'center',
    gap: 5,
    opacity: 0.6,
  },
  scrollText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default NewReleasesScreen;
