import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator,  } from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { fetchPopular, fetchPopularTv, fetchByGenre, posterUrl, formatRating, releaseYear } from '../services/tmdb';

const WishlistScreen = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState('Movies');
  
  const [movies, setMovies] = useState<any[]>([]);
  const [series, setSeries] = useState<any[]>([]);
  const [anime, setAnime] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [mRes, sRes, aRes] = await Promise.all([
          fetchPopular(1),
          fetchPopularTv(1),
          fetchByGenre(16, 1) // 16 is animation
        ]);
        setMovies(mRes.results);
        setSeries(sRes.results);
        setAnime(aRes.results);
      } catch (err) {
        console.error('Failed to load favourites:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const getActiveData = () => {
    if (activeTab === 'Movies') return movies;
    if (activeTab === 'Series') return series;
    return anime;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft color="#FFF" size={24} />
          <ThemeText style={styles.headerTitle}>Favourites</ThemeText>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {['Movies', 'Series', 'Anime'].map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <ThemeText style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab}
              </ThemeText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#8A2BE2" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
          {getActiveData().map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={styles.card}
              onPress={() => navigation.navigate('MovieDetail', { movie: item })}
            >
              <Image source={{ uri: posterUrl(item.posterPath) || 'https://via.placeholder.com/60?text=Img' }} style={styles.iconImage} />
              <View style={styles.cardInfo}>
                <ThemeText style={styles.cardTitle} numberOfLines={1}>{item.title || item.name}</ThemeText>
                <ThemeText style={styles.cardSubtitle}>{activeTab} • {releaseYear(item.release_date || item.first_air_date)}</ThemeText>
                <View style={styles.ratingBadge}>
                  <ThemeText style={styles.ratingText}>{formatRating(item.vote_average)}</ThemeText>
                </View>
              </View>
              <ThemeText style={styles.quoteIcon}>"</ThemeText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111111' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: { color: '#FFF', fontSize: 20, fontWeight: '700' },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#161618',
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFF',
  },
  tabText: {
    color: '#828282',
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#000',
  },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#161618',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  iconImage: {
    width: 60,
    height: 80,
    borderRadius: 8,
    marginRight: 16,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardSubtitle: {
    color: '#828282',
    fontSize: 12,
    marginBottom: 8,
  },
  ratingBadge: {
    backgroundColor: '#333',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ratingText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
  quoteIcon: {
    color: '#555',
    fontSize: 24,
    fontWeight: '700',
    alignSelf: 'flex-end',
    lineHeight: 24,
  },
});

export default WishlistScreen;
