import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Modal,
  Pressable,
  Animated as RNAnimated,
  PanResponder,
  Easing,
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  ChevronLeft, 
  Heart, 
  Play, 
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
  Check,
  Server,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useMovieDetail, useCredits, useMovieImages, useExternalIds } from '../hooks/useTMDB';
import { posterUrl, avatarUrl, releaseYear, formatRating, backdropUrl, pickMovieLogoUrl } from '../services/tmdb';
import { resolveHDPlayStreams, HDPlay4uStreamsResponse } from '../services/hdplay4u';
import { fetchIMDbEnrichedData, IMDbEnrichedData } from '../services/imdb';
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
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const { t } = useLanguage();

  const serverSlideAnim = useRef(new RNAnimated.Value(height)).current;

  const openServerModal = () => {
    setServerModalVisible(true);
    serverSlideAnim.setValue(height * 0.85);
    RNAnimated.spring(serverSlideAnim, {
      toValue: 0,
      damping: 24,
      stiffness: 220,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const closeServerModal = () => {
    RNAnimated.timing(serverSlideAnim, {
      toValue: height,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setServerModalVisible(false));
  };

  const handleServerPanMove = (_: any, gs: any) => {
    const nextY = gs.dy < 0 ? gs.dy * 0.2 : gs.dy;
    serverSlideAnim.setValue(nextY);
  };

  const handleServerPanRelease = (_: any, gs: any) => {
    if (gs.dy > 75 || gs.vy > 0.45) {
      closeServerModal();
    } else {
      RNAnimated.spring(serverSlideAnim, {
        toValue: 0,
        damping: 22,
        stiffness: 240,
        useNativeDriver: true,
      }).start();
    }
  };

  const serverPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: handleServerPanMove,
      onPanResponderRelease: handleServerPanRelease,
      onPanResponderTerminate: handleServerPanRelease,
    })
  ).current;

  const SERVERS: Array<{
    id: number;
    name: string;
    provider: string;
    url: (id: number, imdbId?: string | null) => string;
    quality: string;
    speed: string;
  }> = [
    { id: 31, name: 'Nova Prime', provider: 'Ultra HD Node', url: (id: number, imdbId?: string | null) => imdbId ? `https://vidsrc.sh/embed/movie/${imdbId}?ds_lang=en` : `https://vidsrc.sh/embed/movie/${id}?ds_lang=en`, quality: '4K', speed: 'Fast' },
    { id: 32, name: 'Nova Direct', provider: 'Cloud Mirror 01', url: (id: number, imdbId?: string | null) => imdbId ? `https://vidsrc.sh/embed/movie?imdb=${imdbId}&ds_lang=en` : `https://vidsrc.sh/embed/movie?tmdb=${id}&ds_lang=en`, quality: '1080p', speed: 'Fast' },
    { id: 0, name: 'Nexus Prime', provider: 'Ultra 4K Node', url: (id: number) => `https://vidlink.pro/movie/${id}?primaryColor=63b8bc&autoplay=true&nextbutton=false`, quality: '4K', speed: 'Fast' },
    { id: 24, name: 'Apex Stream', provider: 'Cloud Edge 01', url: (id: number) => `https://embed.su/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 25, name: 'Hyperion', provider: 'Turbo CDN 01', url: (id: number) => `https://vidfast.pro/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 33, name: 'Infinity Pro', provider: 'Cinema Edge 01', url: (id: number) => `https://111movies.com/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 34, name: 'Prism Stream', provider: 'Global Mirror 01', url: (id: number) => `https://vidsrc.pm/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 35, name: 'Solar Edge', provider: 'Global Mirror 02', url: (id: number) => `https://vidsrc.su/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 36, name: 'Vortex Cloud', provider: 'Cinema Mirror 01', url: (id: number) => `https://videasy.xyz/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 37, name: 'Orbit HD', provider: 'Player Node 01', url: (id: number) => `https://movisu.app/video-player/?tmdb=${id}`, quality: '1080p', speed: 'Fast' },
    { id: 38, name: 'Bolt Alpha', provider: 'Turbo Edge 01', url: (id: number) => `https://vidbolt.st/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 39, name: 'Bolt Beta', provider: 'Turbo Edge 02', url: (id: number) => `https://vidbolt.xyz/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 40, name: 'Lumina HD', provider: 'Stream Node 05', url: (id: number) => `https://sinya.st/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 41, name: 'Aurora HD', provider: 'Cloud Mirror 02', url: (id: number) => `https://allflix.org/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 42, name: 'Velocity', provider: 'Turbo CDN 02', url: (id: number) => `https://ww1.vidspeed.sbs/embed/movie/${id}/`, quality: '1080p', speed: 'Fast' },
    { id: 43, name: 'Spectrum 4K', provider: 'Ultra HD Mirror', url: (id: number) => `https://cinesrc.st/embed/movie/${id}?color=%23007AFF`, quality: '4K', speed: 'Fast' },
    { id: 44, name: 'Prism Edge', provider: 'Edge Mirror 05', url: (id: number) => `https://www.vidy.st/movie/${id}?color=E50914&autoplay=true`, quality: '1080p', speed: 'Fast' },
    { id: 45, name: 'Vertex 4K', provider: 'Global Node 03', url: (id: number, imdbId?: string | null) => imdbId ? `https://vsembed.su/embed/movie/${imdbId}` : `https://vsembed.su/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 46, name: 'CoreStream', provider: 'Cloud Edge 02', url: (id: number) => `https://vidcore.io/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 47, name: 'Omni', provider: 'Turbo CDN 03', url: (id: number) => `https://multiembed.mov/?video_id=${id}&tmdb=1`, quality: '1080p', speed: 'Fast' },
    { id: 48, name: 'Horizon 4K', provider: 'Cinema Node 06', url: (id: number) => `https://fprime.at/watch/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 49, name: 'Aura 4K', provider: 'Ultra Node 07', url: (id: number) => `https://vidora.ac/movie/${id}?colour=007AFF`, quality: '4K', speed: 'Fast' },
    { id: 50, name: 'CineVu HD', provider: 'Cloud Mirror 03', url: (id: number) => `https://embed.cinevu.icu/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 51, name: 'Echo Prime', provider: 'Turbo Edge 03', url: (id: number) => `https://1embed.lol/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 52, name: 'FrameX 4K', provider: 'Ultra Stream 08', url: (id: number) => `https://framextv.pro/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 53, name: 'Nova Ultra', provider: 'Global Mirror 03', url: (id: number, imdbId?: string | null) => imdbId ? `https://vidsrc2.ru/embed/movie/${imdbId}?ds_lang=en` : `https://vidsrc2.ru/embed/movie/${id}?ds_lang=en`, quality: '4K', speed: 'Fast' },
    { id: 54, name: 'FrameX Alt', provider: 'Ultra Stream 09', url: (id: number) => `https://framextv.xyz/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 55, name: 'WayStream', provider: 'Cloud Mirror 04', url: (id: number) => `https://player.way2movies.xyz/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 56, name: 'Pulse 4K', provider: 'Turbo Edge 04', url: (id: number) => `https://zxcstream.cc/player/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 57, name: 'XPass HD', provider: 'Stream Node 06', url: (id: number) => `https://play.xpass.top/e/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 58, name: 'Maple 4K', provider: 'Cinema Node 07', url: (id: number) => `https://mapple.fun/watch/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 59, name: 'Hyperion Alt', provider: 'Turbo CDN 05', url: (id: number) => `https://vidfast.vc/movie/${id}?autoPlay=true`, quality: '4K', speed: 'Fast' },
    { id: 60, name: 'Drift 4K', provider: 'Cloud Mirror 05', url: (id: number) => `https://embed.vidrift.in/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 61, name: 'Stuck HD', provider: 'Turbo Edge 05', url: (id: number) => `https://vidstuck.cc/embed/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 62, name: 'Queen 4K', provider: 'Ultra Node 10', url: (id: number) => `https://vidqueen.st/embed/movie/${id}`, quality: '4K', speed: 'Fast' },
    { id: 63, name: 'Core Alt', provider: 'Cloud Edge 03', url: (id: number) => `https://vidcore.net/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 64, name: 'Lyra HD', provider: 'Stream Node 07', url: (id: number) => `https://vidly.pro/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 65, name: 'Scape 4K', provider: 'Global Mirror 04', url: (id: number) => `https://web.screenscape.fun/embed?tmdb=${id}&type=movie&lan=`, quality: '4K', speed: 'Fast' },
    { id: 66, name: 'PlayNode HD', provider: 'Turbo CDN 06', url: (id: number) => `https://playapi.cyou/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 67, name: 'Cinezo 4K', provider: 'Cinema Node 08', url: (id: number) => `https://player.cinezo.live/embed/movie/${id}?autoplay=true&poster=true&primarycolor=E50914&secondarycolor=0a0a12&iconcolor=ffffff`, quality: '4K', speed: 'Fast' },
    { id: 68, name: 'UpStream HD', provider: 'Edge Mirror 06', url: (id: number) => `https://vidup.to/movie/${id}`, quality: '1080p', speed: 'Fast' },
    { id: 5, name: 'Nova', provider: 'Cinema Node 05', url: (id: number) => `https://www.2embed.cc/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 6, name: 'Titan Alpha', provider: 'Edge Mirror 01', url: (id: number) => `https://vidsrc.wtf/api/1/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 7, name: 'Titan Beta', provider: 'Edge Mirror 02', url: (id: number) => `https://vidsrc.wtf/api/2/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 8, name: 'Titan Gamma', provider: 'Edge Mirror 03', url: (id: number) => `https://vidsrc.wtf/api/3/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 9, name: 'Titan Delta', provider: 'Edge Mirror 04', url: (id: number) => `https://vidsrc.wtf/api/4/movie/?id=${id}&color=007AFF`, quality: '1080p', speed: 'Fast' },
    { id: 10, name: 'Nebula', provider: 'Backup Node 02', url: (id: number) => `https://vidsrc.mov/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 11, name: 'Zenith I', provider: 'Stream Node 01', url: (id: number) => `https://player.vidzee.wtf/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 12, name: 'Zenith II', provider: 'Stream Node 02', url: (id: number) => `https://player.vidzee.wtf/v2/embed/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 13, name: 'Quasar', provider: 'Stream Node 03', url: (id: number) => `https://vidrock.net/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 14, name: 'Pulsar', provider: 'Stream Node 04', url: (id: number) => `https://vidnest.fun/movie/${id}`, quality: '1080p', speed: 'Normal' },
    { id: 19, name: 'Galaxy', provider: 'Cloud Vault', url: (id: number) => `https://drive.movie/embed/movie/${id}`, quality: '1080p', speed: 'Stable' },
    { id: 20, name: 'Matrix', provider: 'Turbo CDN 04', url: (id: number) => `https://autoembed.to/movie/tmdb/${id}`, quality: '1080p', speed: 'Fast' },
  ];

  const movieId: number = route.params?.movieId ?? route.params?.movie?.id;
  const routeImdbId: string | undefined = route.params?.imdbId ?? route.params?.movie?.imdbId;
  const routeHdplayUrl: string | undefined = route.params?.hdplay4uUrl ?? route.params?.movie?.hdplay4uUrl;
  const mediaType = 'movie' as const;
  const tmdbId = movieId;

  const { data: detail, loading: detailLoading } = useMovieDetail(movieId, mediaType);
  const { data: extIds } = useExternalIds(movieId, mediaType);
  const { data: credits } = useCredits(movieId, mediaType);
  const { data: images } = useMovieImages(movieId, mediaType);
  const { addToHistory } = useWatchlist();

  const [hdplayStream, setHdplayStream] = useState<HDPlay4uStreamsResponse | null>(null);
  const [imdbData, setImdbData] = useState<IMDbEnrichedData | null>(null);
  const [hdplayResolved, setHdplayResolved] = useState(false);

  const effectiveImdbId = routeImdbId || extIds?.imdb_id || undefined;
  const effectiveTitle = detail?.title ?? route.params?.movie?.title ?? '';

  useEffect(() => {
    if (detail) {
      addToHistory(detail);
    } else if (route.params?.movie?.id) {
      addToHistory(route.params.movie);
    }
  }, [detail, route.params?.movie]);

  useEffect(() => {
    let active = true;
    const loadStreamsAndImdb = async () => {
      try {
        const [streamRes, imdbRes] = await Promise.all([
          resolveHDPlayStreams({
            hdplay4uUrl: routeHdplayUrl,
            imdbId: effectiveImdbId,
            tmdbId,
            title: effectiveTitle,
            mediaType,
          }).catch(() => null),
          fetchIMDbEnrichedData({
            imdbId: effectiveImdbId,
            title: effectiveTitle,
            year: releaseYear(detail?.release_date),
            mediaType,
          }).catch(() => null),
        ]);

        if (!active) return;
        if (streamRes) setHdplayStream(streamRes);
        if (imdbRes) setImdbData(imdbRes);
      } finally {
        if (active) setHdplayResolved(true);
      }
    };

    if (routeHdplayUrl || effectiveImdbId || effectiveTitle) {
      loadStreamsAndImdb();
    }
    return () => {
      active = false;
    };
  }, [routeHdplayUrl, effectiveImdbId, effectiveTitle, tmdbId, mediaType]);

  const hdplayEmbedUrl =
    hdplayStream?.embed_url ||
    hdplayStream?.embed_player?.url ||
    hdplayStream?.streams?.[0]?.link ||
    null;

  const dynamicServers = [
    ...(hdplayEmbedUrl
      ? [
          {
            id: -1,
            name: 'Direct Server',
            provider: 'Cinema Direct Stream',
            url: () => hdplayEmbedUrl,
            quality: hdplayStream?.metadata?.quality || '1080p',
            speed: 'Direct',
          },
        ]
      : []),
    ...SERVERS,
  ];

  const topCast = credits?.cast?.slice(0, 12) ?? [];
  const galleryImages = images?.backdrops?.slice(0, 12) ?? [];
  const movieLogoUrl = pickMovieLogoUrl(images);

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

      // 2. Lightweight CSS + Selector Ad Removal (zero forced-reflow)
      const styleEl = document.createElement('style');
      styleEl.textContent = '.ad-container,.adsbygoogle,.overlay-ad,#over_container,.popunder,.popup,#vrt-ads,.mgid-ads,.ad-box{display:none!important;pointer-events:none!important;}';
      (document.head || document.documentElement).appendChild(styleEl);

      const adSelectors = '.ad-container,.adsbygoogle,.overlay-ad,#over_container,.popunder,.popup,#vrt-ads,.mgid-ads,.ad-box';
      const cleanDOM = () => {
        document.querySelectorAll(adSelectors).forEach(el => el.remove());
      };

      cleanDOM();
      setInterval(cleanDOM, 3000);
    })();
    true;
  `;

  const title       = detail?.title ?? hdplayStream?.title ?? route.params?.movie?.title ?? 'Streaming';
  const synopsis    = detail?.overview ?? hdplayStream?.metadata?.synopsis ?? '';
  const genres      = detail?.genres?.map((g: any) => g.name) ?? hdplayStream?.metadata?.genres ?? [];
  const releaseDate = detail?.release_date ?? hdplayStream?.metadata?.release_date ?? '';
  const runtimeMin  = detail?.runtime ?? hdplayStream?.metadata?.runtime_minutes;
  const runtime     = runtimeMin ? `${Math.floor(runtimeMin / 60)}h ${runtimeMin % 60}m` : null;

  const safeIndex = selectedServer < dynamicServers.length ? selectedServer : 0;
  const currentServer = dynamicServers[safeIndex];
  const streamUrl = currentServer.url(tmdbId, effectiveImdbId);

  // Reveal player quickly even if background third-party scripts are still loading
  useEffect(() => {
    if (isReady || error || isSwitching) return;
    const timer = setTimeout(() => setIsReady(true), 2200);
    return () => clearTimeout(timer);
  }, [isReady, error, isSwitching, safeIndex, streamUrl]);

  const handleServerChange = (index: number) => {
    if (index === selectedServer) return;
    setIsReady(false);
    setError(false);
    setIsSwitching(false);
    setSelectedServer(index);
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
              {genres.map((g: string, i: number) => (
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
                  <ThemeText style={[styles.infoValue, { color: Colors.primary }]}>{currentServer.provider}</ThemeText>
               </View>
               {imdbData?.imdbRating && (
                 <View style={styles.infoRow}>
                   <StarIcon size={16} color="#FFD700" />
                   <ThemeText style={styles.infoLabel}>IMDb:</ThemeText>
                   <ThemeText style={[styles.infoValue, { color: '#FFD700' }]}>
                     {imdbData.imdbRating}/10 {imdbData.imdbVotes ? `(${imdbData.imdbVotes})` : ''}
                   </ThemeText>
                 </View>
               )}
               {imdbData?.rottenTomatoes && (
                 <View style={styles.infoRow}>
                   <Info size={16} color="#FF453A" />
                   <ThemeText style={styles.infoLabel}>RT Score:</ThemeText>
                   <ThemeText style={styles.infoValue}>{imdbData.rottenTomatoes}</ThemeText>
                 </View>
               )}
               {hdplayStream?.streams?.[0]?.language && (
                 <View style={styles.infoRow}>
                   <Languages size={16} color={Colors.primary} />
                   <ThemeText style={styles.infoLabel}>Audio:</ThemeText>
                   <ThemeText style={[styles.infoValue, { flex: 1 }]}>{hdplayStream.streams[0].language}</ThemeText>
                 </View>
               )}
            </View>

            <View style={styles.eduDisclaimerBox}>
              <Info size={14} color="rgba(255,255,255,0.48)" />
              <ThemeText style={styles.eduDisclaimerText}>
                Disclaimer: For educational and demonstration purposes only. No media files are hosted or stored by this app.
              </ThemeText>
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
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <BlurView intensity={45} tint="dark" style={styles.backBtnBlur}>
              <ChevronLeft color="#FFF" size={24} />
            </BlurView>
          </TouchableOpacity>
          <ThemeText style={styles.headerTitle} numberOfLines={1}>{t('streamingMovie')}</ThemeText>
          <TouchableOpacity style={styles.shareBtn} onPress={openServerModal} activeOpacity={0.85}>
            <BlurView intensity={45} tint="dark" style={styles.backBtnBlur}>
              <Server color="#FFF" size={19} />
              <View style={styles.headerServerDot} />
            </BlurView>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Main Streaming Section */}
          <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.videoContainer}>
            <View style={styles.playerWrapper}>
              {!isSwitching ? (
                Platform.OS === 'web' ? (
                  React.createElement('iframe', {
                    key: `${safeIndex}-${streamUrl}`,
                    src: streamUrl,
                    style: {
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      backgroundColor: '#000',
                    },
                    allowFullScreen: true,
                    allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media',
                    onLoad: () => setIsReady(true),
                  })
                ) : (
                  <WebView
                    key={`${safeIndex}-${tmdbId}-${streamUrl}`}
                    source={{ uri: streamUrl }}
                    style={{ flex: 1, backgroundColor: 'black' }}
                    allowsFullscreenVideo={true}
                    allowsInlineMediaPlayback={true}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    cacheEnabled={true}
                    cacheMode="LOAD_DEFAULT"
                    thirdPartyCookiesEnabled={true}
                    setSupportMultipleWindows={false}
                    injectedJavaScript={injectedJS}
                    originWhitelist={['*']}
                    userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                    onLoadStart={() => setIsReady(false)}
                    onLoadProgress={({ nativeEvent }) => {
                      if (nativeEvent.progress >= 0.55) setIsReady(true);
                    }}
                    onLoadEnd={() => setIsReady(true)}
                    onError={() => setError(true)}
                    mediaPlaybackRequiresUserAction={false}
                    onShouldStartLoadWithRequest={(request) => {
                      const url = request.url.toLowerCase();

                      // Always allow the main streaming domains
                      const allowedDomains = [
                        'vidsrc.sh', 'hdplay4u.tv', 'vidlink.pro', 'embed.su', 'vidfast.pro',
                        '111movies.com', 'vidsrc.pm', 'vidsrc.su', '2embed.cc',
                        'vidsrc.wtf', 'vidsrc.mov', 'vidzee.wtf', 'vidrock.net',
                        'vidnest.fun', 'drive.movie', 'autoembed.to',
                        'videasy.xyz', 'movisu.app', 'vidbolt.st', 'vidbolt.xyz',
                        'sinya.st', 'allflix.org', 'vidspeed.sbs', 'cinesrc.st',
                        'vidy.st', 'vsembed.su', 'vidcore.io', 'multiembed.mov',
                        'fprime.at', 'vidora.ac', 'cinevu.icu', '1embed.lol',
                        'framextv.pro', 'vidsrc2.ru', 'framextv.xyz',
                        'way2movies.xyz', 'zxcstream.cc', 'play.xpass.top',
                        'mapple.fun', 'vidfast.vc', 'vidrift.in', 'vidstuck.cc',
                        'vidqueen.st', 'vidcore.net', 'vidly.pro', 'screenscape.fun',
                        'playapi.cyou', 'cinezo.live', 'vidup.to',
                      ];

                      if (allowedDomains.some(domain => url.includes(domain))) {
                        return true;
                      }

                      const adDomains = [
                        'doubleclick.net', 'googlesyndication.com', 'googletagmanager.com',
                        'google-analytics.com', 'connect.facebook.net', 'mc.yandex.ru',
                        'popads.net', 'adnxs.com', 'mobicow.com', 'adsterra',
                        'propellerads', 'hilltopads', 'monetag', 'exoclick',
                        'juicyads', 'betting', 'casino', 'tracking', 'propeller',
                        'ad-system', 'fast-ads', 'analytics'
                      ];
                      return !adDomains.some(domain => url.includes(domain));
                    }}
                  />
                )
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.loaderContainer]}>
                   <ActivityIndicator color={Colors.primary} size="large" />
                   <ThemeText style={styles.loaderText}>{t('closingSession')}</ThemeText>
                </View>
              )}
              
              {!isReady && !error && !isSwitching && Platform.OS !== 'web' && (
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

          {/* Movie Meta Information (matched to TrailerScreen) */}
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

             {/* Tab Navigation (matched to TrailerScreen) */}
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

      {/* Small & Simple Server Drawer */}
      <Modal
        visible={serverModalVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="none"
        onRequestClose={closeServerModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeServerModal} />

          <RNAnimated.View
            style={[
              styles.serverSheetClip,
              { transform: [{ translateY: serverSlideAnim }] },
            ]}
          >
            <BlurView intensity={90} tint="dark" style={[styles.serverSheet, { paddingBottom: Math.max(insets.bottom, 14) + 6 }]}>
              <View style={styles.serverDragZone} {...serverPanResponder.panHandlers}>
                <View style={styles.sheetHandle} />
                <View style={styles.serverSheetHeader}>
                  <ThemeText style={styles.sheetTitle}>Select Server</ThemeText>
                  <View style={styles.serverCountBadge}>
                    <View style={styles.activePulseDot} />
                    <ThemeText style={styles.serverCountText}>{dynamicServers.length} Ready</ThemeText>
                  </View>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 255 }}>
                <View style={styles.serverRowList}>
                  {dynamicServers.map((server, index) => {
                    const isActive = safeIndex === index;
                    return (
                      <TouchableOpacity
                        key={`modal-${server.id}-${server.name}`}
                        style={[styles.serverRowCard, isActive && styles.serverRowCardActive]}
                        onPress={() => {
                          handleServerChange(index);
                          closeServerModal();
                        }}
                        activeOpacity={0.82}
                      >
                        <ThemeText style={[styles.serverNumText, isActive && { color: Colors.primary }]}>
                          {String(index + 1).padStart(2, '0')}
                        </ThemeText>

                        <ThemeText style={styles.modalServerName} numberOfLines={1}>
                          {server.name}
                        </ThemeText>

                        <View style={styles.serverRowRight}>
                          <View style={[styles.qualityBadge, isActive && styles.activeQualityBadge]}>
                            <ThemeText style={styles.qualityText}>{server.quality}</ThemeText>
                          </View>
                          {isActive && (
                            <View style={styles.serverCheckCircleActive}>
                              <Check color="#FFF" size={11} strokeWidth={3} />
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.closeServerSheetBtn}
                onPress={closeServerModal}
                activeOpacity={0.85}
              >
                <ThemeText style={styles.closeServerSheetText}>{t('close') || 'Close'}</ThemeText>
              </TouchableOpacity>
            </BlurView>
          </RNAnimated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  safeArea: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 60,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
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
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  shareBtn: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  headerServerDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.success,
    borderWidth: 1,
    borderColor: '#000',
  },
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
    backgroundColor: 'rgba(0, 122, 255, 0.85)',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  retryText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  infoSection: {
    paddingHorizontal: 25,
    paddingTop: 28,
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
  activePulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  serverSheetClip: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#07080C',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  serverSheet: {
    backgroundColor: 'rgba(8, 9, 14, 0.94)',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 16,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  serverSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '800',
  },
  serverCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(50, 215, 75, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(50, 215, 75, 0.35)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  serverCountText: {
    color: '#32D74B',
    fontSize: 10.5,
    fontWeight: '800',
  },
  serverDragZone: {
    width: '100%',
  },
  serverRowList: {
    gap: 7,
    paddingBottom: 8,
  },
  serverRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  serverRowCardActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.16)',
    borderColor: Colors.primary,
  },
  serverNumText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    fontWeight: '800',
    width: 22,
  },
  serverRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  modalServerName: {
    flex: 1,
    color: '#FFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  serverCheckCircleActive: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeServerSheetBtn: {
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  closeServerSheetText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  qualityBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeQualityBadge: {
    backgroundColor: Colors.primary,
  },
  qualityText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
  },
  eduDisclaimerBox: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  eduDisclaimerText: {
    flex: 1,
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
});

export default WatchMovieScreen;
