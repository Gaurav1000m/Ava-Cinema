import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator, 
  Dimensions,
  Platform
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, TrendingUp, Star as StarIcon, Award, Grid, List, Filter } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { usePopular, useTopRated, useTrending, useByGenre, useBollywood, useHDPlayHome, useHDPlayLatest, useHDPlayMovies, useHomeData } from '../hooks/useTMDB';
import { getAnimeHomeBundle } from '../services/anime';
import { safeGoBack } from '../utils/navigation';
import { posterUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
import { hdplayItemToNavMovie, HDPlay4uItem } from '../services/hdplay4u';
import { TMDBMovie } from '../types/tmdb';
import { MovieRowSkeleton } from '../components/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, { FadeInDown } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 2;
const GRID_ITEM_WIDTH = (width - 50) / COLUMN_COUNT;

const TABS = [
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'top_rated', label: 'Top Rated', icon: Award },
  { id: 'popular', label: 'Popular', icon: StarIcon },
];

const MostPopularScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { genre, genreId, hdplay4uCategory, hdplay4uFilter, sectionMediaType } = route.params || {};
  
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [isGrid, setIsGrid] = useState(true);

  const isTvSection = sectionMediaType === 'tv';
  const isAnimeSection = sectionMediaType === 'anime';
  const homeSectionArg: 'movies' | 'tv' | 'anime' = isAnimeSection ? 'anime' : isTvSection ? 'tv' : 'movies';

  const trending  = useTrending();
  const topRated  = useTopRated();
  const popular   = usePopular();
  const byGenre   = useByGenre(genreId || 0);
  const bollywood = useBollywood();
  const {
    tvTrending, tvPopular, tvIndian, tvAction, tvSciFi, tvDrama, tvComedy, tvCrime, tvMystery, tvFamily, tvDocumentary,
    animeTV, animeAction, animeFantasy, animeComedy,
  } = useHomeData(homeSectionArg);

  const [aniListBundle, setAniListBundle] = useState<any>(null);
  const [aniListLoading, setAniListLoading] = useState(false);

  const isAniListGenre = isAnimeSection && !genreId;
  React.useEffect(() => {
    if (!isAniListGenre || aniListBundle) return;
    let active = true;
    setAniListLoading(true);
    getAnimeHomeBundle()
      .then((b) => {
        if (active) setAniListBundle(b);
      })
      .finally(() => {
        if (active) setAniListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAniListGenre, aniListBundle]);

  const hdLatest = useHDPlayLatest();
  const hdMovies = useHDPlayMovies();
  const hdFiltered = useHDPlayHome(
    hdplay4uFilter
      ? { [hdplay4uFilter.kind]: hdplay4uFilter.slug }
      : {}
  );

  const isHDPlayMode = !!hdplay4uCategory || !!hdplay4uFilter;
  const isBollywood = genre === 'Bollywood';
  const isGenreMode = !!genreId || isBollywood || isHDPlayMode || isTvSection || isAnimeSection;

  const currentHDPlay = hdplay4uFilter
    ? hdFiltered
    : hdplay4uCategory === 'latest'
      ? hdLatest
      : hdplay4uCategory === 'movies'
        ? hdMovies
        : hdLatest;

  const tvGenreFeed =
    genreId === 10759 ? tvAction :
    genreId === 10765 ? tvSciFi :
    genreId === 80 ? tvCrime :
    genreId === 9648 ? tvMystery :
    genreId === 10751 ? tvFamily :
    genreId === 99 ? tvDocumentary :
    genreId === 18 ? tvDrama :
    genreId === 35 ? tvComedy :
    genre === 'Indian TV Shows' ? tvIndian :
    genre === 'Trending TV Shows' ? tvTrending : tvPopular;

  const aniListFeedData =
    genre === 'Trending Anime' ? aniListBundle?.trendingAniList :
    genre === 'Top Rated Anime' ? aniListBundle?.topMal :
    genre === 'Romance Anime' ? aniListBundle?.romance :
    genre === 'Mystery & Psychological Anime' ? aniListBundle?.mystery :
    genre === 'Supernatural Anime' ? aniListBundle?.supernatural : null;

  const animeGenreFeed =
    isAniListGenre && aniListFeedData?.results?.length
      ? { data: aniListFeedData, loading: aniListLoading, error: null }
      : genreId === 10759 ? animeAction :
        genreId === 10765 ? animeFantasy :
        genreId === 35 ? animeComedy : animeTV;

  const tmdbCurrent = isAnimeSection
    ? animeGenreFeed
    : isTvSection
      ? tvGenreFeed
      : isBollywood
        ? bollywood
        : isGenreMode
          ? byGenre
          : [trending, topRated, popular][activeTabIndex];

  const current = isHDPlayMode ? currentHDPlay : tmdbCurrent;

  const movies: any[] = isHDPlayMode
    ? (currentHDPlay.data?.sections?.[0]?.items ?? []).filter(
        (item: any) => item.type !== 'series' && !item.link?.includes('/series/')
      )
    : (tmdbCurrent.data?.results ?? []).filter((item: any) =>
        isTvSection || isAnimeSection ? true : item.media_type !== 'tv'
      );

  const navigateToDetail = (item: any) => {
    if (isHDPlayMode) {
      navigation.navigate('MovieDetail', {
        movie: hdplayItemToNavMovie(item as HDPlay4uItem),
      });
      return;
    }
    const movie = item as any;
    const isAni = Boolean(movie.isAniListOnly || movie.media_type === 'anime' || isAnimeSection);
    const isTv = movie.media_type === 'tv' || isTvSection;
    navigation.navigate('MovieDetail', {
      movie: {
        id: movie.id,
        title: movie.title,
        year: releaseYear(movie.release_date),
        duration: 'N/A',
        rating: formatRating(movie.vote_average),
        genre: isAni ? 'Anime' : isTv ? 'TV Series' : (genre || 'Explore'),
        mediaType: isAni ? 'anime' : isTv ? 'tv' : 'movie',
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

  const renderMovieItem = ({ item, index }: { item: any, index: number }) => {
    const imgPath = item.poster_path || item.backdrop_path || item.image || item.backdrop;
    const itemYear = item.release_year || releaseYear(item.release_date);
    const rawRating = item.vote_average
      ? formatRating(item.vote_average)
      : item.rating
        ? (parseFloat(String(item.rating)) > 5 ? (parseFloat(String(item.rating)) / 2).toFixed(1) : String(item.rating))
        : 'HD';

    return (
      <Animated.View
        entering={FadeInDown.delay(index * 50)}
        style={isGrid ? styles.gridItem : styles.listItem}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigateToDetail(item)}
          style={styles.card}
        >
          <Image
            source={{ uri: posterUrl(imgPath) }}
            style={isGrid ? styles.gridPoster : styles.listPoster}
          />
          <LinearGradient
            colors={['transparent', 'rgba(15, 17, 22, 0.95)']}
            style={styles.cardGradient}
          />
          <View style={styles.cardInfo}>
            <ThemeText style={styles.movieTitle} numberOfLines={1}>{item.title}</ThemeText>
            <View style={styles.metaRow}>
               <ThemeText style={styles.metaText}>{itemYear}</ThemeText>
               <View style={styles.dot} />
               <View style={styles.ratingRow}>
                  <StarIcon color="#FFD700" size={12} fill="#FFD700" />
                  <ThemeText style={styles.ratingText}>{rawRating}</ThemeText>
               </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={['#000000', '#000000']}
        style={StyleSheet.absoluteFill}
      />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => safeGoBack(navigation)}>
          <BlurView intensity={20} tint="dark" style={styles.circleBtn}>
            <ChevronLeft color="#FFF" size={24} />
          </BlurView>
        </TouchableOpacity>
        
        <View style={styles.titleContainer}>
           <ThemeText style={styles.subtitle}>{isGenreMode ? 'Category Explore' : 'Discovery Hub'}</ThemeText>
           <ThemeText style={styles.title}>{genre || 'Most Popular'}</ThemeText>
        </View>

        <TouchableOpacity style={styles.filterBtn} onPress={() => setIsGrid(!isGrid)}>
           <BlurView intensity={20} tint="dark" style={styles.circleBtn}>
              {isGrid ? <List color="#FFF" size={20} /> : <Grid color="#FFF" size={20} />}
           </BlurView>
        </TouchableOpacity>
      </View>

      {/* Discovery Tabs (Only for main Discovery Hub) */}
      {!isGenreMode && (
        <View style={styles.tabsWrapper}>
          <BlurView intensity={20} tint="dark" style={styles.tabsContainer}>
            {TABS.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTabIndex === index;
              return (
                <TouchableOpacity 
                  key={tab.id} 
                  style={[styles.tab, isActive && styles.activeTab]}
                  onPress={() => setActiveTabIndex(index)}
                >
                  <Icon color={isActive ? '#FFF' : 'rgba(255,255,255,0.4)'} size={16} />
                  <ThemeText style={[styles.tabLabel, isActive && styles.activeTabLabel]}>
                    {tab.label}
                  </ThemeText>
                </TouchableOpacity>
              );
            })}
          </BlurView>
        </View>
      )}

      {current.loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={movies}
          renderItem={renderMovieItem}
          keyExtractor={(item, index) => String(item.link || item.id || index)}
          numColumns={isGrid ? 2 : 1}
          key={isGrid ? 'grid' : 'list'}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 30 }]}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={isGrid ? styles.columnWrapper : null}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 18,
    gap: 15,
    backgroundColor: '#000000',
  },
  backBtn: { zIndex: 10 },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  titleContainer: { flex: 1 },
  subtitle: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
  },
  filterBtn: {},
  tabsWrapper: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 25,
    padding: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  activeTab: {
    backgroundColor: Colors.primary,
  },
  tabLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '700',
  },
  activeTabLabel: {
    color: '#FFF',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  gridItem: {
    width: GRID_ITEM_WIDTH,
  },
  listItem: {
    width: '100%',
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#1A1A1A',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gridPoster: {
    width: '100%',
    height: 240,
  },
  listPoster: {
    width: '100%',
    height: 200,
  },
  cardGradient: {
    ...StyleSheet.absoluteFill,
  },
  cardInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
  },
  movieTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '600',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '800',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default MostPopularScreen;
