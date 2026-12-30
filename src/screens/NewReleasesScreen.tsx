import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
  StatusBar,
  Platform,
} from 'react-native';
import ThemeText from '../components/ThemeText';
import ErrorState from '../components/ErrorState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Play,
  Star as StarIcon,
  Flame,
  ChevronDown,
  Info,
  Calendar,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useHomeData, useNowPlaying } from '../hooks/useTMDB';
import { GlidingTabBar } from '../components/MotionUI';
import { posterUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
import { TMDBMovie } from '../types/tmdb';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { triggerLight } from '../utils/haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  useAnimatedScrollHandler,
  Extrapolation,
  SharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const SpotlightItem = ({
  item,
  index,
  scrollY,
  width,
  height,
  bottomPadding,
}: {
  item: TMDBMovie;
  index: number;
  scrollY: SharedValue<number>;
  width: number;
  height: number;
  bottomPadding: number;
}) => {
  const navigation = useNavigation<any>();

  const rStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * height, index * height, (index + 1) * height];
    const scale = interpolate(scrollY.value, inputRange, [0.95, 1, 0.95], Extrapolation.CLAMP);
    const opacity = interpolate(scrollY.value, inputRange, [0.55, 1, 0.55], Extrapolation.CLAMP);

    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const rImageStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * height, index * height, (index + 1) * height];
    const translateY = interpolate(scrollY.value, inputRange, [-height * 0.05, 0, height * 0.05], Extrapolation.CLAMP);

    return {
      transform: [{ translateY }],
    };
  });

  const displayTitle = item.title || (item as any).name || 'Untitled';
  const isTv = item.media_type === 'tv';
  const moviePayload = {
    id: item.id,
    title: displayTitle,
    year: releaseYear(item.release_date || (item as any).first_air_date),
    duration: 'N/A',
    rating: formatRating(item.vote_average),
    genre: isTv ? 'TV Series' : 'Movie',
    mediaType: (isTv ? 'tv' : 'movie') as 'tv' | 'movie',
    synopsis: item.overview,
    posterPath: item.poster_path,
    backdropPath: item.backdrop_path,
  };

  const navigateToDetail = () => {
    triggerLight();
    navigation.navigate('MovieDetail', { movie: moviePayload });
  };

  const navigateToWatch = () => {
    triggerLight();
    navigation.navigate('WatchMovie', {
      movieId: item.id,
      mediaType: moviePayload.mediaType,
      movie: moviePayload,
    });
  };

  return (
    <View style={[styles.spotlightItem, { width, height }]}>
      <Animated.View style={[styles.posterParallaxWrap, { top: -height * 0.06, bottom: -height * 0.06 }, rImageStyle]}>
        <Image
          source={{ uri: item.poster_path ? posterUrl(item.poster_path, 'w780') : backdropUrl(item.backdrop_path) }}
          style={styles.fullBackdrop}
        />
      </Animated.View>
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.88)', '#000000']}
        locations={[0, 0.35, 0.72, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <Animated.View style={[styles.contentOverlay, { paddingBottom: bottomPadding }, rStyle]}>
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
            <View style={styles.yearBadge}>
              <Calendar color="rgba(255,255,255,0.75)" size={13} />
              <ThemeText style={styles.yearBadgeText}>
                {releaseYear(item.release_date || (item as any).first_air_date)}
              </ThemeText>
            </View>
          </View>

          <ThemeText
            style={styles.movieTitleSpotlight}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {displayTitle}
          </ThemeText>
          <ThemeText style={styles.movieOverviewSpotlight} numberOfLines={3}>
            {item.overview || 'Tap Watch Now to stream or explore full cast, IMDb & OMDb details.'}
          </ThemeText>
        </View>

        <View style={styles.actionSection}>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.watchBtn}
              onPress={navigateToWatch}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[Colors.primary, '#0056B3']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.watchBtnGradient}
              >
                <ThemeText style={styles.watchBtnText}>Watch Now</ThemeText>
                <View style={styles.playCircle}>
                  <Play color={Colors.primary} size={18} fill={Colors.primary} />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.infoCircleBtn}
              onPress={navigateToDetail}
              activeOpacity={0.85}
            >
              <BlurView intensity={45} tint="dark" style={styles.infoCircleBlur}>
                <Info color="#FFF" size={22} />
              </BlurView>
            </TouchableOpacity>
          </View>

          <View style={styles.scrollIndicator}>
            <ThemeText style={styles.scrollText}>Swipe up for more</ThemeText>
            <ChevronDown color="rgba(255,255,255,0.45)" size={18} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const NewReleasesScreen = () => {
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [spotlightType, setSpotlightType] = useState<'movies' | 'tv' | 'anime'>('movies');
  const nowPlaying = useNowPlaying();
  const { tvTrending, animeTV } = useHomeData(spotlightType);
  const scrollY = useSharedValue(0);
  const insets = useSafeAreaInsets();
  const listRef = useRef<any>(null);
  const feedOpacity = useSharedValue(1);
  const feedTranslateY = useSharedValue(0);

  const handleSpotlightChange = useCallback(
    (next: 'movies' | 'tv' | 'anime') => {
      if (next === spotlightType) return;
      setSpotlightType(next);
      scrollY.value = 0;

      feedOpacity.value = 0.45;
      feedTranslateY.value = 8;
      feedOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      feedTranslateY.value = withTiming(0, { duration: 190, easing: Easing.out(Easing.cubic) });
    },
    [spotlightType, scrollY, feedOpacity, feedTranslateY]
  );

  const feedAnimStyle = useAnimatedStyle(() => ({
    flex: 1,
    opacity: feedOpacity.value,
    transform: [{ translateY: feedTranslateY.value }],
  }));

  const activeFeed = spotlightType === 'tv' ? tvTrending : spotlightType === 'anime' ? animeTV : nowPlaying;
  const { data, loading, error, refetch } = activeFeed;

  const items = (data?.results ?? [])
    .filter((m) => Boolean(m.poster_path || m.backdrop_path))
    .slice(0, 15);
  const canGoBack = navigation.canGoBack();
  const bottomPadding = insets.bottom + (canGoBack ? 36 : 118);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const renderItem = useCallback(
    ({ item, index }: { item: TMDBMovie; index: number }) => (
      <SpotlightItem
        item={item}
        index={index}
        scrollY={scrollY}
        width={width}
        height={height}
        bottomPadding={bottomPadding}
      />
    ),
    [scrollY, width, height, bottomPadding]
  );

  const keyExtractor = useCallback((item: TMDBMovie) => String(item.id), []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.absoluteHeader, { top: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <ThemeText style={styles.screenHeaderTitle}>Spotlight</ThemeText>
        </View>
        <GlidingTabBar
          compact
          variant="liquidGlass"
          tabs={[
            { id: 'movies', label: 'Movies' },
            { id: 'tv', label: 'TV' },
            { id: 'anime', label: 'Anime' },
          ]}
          activeId={spotlightType}
          onChange={handleSpotlightChange}
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error || items.length === 0 ? (
        <ErrorState
          message={error || 'Unable to load Spotlight releases right now.'}
          onRetry={refetch}
        />
      ) : (
        <Animated.View style={feedAnimStyle}>
          <Animated.FlatList
            ref={listRef}
            key={spotlightType}
            data={items}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            scrollEnabled={true}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            decelerationRate={Platform.OS === 'ios' ? 0.92 : 0.85}
            disableIntervalMomentum={true}
            snapToInterval={height}
            snapToAlignment="start"
            getItemLayout={(_, index) => ({
              length: height,
              offset: height * index,
              index,
            })}
          />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spotlightItem: {
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  posterParallaxWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  fullBackdrop: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  contentOverlay: {
    paddingHorizontal: 22,
    width: '100%',
  },
  absoluteHeader: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  backCircleBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  screenHeaderTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.6,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.primary,
    marginRight: 7,
  },
  liveText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  topInfo: {
    marginBottom: 22,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  hotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 69, 58, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.35)',
  },
  hotBadgeText: {
    color: '#FF453A',
    fontSize: 11,
    fontWeight: '800',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 215, 0, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.35)',
  },
  ratingBadgeText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '800',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  yearBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  movieTitleSpotlight: {
    color: '#FFF',
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 40,
    marginBottom: 10,
    letterSpacing: -1,
  },
  movieOverviewSpotlight: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },
  actionSection: {
    gap: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  watchBtn: {
    flex: 1,
    height: 58,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  watchBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 22,
    paddingRight: 10,
  },
  watchBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  playCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoCircleBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: 'hidden',
  },
  infoCircleBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  scrollIndicator: {
    alignItems: 'center',
    gap: 2,
    opacity: 0.65,
  },
  scrollText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '600',
  },
  errorText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginHorizontal: 32,
    marginBottom: 18,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  retryText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

export default NewReleasesScreen;
