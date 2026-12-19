import React, { useState, useCallback } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  Dimensions, 
  Platform,
  StatusBar,
  Share,
  Alert
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  ChevronLeft, 
  Heart, 
  Play, 
  Share2, 
  Info, 
  Star as StarIcon, 
  Users, 
  Image as ImageIcon,
  Clock,
  Calendar,
  Languages
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useMovieDetail, useCredits, useVideos, useMovieImages } from '../hooks/useTMDB';
import { posterUrl, avatarUrl, releaseYear, formatRating, backdropUrl, pickMovieLogoUrl } from '../services/tmdb';
import YoutubePlayer from 'react-native-youtube-iframe';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const TrailerScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'info' | 'cast' | 'gallery'>('info');
  const [liked, setLiked] = useState(false);

  const movieId: number = route.params?.movieId ?? route.params?.movie?.id;
  const mediaType = 'movie';

  const { data: detail, loading: detailLoading } = useMovieDetail(movieId, mediaType);
  const { data: credits } = useCredits(movieId, mediaType);
  const { data: videos } = useVideos(movieId, mediaType);
  const { data: images } = useMovieImages(movieId, mediaType);

  const trailer = videos?.results?.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );

  const topCast = credits?.cast?.slice(0, 12) ?? [];
  const galleryImages = images?.backdrops?.slice(0, 12) ?? [];
  const movieLogoUrl = pickMovieLogoUrl(images);

  const title       = detail?.title ?? route.params?.movie?.title ?? 'Trailer';
  const synopsis    = detail?.overview ?? '';
  const genres      = detail?.genres?.map((g: any) => g.name) ?? [];
  const releaseDate = detail?.release_date ?? '';
  const runtime     = detail?.runtime ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m` : null;

  const handleShare = async () => {
    try {
      const shareUrl = `https://www.themoviedb.org/movie/${movieId}`;
      const appDownloadUrl = 'https://github.com/Gaurav1000m/Ava-Cinema/releases';
      const shareMessage = `Check out the trailer for "${title}" on AVA Cinema!\n\nWatch here: ${shareUrl}\nDownload AVA App: ${appDownloadUrl}`;
      
      await Share.share({
        title: title,
        message: shareMessage,
        url: appDownloadUrl,
      });
    } catch (error: any) {
      Alert.alert('Share Error', error.message);
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'info':
        return (
          <Animated.View entering={FadeIn.duration(400)} style={styles.tabContent}>
            <ThemeText style={styles.sectionHeader}>Synopsis</ThemeText>
            <ThemeText style={styles.synopsisText}>{synopsis || 'No synopsis available for this title.'}</ThemeText>
            
            <ThemeText style={[styles.sectionHeader, { marginTop: 25 }]}>Genres</ThemeText>
            <View style={styles.genreContainer}>
              {genres.map((g: string, i: number) => (
                <View key={i} style={styles.genreBadge}>
                  <ThemeText style={styles.genreText}>{g}</ThemeText>
                </View>
              ))}
            </View>

            <View style={styles.additionalInfo}>
               <View style={styles.infoRow}>
                  <Languages size={16} color="rgba(255,255,255,0.4)" />
                  <ThemeText style={styles.infoLabel}>Language:</ThemeText>
                  <ThemeText style={styles.infoValue}>{detail?.original_language?.toUpperCase() || 'EN'}</ThemeText>
               </View>
               <View style={styles.infoRow}>
                  <Calendar size={16} color="rgba(255,255,255,0.4)" />
                  <ThemeText style={styles.infoLabel}>Release:</ThemeText>
                  <ThemeText style={styles.infoValue}>{releaseDate || 'TBA'}</ThemeText>
               </View>
            </View>
          </Animated.View>
        );
      case 'cast':
        return (
          <Animated.View entering={FadeIn.duration(400)} style={styles.tabContent}>
            <View style={styles.castGrid}>
              {topCast.map((p, index) => {
                const img = avatarUrl(p.profile_path);
                return (
                  <Animated.View 
                    entering={FadeInDown.delay(index * 50)}
                    key={p.id} 
                    style={styles.castCard}
                  >
                    <View style={styles.castImageWrapper}>
                      {img ? (
                        <Image source={{ uri: img }} style={styles.castImage} />
                      ) : (
                        <View style={[styles.castImage, styles.noAvatar]}>
                          <ThemeText style={{ fontSize: 24 }}>👤</ThemeText>
                        </View>
                      )}
                    </View>
                    <ThemeText style={styles.castName} numberOfLines={1}>{p.name}</ThemeText>
                    <ThemeText style={styles.castRole} numberOfLines={1}>{p.character}</ThemeText>
                  </Animated.View>
                );
              })}
            </View>
          </Animated.View>
        );
      case 'gallery':
        return (
          <Animated.View entering={FadeIn.duration(400)} style={styles.tabContent}>
            <View style={styles.galleryGrid}>
              {galleryImages.map((img, i) => (
                <TouchableOpacity key={i} style={styles.galleryItem} activeOpacity={0.9}>
                  <Image
                    source={{ uri: `https://image.tmdb.org/t/p/w500${img.file_path}` }}
                    style={styles.galleryImage}
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.3)']}
                    style={StyleSheet.absoluteFill}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Immersive Background Blur */}
      <Image 
        source={{ uri: backdropUrl(detail?.backdrop_path || route.params?.movie?.backdrop_path) || 'https://via.placeholder.com/1280x720' }} 
        style={[StyleSheet.absoluteFill, { opacity: 0.4 }]} 
      />
      <BlurView intensity={100} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.85)' }]} />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header Navigation */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <BlurView intensity={20} tint="light" style={styles.backBtnBlur}>
              <ChevronLeft color="#FFF" size={24} />
            </BlurView>
          </TouchableOpacity>
          <ThemeText style={styles.headerTitle} numberOfLines={1}>Watch Trailer</ThemeText>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <BlurView intensity={20} tint="light" style={styles.backBtnBlur}>
              <Share2 color="#FFF" size={20} />
            </BlurView>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Main Video Section */}
          <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.videoContainer}>
            {trailer ? (
              <View style={styles.playerWrapper}>
                {Platform.OS === 'web' ? (
                  React.createElement('iframe', {
                    src: `https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`,
                    style: {
                      width: '100%',
                      height: Math.min((width - 40) * 9 / 16, 520),
                      border: 'none',
                    },
                    allowFullScreen: true,
                    allow: 'autoplay; encrypted-media; picture-in-picture',
                  })
                ) : (
                  <YoutubePlayer
                    height={(width - 40) * 9 / 16}
                    play={true}
                    videoId={trailer.key}
                    webViewProps={{
                      allowsFullscreenVideo: true,
                    }}
                  />
                )}
              </View>
            ) : (
              <View style={styles.noTrailer}>
                {detail?.backdrop_path ? (
                  <Image source={{ uri: backdropUrl(detail.backdrop_path) }} style={StyleSheet.absoluteFill} />
                ) : null}
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={StyleSheet.absoluteFill} />
                <ActivityIndicator color={Colors.primary} size="large" />
                <ThemeText style={styles.noTrailerText}>
                  {detailLoading ? 'Searching for trailers...' : 'Trailer unavailable for this title'}
                </ThemeText>
              </View>
            )}
          </Animated.View>

          {/* Movie Meta Information */}
          <View style={styles.infoSection}>
             <Animated.View entering={FadeInDown.delay(200).springify()}>
                {movieLogoUrl ? (
                  <View style={styles.movieLogoWrap}>
                    <Image
                      source={{ uri: movieLogoUrl }}
                      style={styles.movieLogoImg}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <ThemeText style={styles.movieTitle}>{title}</ThemeText>
                )}
                
                <View style={styles.metaBadgeRow}>
                   <View style={styles.premiumBadge}>
                      <StarIcon size={14} color="#FFD700" fill="#FFD700" />
                      <ThemeText style={styles.ratingText}>{formatRating(detail?.vote_average || 0)}</ThemeText>
                   </View>
                   {runtime && (
                     <View style={styles.metaItem}>
                        <Clock size={14} color="rgba(255,255,255,0.5)" />
                        <ThemeText style={styles.metaLabel}>{runtime}</ThemeText>
                     </View>
                   )}
                   <View style={styles.metaItem}>
                      <Calendar size={14} color="rgba(255,255,255,0.5)" />
                      <ThemeText style={styles.metaLabel}>{releaseYear(releaseDate)}</ThemeText>
                   </View>
                </View>
             </Animated.View>

             {/* Tab Navigation */}
             <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.tabContainer}>
                <TouchableOpacity 
                  style={[styles.tabBtn, activeTab === 'info' && styles.activeTabBtn]} 
                  onPress={() => setActiveTab('info')}
                >
                  <ThemeText style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>About</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tabBtn, activeTab === 'cast' && styles.activeTabBtn]} 
                  onPress={() => setActiveTab('cast')}
                >
                  <ThemeText style={[styles.tabText, activeTab === 'cast' && styles.activeTabText]}>Cast</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tabBtn, activeTab === 'gallery' && styles.activeTabBtn]} 
                  onPress={() => setActiveTab('gallery')}
                >
                  <ThemeText style={[styles.tabText, activeTab === 'gallery' && styles.activeTabText]}>Media</ThemeText>
                </TouchableOpacity>
             </Animated.View>

             {/* Tab Body */}
             <View style={styles.tabBody}>
                {detailLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator color={Colors.primary} />
                  </View>
                ) : (
                  renderTabContent()
                )}
             </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090A0D' },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 60,
    zIndex: 10,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 15,
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  backBtnBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  shareBtn: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  scrollContent: { paddingBottom: 40 },
  videoContainer: {
    marginTop: 10,
    marginHorizontal: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
  },
  playerWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    justifyContent: 'center',
  },
  noTrailer: {
    width: '100%',
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16181D',
  },
  noTrailerText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 15,
  },
  infoSection: {
    paddingHorizontal: 25,
    paddingTop: 30,
  },
  movieTitle: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 15,
    letterSpacing: -0.5,
  },
  movieLogoWrap: {
    height: 68,
    width: '100%',
    marginBottom: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  movieLogoImg: {
    width: '78%',
    height: '100%',
  },
  metaBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 35,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,215,0,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  ratingText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '800',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    padding: 5,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 16,
  },
  activeTabBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tabText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: '700',
  },
  activeTabText: {
    color: '#FFF',
  },
  tabBody: {
    minHeight: 300,
  },
  tabContent: {
    flex: 1,
  },
  sectionHeader: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  synopsisText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '500',
  },
  genreContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreBadge: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  genreText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '700',
  },
  additionalInfo: {
    marginTop: 30,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    padding: 20,
    gap: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '600',
    width: 70,
  },
  infoValue: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  castGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    justifyContent: 'space-between',
  },
  castCard: {
    width: (width - 65) / 2,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  castImageWrapper: {
    width: 70,
    height: 70,
    borderRadius: 35,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 2,
  },
  castImage: {
    width: '100%',
    height: '100%',
    borderRadius: 33,
  },
  noAvatar: {
    backgroundColor: '#1A1C22',
    justifyContent: 'center',
    alignItems: 'center',
  },
  castName: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  castRole: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '600',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  galleryItem: {
    width: (width - 62) / 2,
    height: 100,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1A1C22',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  loadingContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default TrailerScreen;
