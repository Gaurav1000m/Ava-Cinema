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
import { safeStorageSet } from '../utils/safeStorage';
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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useSearch, useHomeData } from '../hooks/useTMDB';
import { posterUrl, releaseYear, formatRating, avatarUrl, findByImdbId } from '../services/tmdb';
import { hdplayItemToNavMovie, HDPlay4uItem } from '../services/hdplay4u';
import { fetchOMDbByImdbId } from '../services/omdb';
import { searchAnime, AnimeCatalogItem } from '../services/anime';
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
  { id: 10765, name: 'TV Shows', color: '#32D74B', sectionMediaType: 'tv', image: 'https://image.tmdb.org/t/p/w780/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg' },
  { id: 16, name: 'Anime', color: '#FF375F', sectionMediaType: 'anime', image: 'https://image.tmdb.org/t/p/w780/nTvM4mhqNlHIvUkI1gVnW6XP7GG.jpg' },
  { id: 28, name: 'action', color: '#FF3B30', image: 'https://image.tmdb.org/t/p/w780/tXNt66khUBZcusc22INKCeGRr4l.jpg' },
  { id: 35, name: 'comedy', color: '#FF9500', image: 'https://image.tmdb.org/t/p/w780/6IY6Ok90VrBR4Xnr9DIeCeeCYP2.jpg' },
  { id: 18, name: 'drama', color: '#AF52DE', image: 'https://image.tmdb.org/t/p/w780/vrc2qeRHFI4MHQ9AdiBjZtNLdxj.jpg' },
  { id: 27, name: 'horror', color: '#5856D6', image: 'https://image.tmdb.org/t/p/w780/egKlexikp6Gty2xgd7TacPnS3oF.jpg' },
  { id: 878, name: 'Sci-Fi', color: '#007AFF', image: 'https://image.tmdb.org/t/p/w780/Ab0xvjvnZIbqKUItfX08jf1qH17.jpg' },
  { id: 10749, name: 'Romance', color: '#FF2D55', image: 'https://image.tmdb.org/t/p/w780/sCzcYW9h55WcesOqA12cgEr9Exw.jpg' },
];

const MOODS = [
  { id: 'happy', name: 'comedy', emoji: 'https://emojicdn.elk.sh/😃?style=apple', genreId: 35 },
  { id: 'sad', name: 'drama', emoji: 'https://emojicdn.elk.sh/😢?style=apple', genreId: 18 },
  { id: 'exciting', name: 'action', emoji: 'https://emojicdn.elk.sh/⚡?style=apple', genreId: 28 },
  { id: 'scared', name: 'horror', emoji: 'https://emojicdn.elk.sh/😱?style=apple', genreId: 27 },
  { id: 'mysterious', name: 'Sci-Fi', emoji: 'https://emojicdn.elk.sh/🧪?style=apple', genreId: 878 },
  { id: 'romantic', name: 'Romance', emoji: 'https://emojicdn.elk.sh/💖?style=apple', genreId: 10749 },
];

const SearchScreen = () => {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [imdbLookupMovie, setImdbLookupMovie] = useState<any | null>(null);
  const [animeResults, setAnimeResults] = useState<AnimeCatalogItem[]>([]);
  const [animeLoading, setAnimeLoading] = useState(false);
  const [searchTab, setSearchTab] = useState<'movies' | 'tv' | 'anime'>('movies');
  const insets = useSafeAreaInsets();
  const { data: searchData, hdplayData, loading: searchLoading } = useSearch(query);
  const { trending, hdplayFilters } = useHomeData();

  const results = searchData?.results ?? [];
  // Include BOTH Movies and TV Series in Now Streaming results
  const hdResults: HDPlay4uItem[] = hdplayData?.results ?? [];
  const movieResults = results.filter((item: any) => item.media_type === 'movie');
  const tvResults = results.filter((item: any) => item.media_type === 'tv');
  const actorResults = results.filter((item: any) => item.media_type === 'person');

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setAnimeResults([]);
      setAnimeLoading(false);
      return;
    }
    let active = true;
    setAnimeLoading(true);
    const timer = setTimeout(() => {
      searchAnime(clean, 10)
        .then((hits) => {
          if (active) setAnimeResults(hits);
        })
        .catch(() => {
          if (active) setAnimeResults([]);
        })
        .finally(() => {
          if (active) setAnimeLoading(false);
        });
    }, 320);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const clean = query.trim();
    if (!/^tt\d{5,}$/i.test(clean)) {
      setImdbLookupMovie(null);
      return;
    }
    let active = true;
    Promise.all([findByImdbId(clean).catch(() => null), fetchOMDbByImdbId(clean).catch(() => null)]).then(
      ([tmdbHit, omdbHit]) => {
        if (!active) return;
        const m = tmdbHit?.movie_results?.[0];
        const tv = tmdbHit?.tv_results?.[0];
        if (m) {
          setImdbLookupMovie({
            ...m,
            imdbId: clean,
            mediaType: 'movie',
            media_type: 'movie',
          });
        } else if (tv) {
          setImdbLookupMovie({
            ...tv,
            imdbId: clean,
            mediaType: 'tv',
            media_type: 'tv',
          });
        } else if (omdbHit) {
          const isTv = omdbHit.Type === 'series';
          setImdbLookupMovie({
            id: 0,
            title: omdbHit.Title,
            year: omdbHit.Year,
            rating: omdbHit.imdbRating ? (parseFloat(omdbHit.imdbRating) / 2).toFixed(1) : 'N/A',
            posterPath: omdbHit.Poster !== 'N/A' ? omdbHit.Poster : null,
            synopsis: omdbHit.Plot,
            imdbId: omdbHit.imdbID,
            mediaType: isTv ? 'tv' : 'movie',
            media_type: isTv ? 'tv' : 'movie',
          });
        }
      }
    );
    return () => {
      active = false;
    };
  }, [query]);

  const noResults =
    query.trim().length > 0 &&
    !searchLoading &&
    !animeLoading &&
    results.length === 0 &&
    hdResults.length === 0 &&
    animeResults.length === 0 &&
    !imdbLookupMovie;

  const loadHistory = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('nexus_search_history');
      if (stored !== null) {
        const parsed = JSON.parse(stored);
        setRecentSearches(Array.isArray(parsed) ? parsed : []);
      } else {
        setRecentSearches([]);
      }
    } catch (e) {
      console.error('Failed to load search history', e);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const saveHistory = async (history: string[]) => {
    try {
      const trimmed = history.slice(0, 25);
      await safeStorageSet('nexus_search_history', JSON.stringify(trimmed), {
        isCache: false,
      });
    } catch {
      // Never throw red-box errors on storage pressure
    }
  };

  const removeFromHistory = (itemToRemove: string) => {
    triggerSelection();
    setRecentSearches((prev) => {
      const newList = prev.filter((item) => item !== itemToRemove);
      saveHistory(newList);
      return newList;
    });
  };

  const clearHistory = () => {
    triggerSelection();
    setRecentSearches([]);
    saveHistory([]);
  };

  const addToHistory = (item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const newList = [trimmed, ...prev.filter((i) => i !== trimmed)].slice(0, 10);
      saveHistory(newList);
      return newList;
    });
  };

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
    const resolvedMediaType =
      item.media_type === 'anime' || item.mediaType === 'anime'
        ? 'anime'
        : item.media_type === 'tv' || item.mediaType === 'tv'
        ? 'tv'
        : 'movie';
    const isAnimeMovie = resolvedMediaType === 'anime' && item.format === 'MOVIE';
    navigation.navigate('MovieDetail', {
      movie: {
        id: item.id,
        title: item.title || item.name,
        year: releaseYear(item.release_date || item.first_air_date) !== 'N/A'
          ? releaseYear(item.release_date || item.first_air_date)
          : (item.year || 'N/A'),
        duration: 'N/A',
        rating: item.rating || formatRating(item.vote_average || 0),
        genre:
          isAnimeMovie
            ? 'Anime Movie'
            : resolvedMediaType === 'anime'
            ? 'Anime'
            : resolvedMediaType === 'tv'
            ? 'TV Series'
            : 'Movie',
        mediaType: resolvedMediaType,
        media_type: resolvedMediaType,
        imdbId: item.imdbId,
        synopsis: item.overview || item.synopsis,
        posterPath: item.poster_path ?? item.posterPath ?? null,
        backdropPath: item.backdrop_path ?? item.poster_path ?? item.posterPath ?? null,
        release_date: item.release_date,
        first_air_date: item.first_air_date,
        isAniListOnly: Boolean(item.isAniListOnly),
        isAnimeMovie,
        format: item.format ?? null,
        episodes: item.episodes ?? null,
        anilistId: item.anilistId ?? null,
        malId: item.malId ?? null,
      },
    });
  };

  const navigateToHDPlayItem = (item: HDPlay4uItem) => {
    triggerLight();
    addToHistory(item.title);
    const navMovie = hdplayItemToNavMovie(item);
    const isSeries = item.type === 'series' || Boolean(item.link?.includes('/series/'));
    navigation.navigate('MovieDetail', {
      movie: {
        ...navMovie,
        mediaType: isSeries ? 'tv' : 'movie',
        genre: isSeries ? 'TV Series' : navMovie.genre || 'Movie',
      },
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#000000', '#000000']}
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

      {/* Simple 3-Section Search Tabs: Movies / TV Shows / Anime */}
      {query.trim().length > 0 && (
        <View style={styles.searchTabsRow}>
          {([
            { id: 'movies', label: t('movies'), count: movieResults.length + hdResults.filter((h) => h.type !== 'series' && !h.link?.includes('/series/')).length },
            { id: 'tv', label: t('tvShows'), count: tvResults.length + hdResults.filter((h) => h.type === 'series' || h.link?.includes('/series/')).length },
            { id: 'anime', label: t('anime'), count: animeResults.length },
          ] as const).map((tab) => {
            const active = searchTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.searchTabBtn, active && styles.searchTabBtnActive]}
                onPress={() => {
                  triggerSelection();
                  setSearchTab(tab.id);
                }}
                activeOpacity={0.8}
              >
                <ThemeText style={[styles.searchTabText, active && styles.searchTabTextActive]}>
                  {tab.label}
                  {tab.count > 0 ? ` (${tab.count})` : ''}
                </ThemeText>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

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
                    <View key={`${item}-${index}`} style={styles.recentItem}>
                      <TouchableOpacity
                        onPress={() => setQuery(item)}
                        activeOpacity={0.75}
                        style={styles.recentTextBtn}
                      >
                        <ThemeText style={styles.recentText}>{item}</ThemeText>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => removeFromHistory(item)}
                        hitSlop={{ top: 10, bottom: 10, left: 8, right: 10 }}
                        activeOpacity={0.7}
                        style={styles.recentRemoveBtn}
                      >
                        <X color="rgba(255,255,255,0.75)" size={14} />
                      </TouchableOpacity>
                    </View>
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
                {GENRES.map((genre: any) => (
                  <TouchableOpacity 
                    key={genre.id} 
                    style={styles.genreCard}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate('MostPopular', { genre: t(genre.name), genreId: genre.id, sectionMediaType: genre.sectionMediaType })}
                  >
                    <Image source={{ uri: genre.image }} style={styles.genreImage} resizeMode="cover" />
                    <LinearGradient
                      colors={['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.82)']}
                      style={styles.genreGradient}
                    />
                    <View style={styles.genreTopRow}>
                      <View style={[styles.genreDot, { backgroundColor: genre.color }]} />
                      <BlurView intensity={40} tint="dark" style={styles.genreArrowCircle}>
                        <ChevronRight color="#FFF" size={14} />
                      </BlurView>
                    </View>
                    <View style={styles.genreBottom}>
                      <ThemeText style={styles.genreName}>{t(genre.name)}</ThemeText>
                      <ThemeText style={styles.genreSub}>Explore</ThemeText>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Industries & Languages */}
            {hdplayFilters.data?.industries && hdplayFilters.data.industries.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionTitleRow}>
                  <TrendingUp color={Colors.primary} size={20} />
                  <ThemeText style={styles.sectionTitle}>Industries & Languages</ThemeText>
                </View>
                <View style={styles.recentGrid}>
                  {hdplayFilters.data.industries.map((ind) => (
                    <TouchableOpacity
                      key={ind.slug}
                      style={styles.recentItem}
                      onPress={() =>
                        navigation.navigate('MostPopular', {
                          genre: ind.name,
                          hdplay4uFilter: { kind: 'industry', slug: ind.slug, name: ind.name },
                        })
                      }
                    >
                      <ThemeText style={styles.recentText}>
                        {ind.name} {ind.count ? `(${ind.count})` : ''}
                      </ThemeText>
                    </TouchableOpacity>
                  ))}
                  {(hdplayFilters.data.languages || []).slice(0, 8).map((lang) => (
                    <TouchableOpacity
                      key={lang.slug}
                      style={styles.recentItem}
                      onPress={() =>
                        navigation.navigate('MostPopular', {
                          genre: `${lang.name} Catalog`,
                          hdplay4uFilter: { kind: 'lang', slug: lang.slug, name: lang.name },
                        })
                      }
                    >
                      <ThemeText style={styles.recentText}>
                        {lang.name} {lang.count ? `(${lang.count})` : ''}
                      </ThemeText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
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
                <ThemeText style={styles.emptyTitle}>Not found</ThemeText>
                <ThemeText style={styles.emptySub}>
                  No results found for "{query.trim()}". Try another title.
                </ThemeText>
                
                <TouchableOpacity style={styles.clearSearchBtn} onPress={() => setQuery('')}>
                   <ThemeText style={styles.clearSearchBtnText}>{t('clearSearch')}</ThemeText>
                </TouchableOpacity>
              </Animated.View>
            ) : (
              <View>
                {/* Exact IMDb ID Match */}
                {imdbLookupMovie && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>IMDb Direct Match ({imdbLookupMovie.imdbId})</ThemeText>
                    </View>
                    <TouchableOpacity style={styles.resultCard} onPress={() => navigateToDetail(imdbLookupMovie)}>
                      <Image
                        source={{ uri: posterUrl(imdbLookupMovie.poster_path || imdbLookupMovie.posterPath) }}
                        style={styles.resultPoster}
                      />
                      <View style={styles.resultInfo}>
                        <ThemeText style={styles.resultTitle} numberOfLines={1}>
                          {imdbLookupMovie.title || imdbLookupMovie.name}
                        </ThemeText>
                        <ThemeText style={styles.resultMeta}>
                          {imdbLookupMovie.year || releaseYear(imdbLookupMovie.release_date || imdbLookupMovie.first_air_date)} • IMDb
                        </ThemeText>
                        <ThemeText style={styles.resultOverview} numberOfLines={2}>
                          {imdbLookupMovie.overview || imdbLookupMovie.synopsis}
                        </ThemeText>
                      </View>
                      <View style={styles.playIconCircle}>
                        <ChevronRight color="#FFF" size={20} />
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Streamable Movie/TV Results filtered by active tab */}
                {(() => {
                  const tabHd = hdResults.filter((it) => {
                    const isSeries = it.type === 'series' || Boolean(it.link?.includes('/series/'));
                    if (searchTab === 'movies') return !isSeries;
                    if (searchTab === 'tv') return isSeries;
                    return false;
                  });
                  if (tabHd.length === 0) return null;
                  return (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>Now Streaming</ThemeText>
                    </View>
                    {tabHd.slice(0, 8).map((item, index) => (
                      <TouchableOpacity
                        key={item.link || `${item.title}-${index}`}
                        style={styles.resultCard}
                        onPress={() => navigateToHDPlayItem(item)}
                      >
                        <Image
                          source={{ uri: posterUrl(item.image || item.backdrop) }}
                          style={styles.resultPoster}
                        />
                        <View style={styles.resultInfo}>
                          <ThemeText style={styles.resultTitle} numberOfLines={1}>{item.title}</ThemeText>
                          <View style={styles.resultMetaRow}>
                            <ThemeText style={[styles.resultMetaLabel, { color: Colors.primary }]}>
                              {item.type === 'series' || item.link?.includes('/series/') ? 'TV Show' : 'Movie'}
                            </ThemeText>
                            {Boolean(item.quality) && (
                              <>
                                <ThemeText style={styles.resultMetaDot}>•</ThemeText>
                                <ThemeText style={styles.resultMeta}>{item.quality}</ThemeText>
                              </>
                            )}
                            {Boolean(item.release_year) && (
                              <>
                                <ThemeText style={styles.resultMetaDot}>•</ThemeText>
                                <ThemeText style={styles.resultMeta}>{item.release_year}</ThemeText>
                              </>
                            )}
                          </View>
                          <ThemeText style={styles.resultOverview} numberOfLines={2}>
                            {item.overview || (item.languages?.join(', ') || 'Click to watch')}
                          </ThemeText>
                        </View>
                        <View style={styles.playIconCircle}>
                          <ChevronRight color="#FFF" size={20} />
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                  );
                })()}

                {/* Actors Section */}
                {searchTab === 'movies' && actorResults.length > 0 && (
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
                {searchTab === 'movies' && movieResults.length > 0 && (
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
                {/* TV Shows Section */}
                {searchTab === 'tv' && tvResults.length > 0 && (
                  <View style={[styles.section, { marginTop: movieResults.length > 0 ? 22 : 0 }]}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>{t('tvShows')}</ThemeText>
                    </View>
                    {tvResults.map((item: any, index: number) => (
                      <Animated.View
                        key={`tv-${item.id}`}
                        entering={FadeInDown.delay(index * 45)}
                        layout={Layout.springify()}
                      >
                        <TouchableOpacity style={styles.resultCard} onPress={() => navigateToDetail(item)}>
                          <Image
                            source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }}
                            style={styles.resultPoster}
                          />
                          <View style={styles.resultInfo}>
                            <ThemeText style={styles.resultTitle} numberOfLines={1}>{item.name || item.title}</ThemeText>
                            <View style={styles.resultMetaRow}>
                              <ThemeText style={[styles.resultMetaLabel, { color: '#32D74B' }]}>TV Show</ThemeText>
                              <ThemeText style={styles.resultMetaDot}>•</ThemeText>
                              <ThemeText style={styles.resultMeta}>
                                {`${releaseYear(item.first_air_date || item.release_date)}  •  ⭐ ${formatRating(item.vote_average)}`}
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

                {/* Anime Section */}
                {searchTab === 'anime' && animeResults.length > 0 && (
                  <View style={[styles.section, { marginTop: movieResults.length > 0 || tvResults.length > 0 ? 22 : 0 }]}>
                    <View style={styles.sectionHeader}>
                      <ThemeText style={styles.sectionTitleSmall}>{t('anime')}</ThemeText>
                    </View>
                    {animeResults.map((item, index) => (
                      <Animated.View
                        key={`anime-${item.id}`}
                        entering={FadeInDown.delay(index * 45)}
                        layout={Layout.springify()}
                      >
                        <TouchableOpacity style={styles.resultCard} onPress={() => navigateToDetail(item)}>
                          <Image
                            source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }}
                            style={styles.resultPoster}
                          />
                          <View style={styles.resultInfo}>
                            <ThemeText style={styles.resultTitle} numberOfLines={1}>{item.title}</ThemeText>
                            <View style={styles.resultMetaRow}>
                              <ThemeText style={[styles.resultMetaLabel, { color: '#FF375F' }]}>Anime</ThemeText>
                              <ThemeText style={styles.resultMetaDot}>•</ThemeText>
                              <ThemeText style={styles.resultMeta}>
                                {`${releaseYear(item.release_date)}  •  ⭐ ${formatRating(item.vote_average)}`}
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
                {/* Empty message when active tab has no hits */}
                {((searchTab === 'movies' && movieResults.length === 0 && hdResults.filter((h) => h.type !== 'series' && !h.link?.includes('/series/')).length === 0 && !imdbLookupMovie) ||
                  (searchTab === 'tv' && tvResults.length === 0 && hdResults.filter((h) => h.type === 'series' || h.link?.includes('/series/')).length === 0 && !imdbLookupMovie) ||
                  (searchTab === 'anime' && animeResults.length === 0 && !animeLoading)) && (
                  <View style={styles.emptyContainer}>
                    <ThemeText style={styles.emptyTitle}>Not found</ThemeText>
                    <ThemeText style={styles.emptySub}>
                      No {searchTab === 'movies' ? 'movies' : searchTab === 'tv' ? 'TV shows' : 'anime'} found for "{query.trim()}".
                    </ThemeText>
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
  container: { flex: 1, backgroundColor: '#000000' },
  searchTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    backgroundColor: '#000000',
  },
  searchTabBtn: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  searchTabBtnActive: {
    borderBottomColor: Colors.primary,
  },
  searchTabText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 14,
    fontWeight: '700',
  },
  searchTabTextActive: {
    color: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12,
    backgroundColor: '#000000',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  recentTextBtn: {
    paddingVertical: 4,
    paddingRight: 4,
  },
  recentRemoveBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
  },
  genreCard: {
    width: (width - 54) / 2,
    height: 118,
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#141519',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  genreImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  genreGradient: {
    ...StyleSheet.absoluteFill,
  },
  genreTopRow: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  genreDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  genreArrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  genreBottom: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    right: 14,
  },
  genreName: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  genreSub: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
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
