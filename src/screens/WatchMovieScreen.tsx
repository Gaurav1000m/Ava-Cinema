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
  Easing,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AdGuardDnsModal from '../components/AdGuardDnsModal';
import { safeGoBack } from '../utils/navigation';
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
import { posterUrl, avatarUrl, releaseYear, formatRating, backdropUrl, pickMovieLogoUrl, fetchTvSeason } from '../services/tmdb';
import { resolveHDPlayStreams, HDPlay4uStreamsResponse } from '../services/hdplay4u';
import { fetchIMDbEnrichedData, IMDbEnrichedData } from '../services/imdb';
import { resolveAnimeIds } from '../services/anime';
import { getStreamingServersForMedia } from '../utils/streamingServers';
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
  const [dnsModalVisible, setDnsModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('ava_hide_dns_prompt')
      .then((val) => {
        if (active && val !== 'true') {
          setDnsModalVisible(true);
        }
      })
      .catch(() => {
        if (active) setDnsModalVisible(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDnsContinue = useCallback((dontShowAgain?: boolean) => {
    if (dontShowAgain) {
      AsyncStorage.setItem('ava_hide_dns_prompt', 'true').catch(() => {});
    }
    setDnsModalVisible(false);
  }, []);
  const { t } = useLanguage();

  const serverMenuAnim = useRef(new RNAnimated.Value(0)).current;

  const openServerModal = () => {
    setServerModalVisible(true);
    serverMenuAnim.setValue(0);
    RNAnimated.spring(serverMenuAnim, {
      toValue: 1,
      damping: 18,
      stiffness: 260,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  };

  const closeServerModal = (cb?: () => void) => {
    RNAnimated.timing(serverMenuAnim, {
      toValue: 0,
      duration: 145,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setServerModalVisible(false);
      cb?.();
    });
  };

  const movieId: any = route.params?.movieId ?? route.params?.movie?.id;
  const routeImdbId: string | undefined = route.params?.imdbId ?? route.params?.movie?.imdbId;
  const routeHdplayUrl: string | undefined = route.params?.hdplay4uUrl ?? route.params?.movie?.hdplay4uUrl;
  const isAniListOnly = Boolean(
    route.params?.isAniListOnly ||
      route.params?.movie?.isAniListOnly ||
      (typeof movieId === 'string' && /^(al-|mal-)/i.test(movieId))
  );
  const isAnimeMovie = Boolean(
    route.params?.isAnimeMovie ||
      route.params?.movie?.isAnimeMovie ||
      route.params?.movie?.format === 'MOVIE' ||
      route.params?.movie?.genre === 'Anime Movie'
  );
  const mediaType = (
    !isAnimeMovie &&
    (route.params?.mediaType === 'tv' ||
      route.params?.mediaType === 'anime' ||
      route.params?.movie?.mediaType === 'tv' ||
      route.params?.movie?.mediaType === 'anime' ||
      isAniListOnly)
      ? 'tv'
      : 'movie'
  ) as 'movie' | 'tv';
  const tmdbId = !isAniListOnly && /^\d+$/.test(String(movieId || '')) ? Number(movieId) : 0;
  const [season, setSeason] = useState<number>(Math.max(1, Number(route.params?.season) || 1));
  const [episode, setEpisode] = useState<number>(Math.max(1, Number(route.params?.episode) || 1));
  const [seasonEpisodes, setSeasonEpisodes] = useState<any[]>([]);
  const [animeIds, setAnimeIds] = useState<{ anilistId: number | null; malId: number | null }>({
    anilistId: route.params?.anilistId ?? route.params?.movie?.anilistId ?? null,
    malId: route.params?.malId ?? route.params?.movie?.malId ?? null,
  });

  const { data: detail, loading: detailLoading } = useMovieDetail(tmdbId, mediaType);
  const { data: extIds } = useExternalIds(tmdbId, mediaType);
  const { data: credits } = useCredits(tmdbId, mediaType);
  const { data: images } = useMovieImages(tmdbId, mediaType);
  const { addToHistory } = useWatchlist();

  useEffect(() => {
    if (isAniListOnly) {
      const epCount = Math.max(1, Number(route.params?.movie?.episodes) || 12);
      setSeasonEpisodes(
        Array.from({ length: Math.min(epCount, 100) }, (_, idx) => ({
          episode_number: idx + 1,
          name: `Episode ${idx + 1}`,
        }))
      );
      return;
    }
    if (mediaType !== 'tv' || !tmdbId) return;
    let active = true;
    fetchTvSeason(tmdbId, season)
      .then((res) => {
        if (active) setSeasonEpisodes(res?.episodes || []);
      })
      .catch(() => {
        if (active) setSeasonEpisodes([]);
      });
    return () => {
      active = false;
    };
  }, [isAniListOnly, mediaType, tmdbId, season, route.params?.movie?.episodes]);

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

  const isAnimeContent = Boolean(
    route.params?.movie?.mediaType === 'anime' ||
      route.params?.movie?.media_type === 'anime' ||
      (mediaType === 'tv' &&
        (detail?.original_language === 'ja' ||
          detail?.genres?.some((g: any) => g.id === 16)))
  );

  useEffect(() => {
    let active = true;
    if (!isAnimeContent || !effectiveTitle) {
      setAnimeIds({ anilistId: null, malId: null });
      return;
    }
    resolveAnimeIds(effectiveTitle, releaseYear(detail?.release_date))
      .then((res) => {
        if (active) {
          setAnimeIds({ anilistId: res.anilistId, malId: res.malId });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAnimeContent, effectiveTitle, detail?.release_date]);

  const registryServers = getStreamingServersForMedia({
    tmdbId,
    imdbId: effectiveImdbId,
    anilistId: animeIds.anilistId,
    malId: animeIds.malId,
    type: isAnimeContent ? 'anime' : mediaType,
    season,
    episode,
    isAnimeMovie,
  }).map((srv) => ({
    id: srv.id,
    name: srv.tag ? `${srv.name}` : srv.name,
    provider: srv.provider,
    url: () => srv.builtUrl as string,
    quality: srv.quality,
    speed: srv.speed,
  }));

  const dynamicServers = [
    ...(hdplayEmbedUrl
      ? [
          {
            id: 'direct-hdplay',
            name: 'Direct Server',
            provider: 'Cinema Direct Stream',
            url: () => hdplayEmbedUrl,
            quality: hdplayStream?.metadata?.quality || '1080p',
            speed: 'Direct',
          },
        ]
      : []),
    ...registryServers,
  ];

  const topCast = credits?.cast?.slice(0, 12) ?? [];
  const galleryImages = images?.backdrops?.slice(0, 12) ?? [];
  const movieLogoUrl = pickMovieLogoUrl(images);

  // Advanced Ad-Blocking & Anti-Redirect Script
  const injectedJS = `
    (function() {
      // Skip for 111movies as it has aggressive anti-adblock
      if (window.location && window.location.href && window.location.href.includes('111movies')) return;

      // 1. Block Popups, Pop-unders & New-Tab Redirects
      window.open = function() { return null; };
      window.alert = function() { return null; };
      window.confirm = function() { return false; };
      window.prompt = function() { return null; };

      // 2. Neutralize <a target="_blank"> click-hijack redirects
      document.addEventListener('click', function(e) {
        var anchor = e.target && e.target.closest ? e.target.closest('a') : null;
        if (!anchor) return;
        var href = (anchor.getAttribute('href') || '').toLowerCase();
        var target = (anchor.getAttribute('target') || '').toLowerCase();
        if (target === '_blank' || href.startsWith('intent:') || href.startsWith('market:') || /ad|promo|bet|casino|1xbet|click|track|pop/i.test(href)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return false;
        }
      }, true);

      // Prevent top-level navigation redirects
      try {
        window.onbeforeunload = null;
        Object.defineProperty(window, 'onbeforeunload', {
          configurable: false,
          writeable: false,
          value: function() { return null; }
        });
      } catch (err) {}

      // 3. Block dynamically injected ad scripts (e.g. inside Nxsha / third-party embeds)
      const adScriptRegex = /adsterra|propeller|monetag|popads|popcash|onclicka|tsyndicate|realsrv|acscdn|highperformanceformat|effectivegatecpm|topcreativeformat|doubleclick|googlesyndication|mgid|exoclick|juicyads/i;
      const origCreateElement = document.createElement.bind(document);
      document.createElement = function(tagName) {
        const el = origCreateElement(tagName);
        if (String(tagName).toLowerCase() === 'script') {
          const origSetAttr = el.setAttribute.bind(el);
          el.setAttribute = function(k, v) {
            if (k === 'src' && adScriptRegex.test(String(v))) return;
            return origSetAttr(k, v);
          };
          try {
            Object.defineProperty(el, 'src', {
              set: function(v) {
                if (!adScriptRegex.test(String(v))) origSetAttr('src', v);
              },
              get: function() { return el.getAttribute('src') || ''; }
            });
          } catch (e) {}
        }
        return el;
      };

      // 4. Lightweight CSS + MutationObserver Ad & Click-Overlay Removal
      const adSelectors = '.ad-container,.adsbygoogle,.overlay-ad,#over_container,.popunder,.popup,#vrt-ads,.mgid-ads,.ad-box,[id*="ad_overlay"],[class*="ad-overlay"],[class*="pop-overlay"]';
      const styleEl = document.createElement('style');
      styleEl.textContent = adSelectors + '{display:none!important;pointer-events:none!important;visibility:hidden!important;}';
      (document.head || document.documentElement).appendChild(styleEl);

      const cleanDOM = () => {
        document.querySelectorAll(adSelectors).forEach(el => el.remove());
        document.querySelectorAll('iframe').forEach(frame => {
          var src = frame.getAttribute('src') || '';
          if (adScriptRegex.test(src)) frame.remove();
        });
      };

      cleanDOM();
      setInterval(cleanDOM, 1800);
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
  const streamUrl = currentServer?.url() || '';

  const saveWatchProgress = useCallback(
    (currentTime: number, duration: number, ended = false) => {
      if (!tmdbId) return;
      const key = `watch-progress-${tmdbId}-${season}-${episode}`;
      AsyncStorage.setItem(
        key,
        JSON.stringify({
          tmdbId,
          mediaType,
          season,
          episode,
          currentTime: Number(currentTime) || 0,
          duration: Number(duration) || 0,
          ended: Boolean(ended),
          updatedAt: Date.now(),
        })
      ).catch(() => {});
    },
    [tmdbId, mediaType, season, episode]
  );

  const handlePlayerPostMessage = useCallback(
    (rawOrigin: string, rawData: any) => {
      const origin = String(rawOrigin || '').toLowerCase();
      let payload = rawData;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== 'object') return;

      if (origin.includes('embed.vidrift.net') || origin.includes('embed.vidrift.in')) {
        if (payload.type === 'vidrift:progress' || payload.event === 'vidrift:progress') {
          saveWatchProgress(payload.currentTime ?? payload.time, payload.duration, false);
        } else if (payload.type === 'vidrift:ended' || payload.event === 'vidrift:ended') {
          saveWatchProgress(payload.duration || 0, payload.duration || 0, true);
        }
        return;
      }

      if (origin.includes('framextv.')) {
        if (payload.type === 'frameXTV:progress' || payload.event === 'frameXTV:progress') {
          saveWatchProgress(payload.currentTime ?? payload.time, payload.duration, false);
        } else if (payload.type === 'frameXTV:ended' || payload.event === 'frameXTV:ended') {
          saveWatchProgress(payload.duration || 0, payload.duration || 0, true);
        }
        return;
      }

      if (origin.includes('vidbolt.xyz') || origin.includes('vidbolt.st')) {
        const evt = payload.type || payload.event;
        if (evt === 'timeupdate' || evt === 'durationchange') {
          saveWatchProgress(payload.currentTime ?? payload.time, payload.duration, false);
        } else if (evt === 'ended') {
          saveWatchProgress(payload.duration || 0, payload.duration || 0, true);
        }
        return;
      }

      if (origin.includes('megaplay.buzz')) {
        if (payload.channel === 'megacloud' && (payload.time !== undefined || payload.currentTime !== undefined)) {
          saveWatchProgress(payload.time ?? payload.currentTime, payload.duration, false);
        } else if (payload.type === 'watching-log') {
          saveWatchProgress(payload.currentTime ?? payload.time, payload.duration, false);
        }
        return;
      }

      if (origin.includes('videasy.net') || origin.includes('videasy.xyz')) {
        if (payload.progress !== undefined || payload.timestamp !== undefined) {
          saveWatchProgress(payload.timestamp ?? payload.progress, payload.duration ?? 0, Boolean(payload.ended));
        }
      }
    },
    [saveWatchProgress]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onMessage = (event: MessageEvent) => {
      handlePlayerPostMessage(event.origin, event.data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handlePlayerPostMessage]);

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
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => safeGoBack(navigation)}
            activeOpacity={0.85}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <BlurView intensity={45} tint="dark" style={styles.backBtnBlur}>
              <ChevronLeft color="#FFF" size={24} />
            </BlurView>
          </TouchableOpacity>
          <ThemeText style={styles.headerTitle} numberOfLines={1}>
            {isAnimeMovie
              ? 'Streaming Anime Movie'
              : isAnimeContent
              ? `Streaming Anime · EP ${episode}`
              : mediaType === 'tv'
              ? `Streaming S${season} · E${episode}`
              : t('streamingMovie')}
          </ThemeText>
          <TouchableOpacity
            style={[styles.shareBtn, serverModalVisible && styles.shareBtnActive]}
            onPress={openServerModal}
            activeOpacity={0.85}
          >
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
                    key={`${safeIndex}-${tmdbId}-${season}-${episode}`}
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
                    injectedJavaScriptBeforeContentLoaded={injectedJS}
                    injectedJavaScript={injectedJS}
                    originWhitelist={['*']}
                    userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                    onLoadStart={() => setIsReady(false)}
                    onLoadProgress={({ nativeEvent }) => {
                      if (nativeEvent.progress >= 0.55) setIsReady(true);
                    }}
                    onLoadEnd={() => setIsReady(true)}
                    onError={() => setError(true)}
                    onMessage={(e) => handlePlayerPostMessage(streamUrl, e.nativeEvent.data)}
                    mediaPlaybackRequiresUserAction={false}
                    onShouldStartLoadWithRequest={(request) => {
                      const url = (request.url || '').toLowerCase();

                      if (!url || url === 'about:blank' || url.startsWith('blob:') || url.startsWith('data:')) {
                        return true;
                      }

                      // Block external app / store / scheme redirects
                      if (
                        url.startsWith('intent://') ||
                        url.startsWith('market://') ||
                        url.startsWith('itms-apps://') ||
                        url.startsWith('mailto:') ||
                        url.startsWith('tel:') ||
                        url.startsWith('sms:')
                      ) {
                        return false;
                      }

                      const adDomains = [
                        'doubleclick.net', 'googlesyndication.com', 'googletagmanager.com',
                        'google-analytics.com', 'connect.facebook.net', 'mc.yandex.ru',
                        'popads.net', 'popcash.net', 'adnxs.com', 'mobicow.com', 'adsterra',
                        'propellerads', 'hilltopads', 'monetag', 'exoclick', 'juicyads',
                        'adcash', 'admaven', 'onclicka', 'tsyndicate', 'realsrv', 'acscdn',
                        'highperformanceformat', 'effectivegatecpm', 'topcreativeformat',
                        'clickadilla', 'trafficjunky', 'mgid.com', 'taboola.com', 'outbrain.com',
                        'betting', 'casino', '1xbet', 'melbet', 'stake.com', 'tracking',
                        'propeller', 'ad-system', 'fast-ads', 'analytics', 'shorturl', 'bit.ly',
                      ];
                      if (adDomains.some((domain) => url.includes(domain))) {
                        return false;
                      }

                      // Always allow the main streaming & CDN player domains
                      const allowedDomains = [
                        'nxsha.space', 'modiplay.xyz', 'hdplay4u.net', 'hdplay4u.tv',
                        'vidrift.net', 'vidrift.in', 'framextv.pro', 'framextv.xyz',
                        'vid-src.top', 'mirrorboxapi.web.app', 'vidfast.vc', 'vidfast.pro',
                        'vidbolt.xyz', 'vidbolt.st', 'tgvid.lovable.app', '0vidads.top',
                        'vidlink.pro', 'aniflow.cc', 'vidnest.fun', 'megaplay.buzz',
                        'vidsrc.su', 'vidora.ac', 'cinezo.live', 'vidstuck.st', 'vidstuck.cc',
                        'zxcstream.cc', 'fprime.at', '111movies.net', '111movies.com',
                        'vidqueen.st', 'mapple.fun', 'screenscape.fun', 'viduki.net',
                        'vidsrc.mov', 'vidsrc.pm', 'videasy.xyz', 'vidrock.net',
                        'superflix.to', 'vidup.to', 'movisu.app', 'vidspeed.sbs',
                        'vidy.st', 'vidcore.net', 'vidcore.io', 'cinevu.icu',
                        'way2movies.xyz', 'play.xpass.top', 'vidly.pro', 'playapi.cyou',
                        'drive.movie', 'cinesrc.st', 'vidsrc.wtf',
                        'vidsrc.sh', 'embed.su', '2embed.cc', 'vidzee.wtf',
                        'autoembed.to', 'sinya.st', 'allflix.org', 'vsembed.su',
                        'multiembed.mov', '1embed.lol', 'vidsrc2.ru',
                        'megacloud', 'vidcloud', 'rabbitstream', 'vizcloud', 'filemoon',
                        'streamtape', 'dood', 'googlevideo.com', 'cloudflare', 'akamai',
                        '.m3u8', '.mp4',
                      ];

                      if (allowedDomains.some((domain) => url.includes(domain))) {
                        return true;
                      }

                      // Block any top-frame user-click navigation to unknown external sites
                      if ((request as any).navigationType === 'click') {
                        return false;
                      }

                      return true;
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

          {/* Season & Episode Switcher (TV Shows & Anime Series) */}
          {(mediaType === 'tv' || (isAnimeContent && !isAnimeMovie)) && (
            <View style={styles.episodePickerCard}>
              <View style={styles.episodePickerHeader}>
                <ThemeText style={styles.episodePickerTitle}>
                  {isAniListOnly ? `Episodes (${seasonEpisodes.length || 12})` : `Season ${season} • Episode ${episode}`}
                </ThemeText>
                {!isAniListOnly && (detail?.number_of_seasons || 1) > 1 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seasonPillList}>
                    {Array.from({ length: detail.number_of_seasons }, (_, idx) => idx + 1).map((sNum) => {
                      const active = sNum === season;
                      return (
                        <TouchableOpacity
                          key={`watch-s-${sNum}`}
                          style={[styles.seasonChip, active && styles.seasonChipActive]}
                          onPress={() => {
                            setSeason(sNum);
                            setEpisode(1);
                            setIsReady(false);
                          }}
                        >
                          <ThemeText style={[styles.seasonChipText, active && styles.seasonChipTextActive]}>
                            S{sNum}
                          </ThemeText>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>

              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.episodePillList}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={5}
                data={
                  seasonEpisodes.length > 0
                    ? seasonEpisodes
                    : Array.from({ length: 12 }, (_, idx) => ({
                        episode_number: idx + 1,
                        name: `Episode ${idx + 1}`,
                      }))
                }
                keyExtractor={(ep) => `watch-ep-${season}-${ep.episode_number}`}
                renderItem={({ item: ep }) => {
                  const epNum = ep.episode_number;
                  const active = epNum === episode;
                  return (
                    <TouchableOpacity
                      style={[styles.epChip, active && styles.epChipActive]}
                      onPress={() => {
                        if (epNum === episode) return;
                        setEpisode(epNum);
                        setIsReady(false);
                        setError(false);
                      }}
                    >
                      <ThemeText style={[styles.epChipText, active && styles.epChipTextActive]}>
                        EP {epNum}
                      </ThemeText>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          )}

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

      {/* Menu-from-Button Server Selector Popover */}
      <Modal
        visible={serverModalVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="none"
        onRequestClose={() => closeServerModal()}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeServerModal()} />

          <RNAnimated.View
            style={[
              styles.serverPopoverClip,
              {
                top: insets.top + 62,
                opacity: serverMenuAnim,
                transform: [
                  {
                    translateX: serverMenuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [52, 0],
                    }),
                  },
                  {
                    translateY: serverMenuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-34, 0],
                    }),
                  },
                  {
                    scale: serverMenuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <BlurView intensity={85} tint="dark" style={styles.serverPopover}>
              <View style={styles.serverSheetHeader}>
                <View>
                  <ThemeText style={styles.sheetTitle}>Select Server</ThemeText>
                  <ThemeText style={styles.serverActiveSub} numberOfLines={1}>
                    Active: {currentServer.name}
                  </ThemeText>
                </View>
                <View style={styles.serverCountBadge}>
                  <View style={styles.activePulseDot} />
                  <ThemeText style={styles.serverCountText}>{dynamicServers.length} Ready</ThemeText>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(height * 0.45, 320) }}>
                <View style={styles.serverRowList}>
                  {dynamicServers.map((server, index) => {
                    const isActive = safeIndex === index;
                    return (
                      <TouchableOpacity
                        key={`modal-${server.id}-${server.name}`}
                        style={[styles.serverRowCard, isActive && styles.serverRowCardActive]}
                        onPress={() => {
                          closeServerModal(() => handleServerChange(index));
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
            </BlurView>
          </RNAnimated.View>
        </View>
      </Modal>

      <AdGuardDnsModal
        visible={dnsModalVisible}
        onContinue={handleDnsContinue}
        onOpenGuide={() => {
          setDnsModalVisible(false);
          navigation.navigate('DnsGuide');
        }}
      />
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
  shareBtnActive: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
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
  episodePickerCard: {
    marginHorizontal: 20,
    marginBottom: 18,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  episodePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  episodePickerTitle: {
    color: '#FFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  seasonPillList: {
    gap: 6,
  },
  seasonChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  seasonChipActive: {
    backgroundColor: Colors.primary,
  },
  seasonChipText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11.5,
    fontWeight: '700',
  },
  seasonChipTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  episodePillList: {
    gap: 8,
  },
  epChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  epChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  epChipText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12.5,
    fontWeight: '700',
  },
  epChipTextActive: {
    color: '#FFF',
    fontWeight: '800',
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
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  serverPopoverClip: {
    position: 'absolute',
    right: 20,
    width: Math.min(width - 36, 286),
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(12, 14, 20, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.68,
    shadowRadius: 24,
    elevation: 24,
  },
  serverPopover: {
    backgroundColor: 'rgba(10, 12, 18, 0.88)',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  serverSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sheetTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  serverActiveSub: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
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
