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
import { usePopular, useTopRated, useTrending, useByGenre, useBollywood } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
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
  const { genre, genreId } = route.params || {};
  
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [isGrid, setIsGrid] = useState(true);

  const trending  = useTrending();
  const topRated  = useTopRated();
  const popular   = usePopular();
  const byGenre   = useByGenre(genreId || 0);
  const bollywood = useBollywood();

  const isBollywood = genre === 'Bollywood';
  const isGenreMode = !!genreId || isBollywood;
  
  const current = isBollywood 
    ? bollywood 
    : isGenreMode 
      ? byGenre 
      : [trending, topRated, popular][activeTabIndex];
      
  const movies = current.data?.results ?? [];

  const navigateToDetail = (movie: TMDBMovie) =>
    navigation.navigate('MovieDetail', {
      movie: {
        id: movie.id,
        title: movie.title,
        year: releaseYear(movie.release_date),
        duration: 'N/A',
        rating: formatRating(movie.vote_average),
        genre: genre || 'Explore',
        synopsis: movie.overview,
        posterPath: movie.poster_path,
        backdropPath: movie.backdrop_path,
      },
    });

  const renderMovieItem = ({ item, index }: { item: TMDBMovie, index: number }) => (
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
          source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }} 
          style={isGrid ? styles.gridPoster : styles.listPoster} 
        />
        <LinearGradient
          colors={['transparent', 'rgba(15, 17, 22, 0.95)']}
          style={styles.cardGradient}
        />
        <View style={styles.cardInfo}>
          <ThemeText style={styles.movieTitle} numberOfLines={1}>{item.title}</ThemeText>
          <View style={styles.metaRow}>
             <ThemeText style={styles.metaText}>{releaseYear(item.release_date)}</ThemeText>
             <View style={styles.dot} />
             <View style={styles.ratingRow}>
                <StarIcon color="#FFD700" size={12} fill="#FFD700" />
                <ThemeText style={styles.ratingText}>{formatRating(item.vote_average)}</ThemeText>
             </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1A1A1A', '#0F1116']}
        style={StyleSheet.absoluteFill}
      />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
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
          <ActivityIndicator color="#A78BFF" size="large" />
        </View>
      ) : (
        <FlatList
          data={movies}
          renderItem={renderMovieItem}
          keyExtractor={(item) => item.id.toString()}
          numColumns={isGrid ? 2 : 1}
          key={isGrid ? 'grid' : 'list'}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={isGrid ? styles.columnWrapper : null}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1116' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 15,
  },
  backBtn: { zIndex: 10 },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  titleContainer: { flex: 1 },
  subtitle: {
    color: '#A78BFF',
    fontSize: 12,
    fontWeight: '700',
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
    backgroundColor: 'rgba(167, 139, 255, 0.3)',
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
    ...StyleSheet.absoluteFillObject,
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
