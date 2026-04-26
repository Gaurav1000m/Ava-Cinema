import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  Dimensions,
  Platform,
  Share,
  Alert,
  Modal,
  Linking
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  ChevronLeft, 
  MoreHorizontal, 
  Play, 
  Bookmark, 
  Share2, 
  Star as StarIcon, 
  Clock,
  Calendar,
  Info
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { 
  fetchMovieDetail, 
  fetchCredits, 
  fetchSimilar, 
  posterUrl, 
  avatarUrl, 
  releaseYear, 
  formatRating, 
  backdropUrl 
} from '../services/tmdb';
import { useWatchlist } from '../context/WatchlistContext';
import { useLanguage } from '../context/LanguageContext';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { triggerLight, triggerSuccess, triggerSelection } from '../utils/haptics';
import { MovieCardSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';

const { width, height } = Dimensions.get('window');

const MovieDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { 
    addToWatchlist, 
    removeFromWatchlist, 
    isInWatchlist, 
    isWatched, 
    toggleWatched,
    addToHistory 
  } = useWatchlist();
  const { t } = useLanguage();
  
  const initialMovie = route.params?.movie;
  const movieId = initialMovie?.id;

  const [movieDetail, setMovieDetail] = useState<any>(initialMovie);
  const [cast, setCast] = useState<any[]>([]);
  const [similar, setSimilar] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const isSaved = isInWatchlist(movieId);
  const isWatchedMovie = isWatched(movieId);

  const toggleSave = () => {
    triggerSelection();
    if (isSaved) {
      removeFromWatchlist(movieId);
    } else {
      triggerSuccess();
      addToWatchlist({
        id: movieId,
        title: movieDetail?.title || initialMovie?.title,
        poster_path: movieDetail?.poster_path || initialMovie?.poster_path,
        vote_average: movieDetail?.vote_average || initialMovie?.vote_average,
        release_date: movieDetail?.release_date || initialMovie?.release_date,
        overview: movieDetail?.overview || initialMovie?.overview,
      });
    }
  };

  // Function to handle movie sharing
  const handleShare = async () => {
    try {
      const movieTitle = movieDetail?.title || initialMovie?.title || 'this movie';
      const shareUrl = `https://www.themoviedb.org/movie/${movieId}`;
      const message = `Check out "${movieTitle}" on Ava Devloped by Gaurav Tanwar!\n\n${movieDetail?.overview?.slice(0, 100) || ''}...\n\nWatch here: ${shareUrl}`;
      
      await Share.share({
        message,
        url: shareUrl,
        title: movieTitle,
      });
      
    } catch (error: any) {
      Alert.alert('Share Error', error.message);
    }
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `https://www.themoviedb.org/movie/${movieId}`;
      await Share.share({
        message: shareUrl,
        url: shareUrl,
      });
      setOptionsVisible(false);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleOpenInBrowser = () => {
    const url = `https://www.themoviedb.org/movie/${movieId}`;
    Linking.openURL(url);
    setOptionsVisible(false);
  };

  const handleMoreOptions = () => {
    setOptionsVisible(true);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [detailRes, creditsRes, similarRes] = await Promise.all([
        fetchMovieDetail(movieId).catch((err) => { throw err; }),
        fetchCredits(movieId).catch(() => null),
        fetchSimilar(movieId).catch(() => null),
      ]);
      
      if (detailRes) setMovieDetail(detailRes);
      if (creditsRes?.cast) setCast(creditsRes.cast.slice(0, 10));
      if (similarRes?.results) setSimilar(similarRes.results.slice(0, 10));
    } catch (error: any) {
      console.error("Failed to load movie details", error);
      setError(error.message || "Failed to load movie details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!movieId) return;
    loadData();
  }, [movieId]);

  const rating = formatRating(movieDetail?.vote_average || initialMovie?.vote_average || 0);
  const year = releaseYear(movieDetail?.release_date || initialMovie?.release_date);
  const runtime = movieDetail?.runtime 
    ? `${Math.floor(movieDetail.runtime / 60)}h ${movieDetail.runtime % 60}m` 
    : '2h 15m';

  if (loading && !movieDetail) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <MovieCardSkeleton style={{ width: width, height: height * 0.4 }} />
        <View style={{ padding: 20 }}>
          <View style={{ height: 30, width: '70%', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, marginBottom: 20 }} />
          <View style={{ height: 100, width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8 }} />
        </View>
      </View>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadData} />;
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.surface, Colors.bg]}
        style={StyleSheet.absoluteFill}
      />
      
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
      >
        {/* Immersive Backdrop */}
         <View style={[styles.backdropContainer, { height: 720 }]}>
            <Image 
              source={{ uri: backdropUrl(movieDetail?.backdrop_path || movieDetail?.poster_path) }} 
              style={styles.backdropImage} 
            />
            <LinearGradient
              colors={['rgba(15,17,22,0.1)', 'rgba(15,17,22,0.5)', '#0F1116']}
              style={styles.backdropGradient}
            />
           
           {/* Centered Poster Card */}
           <View style={[styles.centeredPosterContainer, { top: 150 }]}>
              <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.posterWrapper}>
                 <Image 
                   source={{ uri: posterUrl(movieDetail?.poster_path || movieDetail?.backdrop_path) }} 
                   style={styles.mainPoster} 
                 />
              </Animated.View>
           </View>

           <View style={styles.backdropInfo}>
              <Animated.View entering={FadeInDown.delay(300)}>
                <ThemeText 
                  style={[styles.title, { textAlign: 'center' }]} 
                  numberOfLines={2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                   {movieDetail?.title || movieDetail?.name}
                </ThemeText>
                
                <View style={[styles.metaRow, { justifyContent: 'center' }]}>
                   <View style={styles.ratingBadge}>
                      <StarIcon size={14} color="#FFD700" fill="#FFD700" />
                      <ThemeText style={styles.ratingText}>{rating}</ThemeText>
                   </View>
                   <View style={styles.dot} />
                   <ThemeText style={styles.metaText}>{year}</ThemeText>
                   <View style={styles.dot} />
                   <ThemeText style={styles.metaText}>{runtime}</ThemeText>
                </View>

                <View style={[styles.genresRow, { justifyContent: 'center' }]}>
                   {movieDetail?.genres?.slice(0, 3).map((g: any) => (
                     <View key={g.id} style={styles.genreTag}>
                        <ThemeText style={styles.genreText}>{g.name}</ThemeText>
                     </View>
                   ))}
                </View>
              </Animated.View>
           </View>
        </View>

        {/* Primary Action Bar */}
        <View style={styles.mainActionContainer}>
           <TouchableOpacity 
             style={styles.watchMovieBtn}
             onPress={() => {
               triggerLight();
               addToHistory(movieDetail || initialMovie);
               navigation.navigate('WatchMovie', { movieId });
             }}
             activeOpacity={0.8}
           >
               <LinearGradient
                colors={[Colors.primary, '#0056b3']}
                style={styles.playBtnGradient}
              >
                 <Play color="#FFF" size={20} fill="#FFF" />
                 <ThemeText style={styles.playBtnText}>{t('watchMovie')} </ThemeText>
              </LinearGradient>
           </TouchableOpacity>

           <View style={styles.actionGrid}>
              <TouchableOpacity style={styles.actionGridItem} onPress={() => navigation.navigate('Trailer', { movieId })}>
                 <BlurView intensity={15} tint="dark" style={styles.actionGridBlur}>
                    <Play color="#FFF" size={18} />
                    <ThemeText style={styles.actionGridText}>{t('trailer')}</ThemeText>
                 </BlurView>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionGridItem} onPress={toggleSave}>
                 <BlurView intensity={15} tint="dark" style={styles.actionGridBlur}>
                    <Bookmark color={isSaved ? Colors.primary : '#FFF'} fill={isSaved ? Colors.primary : 'transparent'} size={18} />
                    <ThemeText style={styles.actionGridText}>{isSaved ? t('saved') : t('watchlist')}</ThemeText>
                 </BlurView>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionGridItem} onPress={handleShare}>
                 <BlurView intensity={15} tint="dark" style={styles.actionGridBlur}>
                    <Share2 color="#FFF" size={18} />
                    <ThemeText style={styles.actionGridText}>{t('share')}</ThemeText>
                 </BlurView>
              </TouchableOpacity>
           </View>
        </View>

        {/* Storyline */}
        <View style={styles.section}>
           <ThemeText style={styles.sectionTitle}>{t('storyline')}</ThemeText>
           <ThemeText style={styles.description}>
              {movieDetail?.overview || 'No description available for this title.'}
           </ThemeText>
        </View>

        {/* Cast Section */}
        <View style={styles.section}>
           <View style={styles.sectionHeader}>
              <ThemeText style={styles.sectionTitle}>{t('cast')}</ThemeText>
              <TouchableOpacity>
                 <ThemeText style={styles.viewAll}>{t('viewAll')}</ThemeText>
              </TouchableOpacity>
           </View>
           <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.castList}>
              {cast.map((actor) => (
                <TouchableOpacity 
                  key={actor.id} 
                  style={styles.castItem}
                  onPress={() => navigation.navigate('ActorProfile', { actorId: actor.id, actorName: actor.name })}
                >
                  <View style={[styles.avatarWrapper, { borderColor: Colors.primary }]}>
                    <Image 
                      source={{ uri: avatarUrl(actor.profile_path) }} 
                      style={styles.avatar} 
                    />
                  </View>
                  <ThemeText style={styles.actorName} numberOfLines={1}>{actor.name}</ThemeText>
                  <ThemeText style={styles.actorRole} numberOfLines={1}>{actor.character}</ThemeText>
                </TouchableOpacity>
              ))}
           </ScrollView>
        </View>

        {/* More Like This */}
        <View style={[styles.section, { marginBottom: 100 }]}>
           <ThemeText style={styles.sectionTitle}>{t('moreLikeThis')}</ThemeText>
           <View style={styles.similarGrid}>
              {similar.map((item) => (
                <TouchableOpacity 
                  key={item.id} 
                  style={styles.similarCard}
                  onPress={() => navigation.push('MovieDetail', { movie: item })}
                >
                  <Image source={{ uri: posterUrl(item.poster_path || item.backdrop_path) }} style={styles.similarImage} />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.6)']}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.similarRating}>
                     <StarIcon size={10} color="#FFD700" fill="#FFD700" />
                     <ThemeText style={styles.similarRatingText}>{formatRating(item.vote_average)}</ThemeText>
                  </View>
                </TouchableOpacity>
              ))}
           </View>
        </View>
      </ScrollView>

      {/* Floating Header */}
      <View style={[styles.floatingHeader, { top: insets.top + 10 }]}>
         <TouchableOpacity 
           style={styles.headerBtn} 
           onPress={() => {
             triggerLight();
             navigation.goBack();
           }}
         >
            <BlurView intensity={20} tint="dark" style={styles.headerBtnBlur}>
               <ChevronLeft color="#FFF" size={24} />
            </BlurView>
         </TouchableOpacity>
         
         <TouchableOpacity style={styles.headerBtn} onPress={handleMoreOptions}>
            <BlurView intensity={20} tint="dark" style={styles.headerBtnBlur}>
               <MoreHorizontal color="#FFF" size={24} />
            </BlurView>
         </TouchableOpacity>
      </View>

      {/* Advanced Options Bottom Sheet */}
      <Modal
        visible={optionsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setOptionsVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setOptionsVisible(false)}
        >
          <BlurView intensity={40} tint="dark" style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            
            <ThemeText style={styles.sheetTitle}>{t('advancedOptions')}</ThemeText>
            
            <View style={styles.sheetOptions}>
              <TouchableOpacity 
                style={styles.sheetItem} 
                onPress={() => { toggleSave(); setOptionsVisible(false); }}
              >
                <View style={[styles.sheetIconWrapper, { backgroundColor: isSaved ? 'rgba(0,102,255,0.15)' : 'rgba(255,255,255,0.05)' }]}>
                  <Bookmark color={isSaved ? Colors.primary : '#FFF'} size={20} fill={isSaved ? Colors.primary : 'transparent'} />
                </View>
                <ThemeText style={styles.sheetItemText}>{isSaved ? t('removeFromLibrary') : t('addToLibrary')}</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.sheetItem} 
                onPress={() => { toggleWatched(movieDetail || initialMovie); setOptionsVisible(false); }}
              >
                <View style={[styles.sheetIconWrapper, { backgroundColor: isWatchedMovie ? 'rgba(0,255,102,0.15)' : 'rgba(255,255,255,0.05)' }]}>
                  <Play color={isWatchedMovie ? '#00FF66' : '#FFF'} size={20} fill={isWatchedMovie ? '#00FF66' : 'transparent'} />
                </View>
                <ThemeText style={styles.sheetItemText}>{isWatchedMovie ? t('markAsUnwatched') : t('markAsWatched')}</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity style={styles.sheetItem} onPress={handleCopyLink}>
                <View style={styles.sheetIconWrapper}>
                  <Clock color="#FFF" size={20} />
                </View>
                <ThemeText style={styles.sheetItemText}>{t('copyShareLink')}</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity style={styles.sheetItem} onPress={handleOpenInBrowser}>
                <View style={styles.sheetIconWrapper}>
                  <Calendar color="#FFF" size={20} />
                </View>
                <ThemeText style={styles.sheetItemText}>{t('viewOnTMDB')}</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.sheetItem} 
                onPress={() => { setOptionsVisible(false); Alert.alert("Reported", "Thank you for your feedback!"); }}
              >
                <View style={styles.sheetIconWrapper}>
                  <Share2 color="#FFF" size={20} />
                </View>
                <ThemeText style={styles.sheetItemText}>{t('reportIssue')}</ThemeText>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.closeSheetBtn} 
              onPress={() => setOptionsVisible(false)}
            >
              <ThemeText style={styles.closeSheetText}>{t('close')}</ThemeText>
            </TouchableOpacity>
          </BlurView>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingBottom: 50 },
  backdropContainer: {
    width: '100%',
    height: 720,
    position: 'relative',
  },
  backdropImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  backdropGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  backdropInfo: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  centeredPosterContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  posterWrapper: {
    width: width * 0.68, 
    height: (width * 0.68) * 1.5,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#1A1A1A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 25 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 30,
  },
  mainPoster: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 8,
    letterSpacing: -0.5,
    textAlign: 'center',
    lineHeight: 30,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  ratingText: {
    color: '#FFD700',
    fontSize: 13,
    fontWeight: '800',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 10,
  },
  metaText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    fontWeight: '600',
  },
  genresRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  genreTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  genreText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '700',
  },
  playBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  playBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  mainActionContainer: {
    paddingHorizontal: 25,
    marginTop: 25,
    gap: 15,
  },
  watchMovieBtn: {
    height: 64,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  actionGridItem: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionGridBlur: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  actionGridText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
  },
  iconBtnBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  section: {
    marginTop: 30,
    paddingHorizontal: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },
  viewAll: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  description: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  castList: {
    gap: 15,
    paddingRight: 20,
  },
  castItem: {
    alignItems: 'center',
    width: 75,
  },
  avatarWrapper: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 2,
    marginBottom: 8,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  actorName: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  actorRole: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 2,
  },
  similarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    justifyContent: 'space-between',
  },
  similarCard: {
    width: (width - 65) / 2,
    height: 260,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#1A1A1A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  similarImage: {
    width: '100%',
    height: '100%',
  },
  similarRating: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  similarRatingText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '800',
  },
  floatingHeader: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 100,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  headerBtnBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  bottomSheet: {
    backgroundColor: 'rgba(15, 17, 22, 0.95)',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 24,
    textAlign: 'center',
  },
  sheetOptions: {
    gap: 12,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  sheetIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  sheetItemText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  closeSheetBtn: {
    marginTop: 20,
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  closeSheetText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default MovieDetailScreen;
