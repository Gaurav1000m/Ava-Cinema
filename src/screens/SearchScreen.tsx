import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { triggerLight, triggerSelection, triggerSuccess } from '../utils/haptics';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Search as SearchIcon,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  History,
  Grid,
  Filter,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useSearch, useHomeData } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating, avatarUrl } from '../services/tmdb';
import { MovieRowSkeleton } from '../components/Skeleton';
import { useLanguage } from '../context/LanguageContext';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, { 
  FadeIn, 
  FadeInDown, 
  Layout,
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const GENRES = [
  { id: 28, name: 'action', color: '#FF3B30', image: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=500&q=80' },
  { id: 35, name: 'comedy', color: '#FF9500', image: 'https://images.unsplash.com/photo-1543584730-8919623821a7?w=500&q=80' },
  { id: 18, name: 'drama', color: '#AF52DE', image: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=500&q=80' },
  { id: 27, name: 'horror', color: '#5856D6', image: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=500&q=80' },
  { id: 878, name: 'Sci-Fi', color: '#007AFF', image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=500&q=80' },
  { id: 10749, name: 'Romance', color: '#FF2D55', image: 'https://images.unsplash.com/photo-1518131394553-8b9644837515?w=500&q=80' },
];

const MOODS = [
  { id: 'happy', name: 'comedy', emoji: 'https://emojicdn.elk.sh/😃?style=apple', genreId: 35 },
  { id: 'sad', name: 'drama', emoji: 'https://emojicdn.elk.sh/😢?style=apple', genreId: 18 },
  { id: 'exciting', name: 'action', emoji: 'https://emojicdn.elk.sh/⚡?style=apple', genreId: 28 },
  { id: 'scared', name: 'horror', emoji: 'https://emojicdn.elk.sh/😱?style=apple', genreId: 27 },
  { id: 'mysterious', name: 'Sci-Fi', emoji: 'https://emojicdn.elk.sh/🧪?style=apple', genreId: 878 },
  { id: 'romantic', name: 'Romance', emoji: 'https://emojicdn.elk.sh/💖?style=apple', genreId: 10749 },
];

const INITIAL_RECENT_SEARCHES = ['Interstellar', 'The Dark Knight', 'Inception', 'Avatar'];

const SearchScreen = () => {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(INITIAL_RECENT_SEARCHES);
  const insets = useSafeAreaInsets();
  const { data: searchData, loading: searchLoading } = useSearch(query);
  const { trending } = useHomeData();

  const results = searchData?.results ?? [];
  const movieResults = results.filter((item: any) => item.media_type !== 'person');
  const actorResults = results.filter((item: any) => item.media_type === 'person');
  
  const noResults = query.trim().length > 0 && !searchLoading && results.length === 0;

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem('nexus_search_history');
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to load search history', e);
    }
  };

  const saveHistory = async (history: string[]) => {
    try {
      await AsyncStorage.setItem('nexus_search_history', JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save search history', e);
    }
  };

  const removeFromHistory = (itemToRemove: string) => {
    triggerSelection();
    const newList = recentSearches.filter(item => item !== itemToRemove);
    setRecentSearches(newList);
    saveHistory(newList);
  };

  const clearHistory = () => {
    triggerSelection();
    setRecentSearches([]);
    saveHistory([]);
  };

  const addToHistory = (item: string) => {
    if (!item.trim()) return;
    const newList = [item, ...recentSearches.filter(i => i !== item)].slice(0, 10);
    setRecentSearches(newList);
    saveHistory(newList);
  };

  useEffect(() => {
    if (query.trim() && results.length > 0) {
      const timer = setTimeout(() => {
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [query, results]);

  const navigateToDetail = (item: any) => {
    triggerLight();
    if (item.media_type === 'person' || (!item.title && !item.name && item.profile_path)) {
      navigation.navigate('ActorProfile', {
        actorId: item.id,
        actorName: item.name,
        actorImage: avatarUrl(item.profile_path),
      });
      return;
    }

    addToHistory(item.title || item.name);
    navigation.navigate('MovieDetail', {
      movie: {
        id: item.id,
        title: item.title || item.name,
        year: releaseYear(item.release_date || item.first_air_date),
        duration: 'N/A',
        rating: formatRating(item.vote_average),
        genre: item.media_type === 'tv' ? 'TV Show' : 'Movie',
        synopsis: item.overview,
        posterPath: item.poster_path,
        backdropPath: item.backdrop_path,
      },
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1A1A1A', '#0F1116']}
        style={StyleSheet.absoluteFill}
      />
      
      {/* Search Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.searchContainer}>
          <BlurView intensity={30} tint="dark" style={styles.searchBlur}>
            <SearchIcon color={Colors.primary} size={22} style={styles.searchIcon} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor="rgba(255,255,255,0.4)"
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={true}
              spellCheck={true}
              keyboardType="default"
              selectionColor={Colors.primary}
              onSubmitEditing={() => addToHistory(query)}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
                <X color="#FFF" size={16} />
              </TouchableOpacity>
            )}
          </BlurView>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {query.trim() === '' ? (
          <Animated.View entering={FadeIn.duration(600)}>
            {/* AI Mood-Based Suggestions */}
            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                 <ThemeText style={styles.sectionTitle}>{t('howFeeling')}</ThemeText>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodList}>
                {MOODS.map((mood) => (
                  <TouchableOpacity 
                    key={mood.id} 
                    style={styles.moodCard}
                    onPress={() => navigation.navigate('MostPopular', { genre: t(mood.name), genreId: mood.genreId })}
                  >
                    <Image source={{ uri: mood.emoji }} style={styles.moodEmojiImg} />
                    <ThemeText style={styles.moodName}>{t(mood.name)}</ThemeText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                     <History color={Colors.primary} size={20} />
                     <ThemeText style={styles.sectionTitle}>{t('history')}</ThemeText>
                  </View>
                  <TouchableOpacity onPress={clearHistory}>
                     <ThemeText style={[styles.clearText, { color: Colors.primary }]}>{t('clearAll')}</ThemeText>
                  </TouchableOpacity>
                </View>
                <View style={styles.recentGrid}>
                  {recentSearches.map((item, index) => (
                    <TouchableOpacity key={index} style={styles.recentItem} onPress={() => setQuery(item)}>
                      <ThemeText style={styles.recentText}>{item}</ThemeText>
                      <TouchableOpacity onPress={() => removeFromHistory(item)}>
                        <X color="rgba(255,255,255,0.3)" size={14} />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Browse Categories */}
            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                 <Grid color={Colors.primary} size={20} />
                 <ThemeText style={styles.sectionTitle}>{t('exploreCategories')}</ThemeText>
              </View>
              <View style={styles.genreGrid}>
                {GENRES.map((genre, index) => (
                  <TouchableOpacity 
                    key={genre.id} 
                    style={styles.genreCard}
                    onPress={() => navigation.navigate('MostPopular', { genre: t(genre.name), genreId: genre.id })}
                  >
                    <Image source={{ uri: genre.image }} style={styles.genreImage} />
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.8)']}
                      style={styles.genreGradient}
                    />
                    <ThemeText style={styles.genreName}>{t(genre.name)}</ThemeText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Animated.View>
        ) : (
          <View style={styles.resultsContainer}>
            {searchLoading ? (
              <View style={{ marginTop: 20 }}>
                {[1, 2, 3, 4, 5].map(i => <MovieRowSkeleton key={i} />)}
              </View>
            ) : noResults ? (
              <Animated.View entering={FadeIn.duration(400)} style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                   <SearchIcon size={50} color="rgba(255,255,255,0.1)" />
                </View>
                <ThemeText style={styles.emptyTitle}>{t('noResults')}</ThemeText>
                <ThemeText style={styles.emptySub}>{t('noResultsSub')}</ThemeText>
                
                <TouchableOpacity style={styles.clearSearchBtn} onPress={() => setQuery('')}>
                   <ThemeText style={styles.clearSearchBtnText}>{t('clearSearch')}</ThemeText>
                </TouchableOpacity>
              </Animated.View>
            ) : (
              <View>
                {/* Actors Section */}
                {actorResults.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>{t('actorsPeople')}</ThemeText>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actorList}>
                      {actorResults.map((item: any, index: number) => (
                        <TouchableOpacity 
                          key={item.id} 
                          style={styles.actorCard} 
                          onPress={() => navigateToDetail(item)}
                        >
                          <Image 
                            source={{ uri: avatarUrl(item.profile_path) }} 
                            style={styles.actorImage} 
                          />
                          <ThemeText style={styles.actorName} numberOfLines={1}>{item.name}</ThemeText>
                          <ThemeText style={styles.actorRole} numberOfLines={1}>{item.known_for_department}</ThemeText>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Movies Section */}
                {movieResults.length > 0 && (
                  <View style={[styles.section, { marginTop: actorResults.length > 0 ? 30 : 0 }]}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>{t('movies')}</ThemeText>
                    </View>
                    {movieResults.map((item: any, index: number) => (
                      <Animated.View 
                        key={item.id} 
                        entering={FadeInDown.delay(index * 50)}
                        layout={Layout.springify()}
                      >
                        <TouchableOpacity style={styles.resultCard} onPress={() => navigateToDetail(item)}>
                          <Image 
                            source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }} 
                            style={styles.resultPoster} 
                          />
                          <View style={styles.resultInfo}>
                            <ThemeText style={styles.resultTitle} numberOfLines={1}>{item.title || item.name}</ThemeText>
                            <View style={styles.resultMetaRow}>
                              <ThemeText style={[styles.resultMetaLabel, { color: Colors.primary }]}>
                                {item.media_type === 'tv' ? 'TV Show' : 'Movie'}
                              </ThemeText>
                              <ThemeText style={styles.resultMetaDot}>•</ThemeText>
                              <ThemeText style={styles.resultMeta}>
                                {`${releaseYear(item.release_date || item.first_air_date)}  •  ⭐ ${formatRating(item.vote_average)}`}
                              </ThemeText>
                            </View>
                            <ThemeText style={styles.resultOverview} numberOfLines={2}>
                              {item.overview}
                            </ThemeText>
                          </View>
                          <View style={styles.playIconCircle}>
                             <ChevronRight color="#FFF" size={20} />
                          </View>
                        </TouchableOpacity>
                      </Animated.View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  searchBlur: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  searchIcon: { marginRight: 12 },
  input: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    height: '100%',
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 120,
  },
  section: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  clearText: {
    fontSize: 14,
    fontWeight: '700',
  },
  recentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  recentText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 15,
  },
  genreCard: {
    width: (width - 55) / 2,
    height: 110,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  genreImage: {
    width: '100%',
    height: '100%',
  },
  genreGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  genreName: {
    position: 'absolute',
    bottom: 15,
    left: 15,
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  resultsContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 24,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  resultPoster: {
    width: 85,
    height: 125,
    borderRadius: 18,
    backgroundColor: '#1A1A1A',
  },
  resultInfo: {
    flex: 1,
    marginLeft: 18,
    justifyContent: 'center',
  },
  resultTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  resultMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  resultMetaLabel: {
    color: '#2496FF',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultMetaDot: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 12,
  },
  resultMeta: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '600',
  },
  resultOverview: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  playIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  moodList: {
    paddingRight: 20,
    gap: 12,
  },
  moodCard: {
    width: 100,
    height: 120,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  moodEmojiImg: {
    width: 45,
    height: 45,
    resizeMode: 'contain',
  },
  moodName: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  emptyTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 12,
  },
  emptySub: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  clearSearchBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
  },
  clearSearchBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },
  sectionTitleSmall: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 15,
  },
  actorList: {
    paddingRight: 20,
    gap: 15,
  },
  actorCard: {
    width: 90,
    alignItems: 'center',
    gap: 8,
  },
  actorImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  actorName: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  actorRole: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default SearchScreen;
