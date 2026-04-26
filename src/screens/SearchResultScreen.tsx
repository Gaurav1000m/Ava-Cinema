import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image, TextInput, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search as SearchIcon, X, SearchX } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { searchMovies, posterUrl, releaseYear, formatRating } from '../services/tmdb';
import { useDebounce } from '../hooks/useDebounce';
import { MovieRowSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import { Colors } from '../constants/theme';

const SearchResultScreen = () => {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(searchQuery, 600);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    const performSearch = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await searchMovies(debouncedQuery);
        setResults(response.results);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch results');
      } finally {
        setLoading(false);
      }
    };

    performSearch();
  }, [debouncedQuery]);

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.resultCard}
      onPress={() => (navigation as any).navigate('MovieDetail', { id: item.id })}
    >
      <View style={styles.ratingBadge}>
        <ThemeText style={styles.ratingText}>⭐ {formatRating(item.vote_average)}</ThemeText>
      </View>
      <Image 
        source={{ uri: posterUrl(item.poster_path) }} 
        style={styles.resultImage} 
      />
      <View style={styles.resultContent}>
        <View style={[styles.typeBadge, { backgroundColor: item.vote_average > 7 ? '#FFB800' : '#00E0FF' }]}>
          <ThemeText style={styles.typeText}>{item.vote_average > 7 ? 'Premium' : 'Free'}</ThemeText>
        </View>
        <ThemeText style={styles.resultTitle} numberOfLines={2}>{item.title}</ThemeText>
        <View style={styles.metaInfo}>
          <ThemeText style={styles.metaText}>📅 {releaseYear(item.release_date)}</ThemeText>
        </View>
        <View style={styles.genreContainer}>
          <ThemeText style={styles.genreText}>Movie</ThemeText>
          <View style={styles.dot} />
          <ThemeText style={styles.genreText}>Action</ThemeText>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Header with Cancel */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <SearchIcon color="#828282" size={20} style={styles.searchIcon} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search movies..."
            placeholderTextColor="#828282"
            style={styles.searchInput}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X color="#828282" size={18} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ThemeText style={styles.cancelText}>Cancel</ThemeText>
        </TouchableOpacity>
      </View>

      {error ? (
        <ErrorState onRetry={() => setSearchQuery(searchQuery)} message={error} />
      ) : loading ? (
        <FlatList
          data={[1, 2, 3, 4, 5]}
          renderItem={() => <MovieRowSkeleton />}
          keyExtractor={(item) => item.toString()}
          contentContainerStyle={styles.listContent}
        />
      ) : results.length === 0 && debouncedQuery.trim() !== '' ? (
        <View style={styles.emptyState}>
          <SearchX color="rgba(255,255,255,0.1)" size={80} />
          <ThemeText style={styles.emptyTitle}>No results found</ThemeText>
          <ThemeText style={styles.emptySubtitle}>
            We couldn't find any movies matching "{debouncedQuery}"
          </ThemeText>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
    paddingHorizontal: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2127',
    borderRadius: 25,
    paddingHorizontal: 15,
    height: 50,
    marginRight: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
  },
  cancelText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 20,
  },
  resultCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: 16,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  ratingBadge: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ratingText: {
    color: '#FFB800',
    fontSize: 10,
    fontWeight: 'bold',
  },
  resultImage: {
    width: 90,
    height: 130,
    borderRadius: 12,
  },
  resultContent: {
    flex: 1,
    paddingLeft: 16,
    justifyContent: 'center',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  typeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  resultTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
    lineHeight: 20,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '600',
  },
  genreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  genreText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
    fontWeight: '500',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  emptyTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 20,
  },
  emptySubtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
  },
});

export default SearchResultScreen;
