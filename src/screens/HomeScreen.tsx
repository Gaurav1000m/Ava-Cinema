import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Image, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Dimensions, Platform, RefreshControl } from 'react-native';
import { triggerLight, triggerSelection } from '../utils/haptics';
import ThemeText from '../components/ThemeText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Bell, X, Grid } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useHomeData } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
import { hdplayItemToNavMovie, HDPlay4uItem } from '../services/hdplay4u';
import { TMDBMovie } from '../types/tmdb';
import { MovieCardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import HeroSlider from '../components/HeroSlider';
import Svg, { Text as SvgText } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { TextInput } from 'react-native';
import { useLanguage } from '../context/LanguageContext';

const { width, height } = Dimensions.get('window');

// Create animated components properly
const AnimatedImage = Animated.createAnimatedComponent(Image);

const RankNumber = ({ number }: { number: number }) => (
  <View style={styles.rankContainer}>
    <Svg height="120" width="100">
      <SvgText
        fill="black"
        stroke="white"
        strokeWidth="2"
        fontSize="110"
        fontWeight="bold"
        x="0"
        y="100"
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
            <View style={styles.redBar} />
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
    <View style={{ marginBottom: 24 }}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <View style={styles.redBar} />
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
    </View>
  );
};

const MovieRow = ({ title, data, loading, onSelect, genreId }: any) => {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const movies = data?.results?.slice(0, 10) ?? [];
  
  const handleSeeAll = () => {
    navigation.navigate('MostPopular', { genre: title, genreId });
  };

  if (loading) {
    return (
      <View style={{ marginBottom: 24 }}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.redBar} />
            <ThemeText style={styles.sectionTitle}>{title}</ThemeText>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {[1, 2, 3].map(i => <MovieCardSkeleton key={i} />)}
        </ScrollView>
      </View>
    );
  }

  if (movies.length === 0) return null;

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <View style={styles.redBar} />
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
    </View>
  );
};

const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const {
    trending, popular, topRated, upcoming, bollywood, action, comedy, drama, horror,
    hdplayLatest, hdplayMovies, hdplayFilters, refresh
  } = useHomeData();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    triggerSelection();
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const carouselMovies = trending.data?.results?.filter(m => m.poster_path || m.backdrop_path).slice(0, 20) ?? [];
  const trendingMovies = trending.data?.results?.slice(0, 10) ?? [];

  const handleIndexChange = useCallback((index: number) => {
    // Backdrop logic removed as requested
  }, []);

  const navigateToDetail = (movie: TMDBMovie) => {
    navigation.navigate('MovieDetail', {
      movie: {
        id: movie.id,
        title: movie.title,
        year: releaseYear(movie.release_date),
        duration: 'N/A',
        rating: formatRating(movie.vote_average),
        genre: 'Movie',
        mediaType: 'movie',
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

      <BlurView intensity={Platform.OS === 'ios' ? 70 : 90} tint="dark" style={[styles.stickyHeader, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.profileContainer}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
          >
            <Image 
              source={user?.photoURL ? { uri: user.photoURL } : { uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80' }} 
              style={styles.avatar} 
            />
            <View key={user?.updatedAt || 'static'}>
              <ThemeText style={styles.greeting}>{t('hi')} {user?.displayName || 'Ava Guest'}</ThemeText>
              <ThemeText style={styles.subGreeting}>{t('enjoyYourMovie')}</ThemeText>
            </View>
          </TouchableOpacity>
          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('Search')}>
              <Search color="#FFF" size={24} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={{ height: insets.top + 70 }} /> 
        
        <View style={styles.carouselContainer}>
          {trending.loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 50 }} />
          ) : (
            <HeroSlider 
              data={carouselMovies} 
              onSelect={navigateToDetail} 
              onIndexChange={handleIndexChange}
            />
          )}
        </View>

        {/* Industry & Language Quick Filter Pills */}
        {(industries.length > 0 || languages.length > 0) && (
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
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  greeting: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subGreeting: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '500',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  notificationDot: {
    position: 'absolute', top: '30%', left: '46%', width: 2.5, height: 7,
    borderRadius: 1.5, backgroundColor: '#FF3B30',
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
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
});

export default HomeScreen;
