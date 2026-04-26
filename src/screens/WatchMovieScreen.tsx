import React, { useState, useEffect, useCallback } from 'react';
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
  Languages,
  Maximize2,
  RefreshCcw,
  Zap,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useMovieDetail, useCredits, useVideos, useMovieImages } from '../hooks/useTMDB';
import { posterUrl, avatarUrl, releaseYear, formatRating, backdropUrl } from '../services/tmdb';
import { WebView } from 'react-native-webview';
import { useWatchlist } from '../context/WatchlistContext';
import { useLanguage } from '../context/LanguageContext';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const WatchMovieScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'info' | 'cast' | 'gallery'>('info');
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(false);
  const [selectedServer, setSelectedServer] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);
  const { t } = useLanguage();

  const SERVERS = [
    { id: 0, name: 'Nexus Prime', provider: 'VidLink Premium', url: (id: number) => `https://vidlink.pro/movie/${id}?primaryColor=007AFF&icons=vid&autoplay=false`, quality: '4K', speed: 'Fast' },
    { id: 1, name: 'Solaris', provider: 'VidSrc ICU', url: (id: number) => `https://vidsrc.icu/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 2, name: 'Luna', provider: 'VidSrc ME', url: (id: number) => `https://vidsrc.me/embed/movie?tmdb=${id}`, quality: '1080p', speed: 'Stable' },
    { id: 3, name: 'Aether', provider: 'VidKing', url: (id: number) => `https://www.vidking.net/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 4, name: 'Astra', provider: '2Embed Skin', url: (id: number) => `https://www.2embed.skin/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 5, name: 'Nova', provider: '2Embed CC', url: (id: number) => `https://www.2embed.cc/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 6, name: 'Titan Alpha', provider: 'VidSrc WTF 1', url: (id: number) => `https://vidsrc.wtf/api/1/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 7, name: 'Titan Beta', provider: 'VidSrc WTF 2', url: (id: number) => `https://vidsrc.wtf/api/2/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 8, name: 'Titan Gamma', provider: 'VidSrc WTF 3', url: (id: number) => `https://vidsrc.wtf/api/3/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 9, name: 'Titan Delta', provider: 'VidSrc WTF 4', url: (id: number) => `https://vidsrc.wtf/api/4/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 10, name: 'Nebula', provider: 'VidSrc MOV', url: (id: number) => `https://vidsrc.mov/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 11, name: 'Zenith I', provider: 'VidZee 1', url: (id: number) => `https://player.vidzee.wtf/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 12, name: 'Zenith II', provider: 'VidZee 2', url: (id: number) => `https://player.vidzee.wtf/v2/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 13, name: 'Quasar', provider: 'VidRock', url: (id: number) => `https://vidrock.net/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 14, name: 'Pulsar', provider: 'VidNest', url: (id: number) => `https://vidnest.fun/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 15, name: 'Infinity', provider: '111Movies', url: (id: number) => `https://www.111movies.net/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 16, name: 'Void', provider: 'MoviesAPI', url: (id: number) => `https://moviesapi.to/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 17, name: 'Prism', provider: 'Vidsrc PRO', url: (id: number) => `https://vidsrc.pro/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 18, name: 'Omni', provider: 'SuperEmbed', url: (id: number) => `https://multiembed.mov/?video_id=${id}&tmdb=1`, quality: '1080p', speed: 'Fast' },
    { id: 19, name: 'Galaxy', provider: 'Drive Movie', url: (id: number) => `https://drive.movie/embed/movie/${id}`, quality: '1080p', speed: 'Stable' },
    { id: 20, name: 'Matrix', provider: 'AutoEmbed', url: (id: number) => `https://autoembed.to/movie/tmdb/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 21, name: 'Vector', provider: 'Vidsrc VIP', url: (id: number) => `https://vidsrc.vip/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 22, name: 'Stream-X', provider: 'Embed Stream', url: (id: number) => `https://embed.stream/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 23, name: 'Flow', provider: 'Vidsrc Stream', url: (id: number) => `https://vidsrc.stream/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
  ];

  const movieId: number = route.params?.movieId ?? route.params?.movie?.id;
  const tmdbId = movieId;

  const { data: detail, loading: detailLoading } = useMovieDetail(movieId);
  const { data: credits } = useCredits(movieId);
  const { data: images } = useMovieImages(movieId);
  const { addToHistory } = useWatchlist();

  useEffect(() => {
    if (detail) {
      addToHistory(detail);
    }
  }, [detail]);

  const topCast = credits?.cast?.slice(0, 12) ?? [];
  const galleryImages = images?.backdrops?.slice(0, 12) ?? [];

  // Advanced Ad-Blocking Script
  const injectedJS = `
    (function() {
      // Skip for 111movies as it has aggressive anti-adblock
      if (window.location.href.includes('111movies')) return;

      // 1. Block Popups/Pop-unders & Redirects
      const originalOpen = window.open;
      window.open = function() { return null; };
      window.alert = function() { return null; };
      
      // Prevent top-level navigation redirects
      window.onbeforeunload = null;
      Object.defineProperty(window, 'onbeforeunload', {
          configurable: false,
          writeable: false,
          value: function() { return null; }
      });

      // 2. Comprehensive Ad & Overlay Removal
      const adSelectors = [
        '.ad-container', '.adsbygoogle', '[id^="ad-"]', 
        'iframe[src*="ads"]', 'iframe[src*="ad-"]',
        '.overlay-ad', '#over_container', '#overlay',
        '.popunder', '.popup', '[id*="propeller"]',
        'a[href*="betting"]', 'a[href*="casino"]',
        '[class*="ad-"]', '[id*="ad-"]', '.close-ad',
        '#vrt-ads', '.mgid-ads', '.ad-box'
      ];

      const cleanDOM = () => {
        adSelectors.forEach(selector => {
          document.querySelectorAll(selector).forEach(el => {
            el.style.display = 'none';
            el.remove();
          });
        });
        
        // Target high z-index overlays that block interactions
        const allElements = document.querySelectorAll('div, section, aside, span');
        allElements.forEach(el => {
          const style = window.getComputedStyle(el);
          if (style.position === 'absolute' || style.position === 'fixed') {
            const zIndex = parseInt(style.zIndex);
            if (zIndex > 999) {
              // Hide everything above standard UI levels except video elements
              if (!el.querySelector('video') && !el.querySelector('iframe')) {
                 el.style.display = 'none';
                 el.style.pointerEvents = 'none';
              }
            }
          }
        });
      };

      // Periodic check and MutationObserver for dynamic ads
      cleanDOM();
      if (document.body) {
        const observer = new MutationObserver(cleanDOM);
        observer.observe(document.body, { childList: true, subtree: true });
      } else {
        const checkBody = setInterval(() => {
          if (document.body) {
            const observer = new MutationObserver(cleanDOM);
            observer.observe(document.body, { childList: true, subtree: true });
            clearInterval(checkBody);
          }
        }, 100);
      }
      setInterval(cleanDOM, 2000);
    })();
    true;
  `;

  const title       = detail?.title ?? route.params?.movie?.title ?? 'Streaming';
  const synopsis    = detail?.overview ?? '';
  const genres      = detail?.genres?.map((g: any) => g.name) ?? [];
  const releaseDate = detail?.release_date ?? '';
  const runtime     = detail?.runtime ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m` : null;

  const currentServer = SERVERS[selectedServer];
  const streamUrl = currentServer.url(tmdbId);

  const handleServerChange = (index: number) => {
    if (index === selectedServer) return;
    
    // Explicitly stop previous video by unmounting
    setIsSwitching(true);
    setIsReady(false);
    setError(false);
    
    // Brief delay to ensure component unmounts before loading next
    setTimeout(() => {
      setSelectedServer(index);
      setIsSwitching(false);
    }, 300);
  };

  const handleShare = async () => {
    try {
      const shareUrl = `https://www.themoviedb.org/movie/${movieId}`;
      const shareMessage = `I'm watching "${title}" on Cinematic Nexus! 🍿\n\nJoin me here: ${shareUrl}`;
      
      await Share.share({
        title: title,
        message: shareMessage,
        url: shareUrl,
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
            <ThemeText style={styles.sectionHeader}>{t('synopsis')}</ThemeText>
            <ThemeText style={styles.synopsisText}>{synopsis || 'No synopsis available for this title.'}</ThemeText>
            
            <ThemeText style={[styles.sectionHeader, { marginTop: 25 }]}>{t('genres')}</ThemeText>
            <View style={styles.genreContainer}>
              {genres.map((g, i) => (
                <View key={i} style={styles.genreBadge}>
                  <ThemeText style={styles.genreText}>{g}</ThemeText>
                </View>
              ))}
            </View>

            <View style={styles.additionalInfo}>
               <View style={styles.infoRow}>
                  <Languages size={16} color="rgba(255,255,255,0.4)" />
                  <ThemeText style={styles.infoLabel}>{t('originalLanguage')}</ThemeText>
                  <ThemeText style={styles.infoValue}>{detail?.original_language?.toUpperCase() || 'EN'}</ThemeText>
               </View>
               <View style={styles.infoRow}>
                  <Calendar size={16} color="rgba(255,255,255,0.4)" />
                  <ThemeText style={styles.infoLabel}>{t('release')}</ThemeText>
                  <ThemeText style={styles.infoValue}>{releaseDate || 'TBA'}</ThemeText>
               </View>
               <View style={styles.infoRow}>
                  <Zap size={16} color={Colors.primary} />
                  <ThemeText style={styles.infoLabel}>{t('server')}:</ThemeText>
                  <ThemeText style={[styles.infoValue, { color: Colors.primary }]}>VidLink Premium</ThemeText>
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
        style={[StyleSheet.absoluteFill, { opacity: 0.3 }]} 
      />
      <BlurView intensity={100} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.9)' }]} />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header Navigation */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <BlurView intensity={20} tint="light" style={styles.backBtnBlur}>
              <ChevronLeft color="#FFF" size={24} />
            </BlurView>
          </TouchableOpacity>
          <ThemeText style={styles.headerTitle} numberOfLines={1}>{t('streamingMovie')}</ThemeText>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <BlurView intensity={20} tint="light" style={styles.backBtnBlur}>
              <Share2 color="#FFF" size={20} />
            </BlurView>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Main Streaming Section */}
          <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.videoContainer}>
            <View style={styles.playerWrapper}>
              {!isSwitching ? (
                <WebView
                  key={`${selectedServer}-${tmdbId}`}
                  source={{ uri: streamUrl }}
                  style={{ flex: 1, backgroundColor: 'black' }}
                  allowsFullscreenVideo={true}
                  javaScriptEnabled={true}
                  domStorageEnabled={true}
                  injectedJavaScript={injectedJS}
                  originWhitelist={['*']}
                  userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                  onLoadStart={() => setIsReady(false)}
                  onLoadEnd={() => setIsReady(true)}
                  onError={() => setError(true)}
                  mediaPlaybackRequiresUserAction={false}
                  onShouldStartLoadWithRequest={(request) => {
                    const url = request.url.toLowerCase();
                    
                    // Always allow the main streaming domains
                    const allowedDomains = [
                      'vidlink.pro', 'vidsrc.icu', 'vidsrc.me', 
                      'vidking.net', '2embed.skin', '2embed.cc', 
                      'vidsrc.wtf', 'vidsrc.mov', 'vidsrc.pro',
                      'vidrock.net', 'vidnest.fun', '111movies.net',
                      '111movies.com', '111movies.top', 'moviesapi.to', 
                      'multiembed.mov', 'drive.movie', 'autoembed.to', 
                      'vidsrc.vip', 'embed.stream', 'vidsrc.stream',
                      'vidzee.wtf'
                    ];
                    
                    if (allowedDomains.some(domain => url.includes(domain))) {
                      return true;
                    }

                    const adDomains = [
                      'doubleclick.net', 'googlesyndication.com', 
                      'popads.net', 'adnxs.com', 'mobicow.com',
                      'betting', 'casino', 'tracking', 'propeller',
                      'ad-system', 'fast-ads', 'analytics'
                    ];
                    return !adDomains.some(domain => url.includes(domain));
                  }}
                />
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.loaderContainer]}>
                   <ActivityIndicator color={Colors.primary} size="large" />
                   <ThemeText style={styles.loaderText}>{t('closingSession')}</ThemeText>
                </View>
              )}
              
              {!isReady && !error && !isSwitching && (
                <View style={[StyleSheet.absoluteFill, styles.loaderContainer]}>
                   <ActivityIndicator color={Colors.primary} size="large" />
                   <ThemeText style={styles.loaderText}>{t('switchingTo')} {currentServer.name}...</ThemeText>
                </View>
              )}

              {error && (
                <View style={[StyleSheet.absoluteFill, styles.errorContainer]}>
                   <ThemeText style={styles.errorText}>{t('unableToLoad')} {currentServer.name}.</ThemeText>
                   <TouchableOpacity style={styles.retryBtn} onPress={() => setError(false)}>
                      <RefreshCcw size={18} color="#FFF" />
                      <ThemeText style={styles.retryText}>{t('retryServer')}</ThemeText>
                   </TouchableOpacity>
                </View>
              )}
            </View>
          </Animated.View>

          {/* Server Selector */}
          <View style={styles.serverSection}>
             <View style={styles.serverHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Zap size={14} color={Colors.primary} fill={Colors.primary} />
                  <ThemeText style={styles.serverTitle}>{t('chooseServer')}</ThemeText>
                </View>
             </View>
             <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serverList}>
                {SERVERS.map((server, index) => {
                  const isActive = selectedServer === index;
                  return (
                    <TouchableOpacity 
                      key={server.id} 
                      style={[styles.serverChip, isActive && styles.activeServerChip]}
                      onPress={() => handleServerChange(index)}
                      activeOpacity={0.7}
                    >
                       <BlurView intensity={isActive ? 60 : 20} tint="light" style={styles.serverChipBlur}>
                          <ThemeText style={[styles.serverName, isActive && styles.activeServerText]}>{server.name}</ThemeText>
                          <View style={[styles.qualityBadge, isActive && styles.activeQualityBadge]}>
                             <ThemeText style={styles.qualityText}>{server.quality}</ThemeText>
                          </View>
                       </BlurView>
                    </TouchableOpacity>
                  );
                })}
             </ScrollView>
          </View>

          {/* Quick Controls Info */}
          <View style={styles.quickTip}>
             <Info size={14} color="rgba(255,255,255,0.4)" />
             <ThemeText style={styles.quickTipText}>{t('playerTip')}</ThemeText>
          </View>

          {/* Movie Meta Information */}
          <View style={styles.infoSection}>
             <Animated.View entering={FadeInDown.delay(200).springify()}>
                <ThemeText style={styles.movieTitle}>{title}</ThemeText>
                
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
                  <ThemeText style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>{t('about')}</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tabBtn, activeTab === 'cast' && styles.activeTabBtn]} 
                  onPress={() => setActiveTab('cast')}
                >
                  <ThemeText style={[styles.tabText, activeTab === 'cast' && styles.activeTabText]}>{t('cast')}</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tabBtn, activeTab === 'gallery' && styles.activeTabBtn]} 
                  onPress={() => setActiveTab('gallery')}
                >
                  <ThemeText style={[styles.tabText, activeTab === 'gallery' && styles.activeTabText]}>{t('gallery')}</ThemeText>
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
  container: { flex: 1, backgroundColor: '#050608' },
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
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 20,
  },
  playerWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  loaderContainer: {
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    color: 'rgba(255,255,255,0.6)',
    marginTop: 15,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  errorContainer: {
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#FF453A',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  quickTip: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     gap: 8,
     marginTop: 15,
     opacity: 0.5,
  },
  quickTipText: {
     color: '#FFF',
     fontSize: 11,
     fontWeight: '600',
  },
  infoSection: {
    paddingHorizontal: 25,
    paddingTop: 25,
  },
  movieTitle: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 15,
    letterSpacing: -0.5,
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
  serverSection: {
    marginTop: 20,
    paddingHorizontal: 25,
  },
  serverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  serverTitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  serverList: {
    gap: 12,
    paddingRight: 20,
  },
  serverChip: {
    width: 140,
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  activeServerChip: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  serverChipBlur: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  serverName: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  activeServerText: {
    color: '#FFF',
    textShadowColor: 'rgba(0,122,255,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  qualityBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeQualityBadge: {
    backgroundColor: Colors.primary,
  },
  qualityText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
  },
});

export default WatchMovieScreen;
