import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Dimensions,
  Platform,
  RefreshControl,
} from 'react-native';
import { triggerLight, triggerSelection } from '../utils/haptics';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Film, Tv, Flame } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useHomeData } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating } from '../services/tmdb';
import { getAnimeHomeBundle } from '../services/anime';
import { hdplayItemToNavMovie, HDPlay4uItem } from '../services/hdplay4u';
import { TMDBMovie } from '../types/tmdb';
import { MovieCardSkeleton } from '../components/Skeleton';
import TelegramJoinModal, { TelegramIcon } from '../components/TelegramJoinModal';
import { useAuth } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import HeroSlider from '../components/HeroSlider';
import { GlidingTabBar } from '../components/MotionUI';
import Svg, { Text as SvgText, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming, Easing, FadeIn, FadeOut } from 'react-native-reanimated';
import { useLanguage } from '../context/LanguageContext';

const { width, height } = Dimensions.get('window');

// Create animated components properly
const AnimatedImage = Animated.createAnimatedComponent(Image);

const RankNumber = ({ number }: { number: number }) => (
  <View style={styles.rankContainer} pointerEvents="none">
    <Svg height="126" width={number >= 10 ? '132' : '96'}>
      <Defs>
        <SvgLinearGradient id={`rankGrad-${number}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <Stop offset="55%" stopColor="#7CC4FF" stopOpacity="0.95" />
          <Stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.9" />
        </SvgLinearGradient>
      </Defs>
      {/* Outer gradient stroke behind */}
      <SvgText
        fill="none"
        stroke={`url(#rankGrad-${number})`}
        strokeWidth="5.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        fontSize="106"
        fontWeight="900"
        x="4"
        y="102"
      >
        {number}
      </SvgText>
      {/* Solid dark fill on top masks any inner glyph stroke intersections */}
      <SvgText
        fill="#05070C"
        stroke="none"
        fontSize="106"
        fontWeight="900"
        x="4"
        y="102"
      >
        {number}
      </SvgText>
    </Svg>
  </View>
);

const MovieCard = ({ item, onSelect }: any) => {
  const scale = useSharedValue(1);
  const img = posterUrl(item.poster_path || item.backdrop_path);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => (scale.value = withSpring(0.96));
  const onPressOut = () => (scale.value = withSpring(1));

  return (
    <TouchableOpacity 
      onPress={() => {
        triggerLight();
        onSelect(item);
      }} 
      activeOpacity={1}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={[styles.movieCard, animatedStyle as any]}>
        <View style={styles.movieImageWrapper}>
          <Image source={{ uri: img }} style={styles.movieImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.9)']}
            style={styles.cardGradient}
          />
          <View style={styles.ratingBadge}>
            <ThemeText style={styles.ratingText}>⭐ {formatRating(item.vote_average)}</ThemeText>
          </View>
        </View>
        <ThemeText style={styles.movieTitle} numberOfLines={1}>{item.title}</ThemeText>
        <ThemeText style={styles.movieDate}>{releaseYear(item.release_date)}</ThemeText>
      </Animated.View>
    </TouchableOpacity>
  );
};

const HDPlayCard = ({ item, onSelect }: { item: HDPlay4uItem; onSelect: (item: HDPlay4uItem) => void }) => {
  const scale = useSharedValue(1);
  const img = posterUrl(item.image || item.backdrop);
  const rawRating = item.rating ? parseFloat(String(item.rating)) : 0;
  const displayRating = rawRating > 5 ? (rawRating / 2).toFixed(1) : rawRating > 0 ? rawRating.toFixed(1) : 'HD';

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => (scale.value = withSpring(0.96));
  const onPressOut = () => (scale.value = withSpring(1));

  return (
    <TouchableOpacity
      onPress={() => {
        triggerLight();
        onSelect(item);
      }}
      activeOpacity={1}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={[styles.movieCard, animatedStyle as any]}>
        <View style={styles.movieImageWrapper}>
          <Image source={{ uri: img }} style={styles.movieImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.9)']}
            style={styles.cardGradient}
          />
          <View style={styles.ratingBadge}>
            <ThemeText style={styles.ratingText}>⭐ {displayRating}</ThemeText>
          </View>
        </View>
        <ThemeText style={styles.movieTitle} numberOfLines={1}>{item.title}</ThemeText>
        <ThemeText style={styles.movieDate}>
          {item.release_year || (item.languages?.slice(0, 2).join(' · ') || 'Cinema')}
        </ThemeText>
      </Animated.View>
    </TouchableOpacity>
  );
};

const HDPlayRow = ({
  title,
  items,
  loading,
  onSelect,
  onSeeAll,
}: {
  title: string;
  items: HDPlay4uItem[];
  loading: boolean;
  onSelect: (item: HDPlay4uItem) => void;
  onSeeAll: () => void;
}) => {
  const { t } = useLanguage();

  if (loading) {
    return (
      <View style={{ marginBottom: 24 }}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <ThemeText style={styles.sectionTitle}>{title}</ThemeText>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {[1, 2, 3].map((i) => <MovieCardSkeleton key={i} />)}
        </ScrollView>
      </View>
    );
  }

  if (!items || items.length === 0) return null;

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ marginBottom: 24 }}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <ThemeText style={styles.sectionTitle}>{title}</ThemeText>
        </View>
        <TouchableOpacity style={styles.seeAllBtn} onPress={onSeeAll}>
          <ThemeText style={styles.seeAll}>{t('seeAll')} {'>'}</ThemeText>
        </TouchableOpacity>
      </View>
      <FlatList
        data={items.slice(0, 15)}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, idx) => item.link || `${item.title}-${idx}`}
        contentContainerStyle={styles.horizontalList}
        renderItem={({ item }) => <HDPlayCard item={item} onSelect={onSelect} />}
      />
    </Animated.View>
  );
};

const MovieRow = ({ title, data, loading, onSelect, genreId, sectionMediaType }: any) => {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const movies = data?.results?.slice(0, 10) ?? [];
  
  const handleSeeAll = () => {
    navigation.navigate('MostPopular', { genre: title, genreId, sectionMediaType });
  };

  if (loading) {
    return (
      <Animated.View exiting={FadeOut.duration(180)} style={{ marginBottom: 24 }}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <ThemeText style={styles.sectionTitle}>{title}</ThemeText>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {[1, 2, 3].map(i => <MovieCardSkeleton key={i} />)}
        </ScrollView>
      </Animated.View>
    );
  }

  if (movies.length === 0) return null;

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ marginBottom: 24 }}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <ThemeText style={styles.sectionTitle}>{title}</ThemeText>
        </View>
        <TouchableOpacity style={styles.seeAllBtn} onPress={handleSeeAll}>
          <ThemeText style={styles.seeAll}>{t('seeAll')} {'>'}</ThemeText>
        </TouchableOpacity>
      </View>
      <FlatList
        data={movies}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.horizontalList}
        renderItem={({ item }) => <MovieCard item={item} onSelect={onSelect} />}
      />
    </Animated.View>
  );
};

const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<'movies' | 'tv' | 'anime'>('movies');
  const {
    trending, popular, topRated, upcoming, bollywood, action, comedy, drama, horror,
    hdplayLatest, hdplayMovies, hdplayFilters,
    tvTrending, tvPopular, tvIndian, tvAction, tvSciFi, tvDrama, tvComedy, tvCrime, tvMystery, tvFamily, tvDocumentary,
    animeTV, animeMovies, animeAction, animeFantasy, animeComedy,
    refresh
  } = useHomeData(activeSection);
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [telegramModalVisible, setTelegramModalVisible] = useState(false);
  const [extraAnimeLoading, setExtraAnimeLoading] = useState(false);
  const [extraAnimeFeeds, setExtraAnimeFeeds] = useState<{
    trendingAniList: any;
    topMal: any;
    romance: any;
    mystery: any;
    supernatural: any;
  }>({
    trendingAniList: null,
    topMal: null,
    romance: null,
    mystery: null,
    supernatural: null,
  });

  React.useEffect(() => {
    if (extraAnimeFeeds.trendingAniList) return;
    let active = true;
    const delay = activeSection === 'anime' ? 0 : 1100;
    const timer = setTimeout(() => {
      if (activeSection === 'anime') {
        setExtraAnimeLoading(true);
      }
      getAnimeHomeBundle()
        .then((bundle) => {
          if (!active) return;
          setExtraAnimeFeeds(bundle);
        })
        .finally(() => {
          if (active) setExtraAnimeLoading(false);
        });
    }, delay);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeSection, extraAnimeFeeds.trendingAniList]);
  const pullStretch = useSharedValue(1);
  const sectionOpacity = useSharedValue(1);
  const sectionTranslateY = useSharedValue(0);
  const sectionScale = useSharedValue(1);

  const handleSectionChange = useCallback(
    (next: 'movies' | 'tv' | 'anime') => {
      if (next === activeSection) return;
      setActiveSection(next);
      sectionOpacity.value = 0.45;
      sectionTranslateY.value = 8;
      sectionScale.value = 0.992;
      sectionOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      sectionTranslateY.value = withTiming(0, { duration: 190, easing: Easing.out(Easing.cubic) });
      sectionScale.value = withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) });
    },
    [activeSection, sectionOpacity, sectionTranslateY, sectionScale]
  );

  const sectionAnimStyle = useAnimatedStyle(() => ({
    opacity: sectionOpacity.value,
    transform: [
      { translateY: sectionTranslateY.value },
      { scale: sectionScale.value },
    ],
  }));

  const elasticHeroStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pullStretch.value }],
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    triggerSelection();
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const carouselMovies = trending.data?.results?.filter(m => m.poster_path || m.backdrop_path).slice(0, 20) ?? [];
  const carouselTVRaw = [
    ...(tvIndian.data?.results ?? []),
    ...(tvTrending.data?.results ?? []),
  ].filter((m) => m.poster_path || m.backdrop_path);
  const seenTvIds = new Set<string>();
  const carouselTV = carouselTVRaw
    .filter((item) => {
      const key = String(item.id);
      if (seenTvIds.has(key)) return false;
      seenTvIds.add(key);
      return true;
    })
    .slice(0, 20);
  const carouselAnimeRaw = [
    ...(extraAnimeFeeds.trendingAniList?.results ?? []),
    ...(extraAnimeFeeds.topMal?.results ?? []),
    ...(animeTV.data?.results ?? []),
  ].filter((m) => m.poster_path || m.backdrop_path);
  const seenAnimeTitles = new Set<string>();
  const carouselAnime = carouselAnimeRaw
    .filter((item) => {
      const key = String(item.title || '').toLowerCase().trim();
      if (!key || seenAnimeTitles.has(key)) return false;
      seenAnimeTitles.add(key);
      return true;
    })
    .slice(0, 20);
  const activeCarouselData =
    activeSection === 'tv' ? carouselTV : activeSection === 'anime' ? carouselAnime : carouselMovies;
  const activeCarouselLoading =
    activeSection === 'tv'
      ? tvTrending.loading
      : activeSection === 'anime'
      ? animeTV.loading && carouselAnime.length === 0
      : trending.loading;
  const trendingMovies = trending.data?.results?.slice(0, 10) ?? [];

  const handleIndexChange = useCallback((index: number) => {
    // Backdrop logic removed as requested
  }, []);

  const navigateToDetail = (movie: any) => {
    const isAniList = Boolean(movie.isAniListOnly || movie.media_type === 'anime');
    const isTv = movie.media_type === 'tv';
    const isAnimeMovieItem = Boolean(
      movie.format === 'MOVIE' ||
        (!isAniList && !isTv && Array.isArray(movie.genre_ids) && movie.genre_ids.includes(16))
    );
    const isAnimeAny = isAniList || isAnimeMovieItem;
    navigation.navigate('MovieDetail', {
      movie: {
        id: movie.id,
        title: movie.title,
        year: releaseYear(movie.release_date),
        duration: 'N/A',
        rating: formatRating(movie.vote_average),
        genre: isAnimeMovieItem ? 'Anime Movie' : isAnimeAny ? 'Anime' : isTv ? 'TV Series' : 'Movie',
        mediaType: isAnimeAny ? 'anime' : isTv ? 'tv' : 'movie',
        isAnimeMovie: isAnimeMovieItem,
        isAniListOnly: Boolean(movie.isAniListOnly),
        anilistId: movie.anilistId || null,
        malId: movie.malId || null,
        episodes: movie.episodes || null,
        format: movie.format || null,
        synopsis: movie.overview,
        posterPath: movie.poster_path,
        backdropPath: movie.backdrop_path,
      },
    });
  };

  const navigateToHDPlayDetail = (item: HDPlay4uItem) => {
    navigation.navigate('MovieDetail', {
      movie: hdplayItemToNavMovie(item),
    });
  };

  const hdLatestItems = (hdplayLatest.data?.sections?.[0]?.items ?? []).filter(
    (item) => item.type !== 'series' && !item.link?.includes('/series/')
  );
  const hdMovieItems = (hdplayMovies.data?.sections?.[0]?.items ?? []).filter(
    (item) => item.type !== 'series' && !item.link?.includes('/series/')
  );
  const industries = hdplayFilters.data?.industries ?? [];
  const languages = hdplayFilters.data?.languages?.slice(0, 8) ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.backdropContainer}>
        <LinearGradient
          colors={['rgba(0,0,0,0.85)', '#000000']}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 100 }}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y < 0) {
            pullStretch.value = Math.min(1.06, 1 + Math.abs(y) / 600);
          } else if (pullStretch.value !== 1) {
            pullStretch.value = withSpring(1, { damping: 14, stiffness: 180 });
          }
        }}
        onScrollEndDrag={() => {
          pullStretch.value = withSpring(1, { damping: 14, stiffness: 180 });
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* In-Page Home Header (scrolls naturally inside Home page) */}
        <View style={[styles.fixedHeaderBar, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerContent}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />

            <View style={styles.headerIcons}>
              <TouchableOpacity
                style={styles.telegramBareBtn}
                activeOpacity={0.75}
                onPress={() => {
                  triggerLight();
                  setTelegramModalVisible(true);
                }}
                accessibilityLabel="Join Telegram Channels"
              >
                <TelegramIcon size={25} bare />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconButton}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('Search')}
              >
                <Search color="#FFF" size={20} strokeWidth={2.1} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerAvatarBtn}
                activeOpacity={0.78}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
              >
                <Image
                  source={user?.photoURL ? { uri: user.photoURL } : { uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80' }}
                  style={styles.headerAvatarImg}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Simple Section Divider Slider (Movies / TV Shows / Anime) */}
        <View style={styles.sectionPillsWrap}>
          <GlidingTabBar
            tabs={[
              { id: 'movies', label: t('movies'), Icon: Film },
              { id: 'tv', label: t('tvShows'), Icon: Tv },
              { id: 'anime', label: t('anime'), Icon: Flame },
            ]}
            activeId={activeSection}
            onChange={handleSectionChange}
          />
        </View>

        <Animated.View style={sectionAnimStyle}>
        <Animated.View style={[styles.carouselContainer, elasticHeroStyle]}>
          {activeCarouselLoading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 50 }} />
          ) : (
            <HeroSlider 
              key={activeSection}
              data={activeCarouselData} 
              onSelect={navigateToDetail} 
              onIndexChange={handleIndexChange}
            />
          )}
        </Animated.View>

        {/* Industry & Language Quick Filter Pills (Movies) */}
        {activeSection === 'movies' && (industries.length > 0 || languages.length > 0) && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillsRow}
          >
            <TouchableOpacity
              style={[styles.filterPill, styles.filterPillActive]}
              onPress={() => navigation.navigate('MostPopular', { genre: 'Latest Movies', hdplay4uCategory: 'latest' })}
            >
              <ThemeText style={styles.filterPillTextActive}>Latest Movies</ThemeText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => navigation.navigate('MostPopular', { genre: 'All Movies', hdplay4uCategory: 'movies' })}
            >
              <ThemeText style={styles.filterPillText}>Movies</ThemeText>
            </TouchableOpacity>
            {industries.map((ind) => (
              <TouchableOpacity
                key={`ind-${ind.slug}`}
                style={styles.filterPill}
                onPress={() =>
                  navigation.navigate('MostPopular', {
                    genre: ind.name,
                    hdplay4uFilter: { kind: 'industry', slug: ind.slug, name: ind.name },
                  })
                }
              >
                <ThemeText style={styles.filterPillText}>{ind.name}</ThemeText>
              </TouchableOpacity>
            ))}
            {languages.map((lang) => (
              <TouchableOpacity
                key={`lang-${lang.slug}`}
                style={styles.filterPill}
                onPress={() =>
                  navigation.navigate('MostPopular', {
                    genre: `${lang.name} Movies`,
                    hdplay4uFilter: { kind: 'lang', slug: lang.slug, name: lang.name },
                  })
                }
              >
                <ThemeText style={styles.filterPillText}>{lang.name}</ThemeText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {activeSection === 'movies' && (
          <>
            {/* Latest Streamable Movies */}
            <HDPlayRow
              title="Now Streaming"
              items={hdLatestItems}
              loading={hdplayLatest.loading}
              onSelect={navigateToHDPlayDetail}
              onSeeAll={() => navigation.navigate('MostPopular', { genre: 'Latest Movies', hdplay4uCategory: 'latest' })}
            />

            {/* Featured Movies */}
            <HDPlayRow
              title="Featured Movies"
              items={hdMovieItems}
              loading={hdplayMovies.loading}
              onSelect={navigateToHDPlayDetail}
              onSeeAll={() => navigation.navigate('MostPopular', { genre: 'All Movies', hdplay4uCategory: 'movies' })}
            />

            <View style={styles.sectionHeader}>
              <ThemeText style={styles.sectionTitle}>{t('trending')}</ThemeText>
              <TouchableOpacity style={styles.seeAllBtn} onPress={() => navigation.navigate('MostPopular', { genre: 'Trending' })}>
                <ThemeText style={styles.seeAll}>{t('seeAll')} {'>'}</ThemeText>
              </TouchableOpacity>
            </View>

            {trending.loading ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
                {[1, 2, 3].map(i => <MovieCardSkeleton key={i} />)}
              </ScrollView>
            ) : (
              <FlatList
                data={trendingMovies}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item, index }) => (
                  <TouchableOpacity style={styles.trendingCard} onPress={() => navigateToDetail(item)} activeOpacity={0.9}>
                    <View style={styles.imageWrapper}>
                      <Image source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }} style={styles.trendingImage} />
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.6)']}
                        style={styles.trendingGradient}
                      />
                    </View>
                    <RankNumber number={index + 1} />
                    <View style={styles.trendingInfoRow}>
                      <ThemeText style={styles.trendingTitle} numberOfLines={1}>{item.title}</ThemeText>
                      <View style={styles.trendingRatingContainer}>
                         <ThemeText style={styles.trendingRating}>⭐ {formatRating(item.vote_average)}</ThemeText>
                      </View>
                    </View>
                    <ThemeText style={styles.trendingDate}>{releaseYear(item.release_date)}</ThemeText>
                  </TouchableOpacity>
                )}
              />
            )}

            <MovieRow title={t('popularMovies')} data={popular.data} loading={popular.loading} onSelect={navigateToDetail} />
            <MovieRow title={t('topRated')} data={topRated.data} loading={topRated.loading} onSelect={navigateToDetail} />
            <MovieRow title={t('bollywood')} data={bollywood.data} loading={bollywood.loading} onSelect={navigateToDetail} />
            <MovieRow title={t('action')} data={action.data} loading={action.loading} onSelect={navigateToDetail} genreId={28} />
            <MovieRow title={t('comedy')} data={comedy.data} loading={comedy.loading} onSelect={navigateToDetail} genreId={35} />
            <MovieRow title={t('drama')} data={drama.data} loading={drama.loading} onSelect={navigateToDetail} genreId={18} />
            <MovieRow title={t('horror')} data={horror.data} loading={horror.loading} onSelect={navigateToDetail} genreId={27} />
          </>
        )}

        {/* TV Shows Section Sliders */}
        {activeSection === 'tv' && (
          <>
            <MovieRow title="Trending TV Shows" data={tvTrending.data} loading={tvTrending.loading} onSelect={navigateToDetail} sectionMediaType="tv" />
            <MovieRow title="Indian TV Shows" data={tvIndian.data} loading={tvIndian.loading} onSelect={navigateToDetail} sectionMediaType="tv" />
            <MovieRow title="Popular TV Shows" data={tvPopular.data} loading={tvPopular.loading} onSelect={navigateToDetail} sectionMediaType="tv" />
            <MovieRow title="Action & Adventure Series" data={tvAction.data} loading={tvAction.loading} onSelect={navigateToDetail} genreId={10759} sectionMediaType="tv" />
            <MovieRow title="Sci-Fi & Fantasy Series" data={tvSciFi.data} loading={tvSciFi.loading} onSelect={navigateToDetail} genreId={10765} sectionMediaType="tv" />
            <MovieRow title="Crime & Thriller Series" data={tvCrime.data} loading={tvCrime.loading} onSelect={navigateToDetail} genreId={80} sectionMediaType="tv" />
            <MovieRow title="Mystery Series" data={tvMystery.data} loading={tvMystery.loading} onSelect={navigateToDetail} genreId={9648} sectionMediaType="tv" />
            <MovieRow title="Drama Series" data={tvDrama.data} loading={tvDrama.loading} onSelect={navigateToDetail} genreId={18} sectionMediaType="tv" />
            <MovieRow title="Comedy Series" data={tvComedy.data} loading={tvComedy.loading} onSelect={navigateToDetail} genreId={35} sectionMediaType="tv" />
            <MovieRow title="Family & Kids Series" data={tvFamily.data} loading={tvFamily.loading} onSelect={navigateToDetail} genreId={10751} sectionMediaType="tv" />
            <MovieRow title="Documentary Series" data={tvDocumentary.data} loading={tvDocumentary.loading} onSelect={navigateToDetail} genreId={99} sectionMediaType="tv" />
          </>
        )}

        {/* Anime Section Sliders */}
        {activeSection === 'anime' && (
          <>
            <MovieRow
              title="Trending Anime"
              data={extraAnimeFeeds.trendingAniList?.results?.length ? extraAnimeFeeds.trendingAniList : animeTV.data}
              loading={extraAnimeLoading && animeTV.loading}
              onSelect={navigateToDetail}
              sectionMediaType="anime"
            />
            <MovieRow
              title="Top Rated Anime"
              data={extraAnimeFeeds.topMal?.results?.length ? extraAnimeFeeds.topMal : animeAction.data}
              loading={extraAnimeLoading && animeAction.loading}
              onSelect={navigateToDetail}
              sectionMediaType="anime"
            />
            <MovieRow title="Popular Anime Series" data={animeTV.data} loading={animeTV.loading} onSelect={navigateToDetail} genreId={16} sectionMediaType="anime" />
            <MovieRow title="Anime Movies" data={animeMovies.data} loading={animeMovies.loading} onSelect={navigateToDetail} genreId={16} sectionMediaType="movie" />
            <MovieRow title="Action & Adventure Anime" data={animeAction.data} loading={animeAction.loading} onSelect={navigateToDetail} genreId={10759} sectionMediaType="anime" />
            <MovieRow title="Sci-Fi & Fantasy Anime" data={animeFantasy.data} loading={animeFantasy.loading} onSelect={navigateToDetail} genreId={10765} sectionMediaType="anime" />
            <MovieRow title="Romance Anime" data={extraAnimeFeeds.romance} loading={extraAnimeLoading} onSelect={navigateToDetail} sectionMediaType="anime" />
            <MovieRow title="Mystery & Psychological Anime" data={extraAnimeFeeds.mystery} loading={extraAnimeLoading} onSelect={navigateToDetail} sectionMediaType="anime" />
            <MovieRow title="Supernatural Anime" data={extraAnimeFeeds.supernatural} loading={extraAnimeLoading} onSelect={navigateToDetail} sectionMediaType="anime" />
            <MovieRow title="Comedy Anime" data={animeComedy.data} loading={animeComedy.loading} onSelect={navigateToDetail} genreId={35} sectionMediaType="anime" />
          </>
        )}
        </Animated.View>
      </ScrollView>

      <TelegramJoinModal
        visible={telegramModalVisible}
        onClose={() => setTelegramModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  fixedHeaderBar: {
    width: '100%',
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  telegramBareBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselContainer: { 
    marginTop: 15, 
    marginBottom: 10 
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    marginBottom: 16, paddingHorizontal: 16
  },
  sectionTitleContainer: { flexDirection: 'row', alignItems: 'center' },
  redBar: {
    width: 3.5, height: 20, backgroundColor: Colors.primary, borderRadius: 2, marginRight: 10,
  },
  sectionTitle: { 
    color: '#FFF', 
    fontSize: 22, 
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  seeAllBtn: { padding: 4 },
  seeAll: { color: '#828282', fontSize: 14, fontWeight: '500' },
  horizontalList: { paddingBottom: 4, paddingHorizontal: 16 },
  trendingCard: { width: 160, marginRight: 30, position: 'relative', marginBottom: 20 },
  imageWrapper: {
    width: 150, height: 220, marginLeft: 10, marginBottom: 12,
    borderRadius: 18, overflow: 'hidden', backgroundColor: '#1A1A1A',
  },
  trendingImage: { width: '100%', height: '100%' },
  trendingGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '30%' },
  rankContainer: { position: 'absolute', bottom: 20, left: -15, zIndex: 20 },
  movieCard: { width: 140, marginRight: 18 },
  movieImageWrapper: {
    width: 140, height: 200, borderRadius: 22, overflow: 'hidden',
    backgroundColor: '#1A1A1A', marginBottom: 10, position: 'relative',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  movieImage: { width: '100%', height: '100%' },
  cardGradient: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '60%' },
  ratingBadge: {
    position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12,
    borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  ratingText: { color: '#FFD700', fontSize: 11, fontWeight: '900' },
  movieTitle: { color: '#FFF', fontSize: 15, fontWeight: '700', marginBottom: 4, marginLeft: 4 },
  movieDate: { color: '#828282', fontSize: 12, marginLeft: 4 },
  noImage: {
    backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center',
    borderRadius: 22,
  },
  trendingInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, paddingLeft: 12 },
  trendingTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', flex: 1, marginRight: 8 },
  trendingRatingContainer: { backgroundColor: 'rgba(255, 215, 0, 0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  trendingRating: { color: '#FFD700', fontSize: 13, fontWeight: '900' },
  trendingDate: { color: '#828282', fontSize: 12, paddingLeft: 12 },
  backdropContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
    gap: 10,
  },
  section: {
    marginTop: 20,
    marginBottom: 10,
  },
  filterPillsRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  filterPillActive: {
    backgroundColor: 'rgba(0,122,255,0.78)',
    borderColor: 'rgba(140,200,255,0.68)',
  },
  filterPillText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionSwitcherRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10,
  },
  sectionSwitchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  sectionSwitchPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sectionSwitchText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13.5,
    fontWeight: '700',
  },
  sectionSwitchTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  headerLogo: {
    width: 106,
    height: 38,
  },
  headerAvatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  headerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  sectionPillsWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
});

export default HomeScreen;
