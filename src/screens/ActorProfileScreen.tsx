import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Animated,
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Globe,
  Share2,
  Mail,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { usePersonDetail, usePersonMovies, usePersonImages } from '../hooks/useTMDB';
import { avatarUrl, posterUrl, releaseYear, formatRating } from '../services/tmdb';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const ActorProfileScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  
  const actorId = route.params?.actorId;
  const actorName = route.params?.actorName;
  const actorImage = route.params?.actorImage;

  const [activeTab, setActiveTab] = useState<'filmography' | 'biography'>('filmography');
  const [isBioExpanded, setIsBioExpanded] = useState(false);
  const [showAllGallery, setShowAllGallery] = useState(false);
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  const { data: detail, loading: detailLoading, error: detailError } = usePersonDetail(actorId);
  const { data: moviesData, loading: moviesLoading } = usePersonMovies(actorId);
  const { data: imagesData } = usePersonImages(actorId);

  const movies = moviesData?.cast ?? [];
  const sortedMovies = [...movies].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  const gallery = imagesData?.profiles ?? [];

  const tabWidth = (width - 40) / 2;
  const safeTabWidth = Math.max(0, tabWidth);

  useEffect(() => {
    Animated.spring(tabIndicatorAnim, {
      toValue: activeTab === 'filmography' ? 0 : safeTabWidth,
      useNativeDriver: true,
      friction: 8,
      tension: 50,
    }).start();
  }, [activeTab, safeTabWidth]);

  if (!actorId) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ThemeText style={{ color: '#FFF' }}>Invalid Actor ID</ThemeText>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
          <ThemeText style={{ color: Colors.primary }}>Go Back</ThemeText>
        </TouchableOpacity>
      </View>
    );
  }

  if (detailError) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
        <ThemeText style={{ color: '#FFF', textAlign: 'center', marginBottom: 20 }}>
          Unable to load actor details. Please check your connection.
        </ThemeText>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 }}>
          <ThemeText style={{ color: '#FFF' }}>Go Back</ThemeText>
        </TouchableOpacity>
      </View>
    );
  }

  if (detailLoading && !detail) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  const navigateToDetail = (movie: any) => {
    navigation.push('MovieDetail', {
      movie: {
        id: movie.id,
        title: movie.title || movie.name,
        year: releaseYear(movie.release_date || movie.first_air_date),
        duration: 'N/A',
        rating: formatRating(movie.vote_average),
        genre: movie.media_type === 'tv' ? 'TV Show' : 'Movie',
        synopsis: movie.overview,
        posterPath: movie.poster_path,
        backdropPath: movie.backdrop_path,
      },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header Section */}
        <View style={[styles.headerBackground, { height: width * 1.1, overflow: 'hidden' }]}>
          <Image
            source={{ uri: actorImage || avatarUrl(detail?.profile_path) || 'https://via.placeholder.com/600x900?text=Actor' }}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
            blurRadius={3}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.92)', '#000000']}
            style={StyleSheet.absoluteFill}
          />
          
          <View style={[styles.navHeader, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <ChevronLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <ThemeText style={styles.headerTitle}>{detail?.name || actorName}</ThemeText>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.avatarWrapper}>
              <Image 
                source={{ uri: actorImage || avatarUrl(detail?.profile_path) || 'https://via.placeholder.com/150?text=Actor' }} 
                style={styles.avatar} 
              />
            </View>
            <ThemeText style={styles.movieCount}>{movies.length} Movies</ThemeText>
            <View style={styles.metaRow}>
              <View style={styles.imdbTag}>
                <ThemeText style={styles.imdbTagLogo}>IMDb</ThemeText>
                <ThemeText style={styles.imdbTagText}>Top 67</ThemeText>
              </View>
              <ThemeText style={styles.metaDot}>•</ThemeText>
              <ThemeText style={styles.metaText}>
                {detail?.known_for_department || 'Actor'}, Producer, Writer
              </ThemeText>
            </View>

            <View style={styles.socialRow}>
              <TouchableOpacity style={styles.socialIcon}>
                <Globe color={Colors.primary} size={20} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialIcon}>
                <Share2 color={Colors.primary} size={20} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialIcon}>
                <Mail color={Colors.primary} size={20} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Tab System */}
        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={styles.tab} 
            onPress={() => setActiveTab('filmography')}
          >
            <ThemeText style={[styles.tabText, activeTab === 'filmography' && styles.activeTabText]}>
              Filmography
            </ThemeText>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.tab} 
            onPress={() => setActiveTab('biography')}
          >
            <ThemeText style={[styles.tabText, activeTab === 'biography' && styles.activeTabText]}>
              Biography
            </ThemeText>
          </TouchableOpacity>
          <Animated.View 
            style={[
              styles.tabIndicator, 
              { transform: [{ translateX: tabIndicatorAnim }] }
            ]} 
          />
          <View style={styles.tabUnderline} />
        </View>

        {/* Content */}
        {activeTab === 'filmography' ? (
          <View style={styles.filmographyGrid}>
            {sortedMovies.slice(0, 12).map((movie: any) => (
              <TouchableOpacity key={movie.id} style={styles.movieCard} onPress={() => navigateToDetail(movie)}>
                <View style={styles.posterContainer}>
                  <Image source={{ uri: posterUrl(movie.poster_path) || 'https://via.placeholder.com/300x450?text=No+Poster' }} style={styles.poster} />
                  <View style={styles.imdbBadge}>
                    <ThemeText style={styles.imdbBadgeLogo}>IMDb</ThemeText>
                    <ThemeText style={styles.imdbRating}>{formatRating(movie.vote_average || 0)}</ThemeText>
                  </View>
                </View>
                <ThemeText style={styles.movieTitle} numberOfLines={1}>{movie.title || movie.name}</ThemeText>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.bioContainer}>
            <ThemeText 
              style={styles.bioText} 
              numberOfLines={isBioExpanded ? undefined : 6}
            >
              {detail?.biography || 'No biography available for this actor.'}
            </ThemeText>
            {!isBioExpanded && detail?.biography && (
              <TouchableOpacity onPress={() => setIsBioExpanded(true)}>
                <ThemeText style={styles.viewMoreText}>View More</ThemeText>
              </TouchableOpacity>
            )}

            <View style={styles.galleryHeader}>
              <ThemeText style={styles.galleryTitle}>Gallery</ThemeText>
              {gallery.length > 0 && (
                <TouchableOpacity onPress={() => setShowAllGallery((prev) => !prev)} activeOpacity={0.8}>
                  <ThemeText style={styles.seeAllText}>{showAllGallery ? 'Show less' : 'See all'}</ThemeText>
                </TouchableOpacity>
              )}
            </View>

            {showAllGallery ? (
              <View style={styles.galleryGridAll}>
                {gallery.map((img: any, index: number) => (
                  <Image
                    key={index}
                    source={{ uri: avatarUrl(img.file_path) || 'https://via.placeholder.com/300?text=Image' }}
                    style={styles.galleryGridAllItem}
                  />
                ))}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.galleryList}>
                {gallery.map((img: any, index: number) => (
                  <Image 
                    key={index} 
                    source={{ uri: avatarUrl(img.file_path) || 'https://via.placeholder.com/300?text=Image' }} 
                    style={styles.galleryItem} 
                  />
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  headerBackground: {
    width: width,
    justifyContent: 'flex-end',
  },
  navHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  profileInfo: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  avatarWrapper: {
    padding: 4,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  movieCount: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  metaDot: {
    color: '#828282',
    marginHorizontal: 8,
  },
  metaText: {
    color: '#BBB',
    fontSize: 12,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 16,
  },
  socialIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 10,
    position: 'relative',
    paddingHorizontal: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tabText: {
    color: '#828282',
    fontSize: 16,
    fontWeight: '600',
  },
  activeTabText: {
    color: Colors.primary,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    width: width > 40 ? (width - 40) / 2 : 0,
    height: 3,
    backgroundColor: Colors.primary,
    borderRadius: 2,
    zIndex: 1,
  },
  filmographyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    paddingTop: 20,
    justifyContent: 'space-between',
  },
  movieCard: {
    width: width > 45 ? (width - 45) / 2 : width / 2,
    marginBottom: 20,
  },
  posterContainer: {
    width: '100%',
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1E2127',
    marginBottom: 8,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  imdbBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5C518',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  imdbBadgeLogo: {
    color: '#000',
    fontSize: 9,
    fontWeight: '900',
    marginRight: 4,
  },
  imdbRating: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  imdbTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  imdbTagLogo: {
    backgroundColor: '#F5C518',
    color: '#000',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    fontSize: 10,
    fontWeight: '900',
  },
  imdbTagText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  movieTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  bioContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  bioText: {
    color: '#BBB',
    fontSize: 14,
    lineHeight: 22,
  },
  viewMoreText: {
    color: '#2496FF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  galleryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 16,
  },
  galleryTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  seeAllText: {
    color: '#2496FF',
    fontSize: 14,
    fontWeight: '600',
  },
  galleryList: {
    marginHorizontal: -20,
    paddingLeft: 20,
  },
  galleryItem: {
    width: 140,
    height: 200,
    borderRadius: 16,
    marginRight: 12,
  },
  galleryGridAll: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  galleryGridAllItem: {
    width: (width - 60) / 3,
    height: 150,
    borderRadius: 12,
    backgroundColor: '#1A1C22',
  },
});

export default ActorProfileScreen;
