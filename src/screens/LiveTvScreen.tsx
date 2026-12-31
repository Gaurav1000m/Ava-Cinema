import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Image,
  TextInput,
  Modal,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  Platform,
  Pressable,
  KeyboardAvoidingView,
  Animated as RNAnimated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Search,
  SlidersHorizontal,
  X,
  Star,
  Plus,
  Play,
  Radio,
  Trash2,
  Check,
  Tv,
} from 'lucide-react-native';
import ThemeText from '../components/ThemeText';
import LiveTvPlayer from '../components/LiveTvPlayer';
import HlsPlayer from '../components/HlsPlayer';
import { SquashToggle } from '../components/MotionUI';
import { Colors } from '../constants/theme';
import {
  LiveChannel,
  LIVE_CATEGORIES,
  LIVE_REGIONS,
  LIVE_LANGUAGES,
  STREAMERS,
  StreamerBrand,
  fetchAllLiveChannels,
  getBundledJioTvChannels,
  getPersistentLiveCache,
  getSavedFavorites,
  saveFavorites,
  getSavedCustomChannels,
  saveCustomChannels,
  loadCustomPlaylistFromUrl,
  buildXtreamUrl,
  fallbackAvatarUrl,
  getWebStreamUrl,
} from '../services/livetv';
import { triggerLight, triggerSelection } from '../utils/haptics';

const { width } = Dimensions.get('window');
const HERO_CARD_WIDTH = Math.min(width - 36, 420);
const HERO_CARD_HEIGHT = Math.round(HERO_CARD_WIDTH * 0.56);
const PAGE_SIZE = 30;

const StreamerLogoCard = React.memo(({
  brand,
  active,
  count,
  onPress,
}: {
  brand: StreamerBrand;
  active: boolean;
  count?: number;
  onPress: () => void;
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <SquashToggle
      style={styles.streamerItem}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View
        style={[
          styles.streamerCircle,
          { backgroundColor: brand.bgColor },
          Boolean(brand.logo && !imgFailed) && styles.streamerCircleHasImg,
          active && styles.streamerCircleActive,
        ]}
      >
        {brand.logo && !imgFailed ? (
          <Image
            source={{ uri: brand.logo }}
            style={styles.streamerLogoImg}
            resizeMode="cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <ThemeText style={[styles.streamerFallbackText, { color: brand.color }]}>
            {brand.badgeText || brand.shortName.slice(0, 4)}
          </ThemeText>
        )}
      </View>
      <ThemeText
        style={[styles.streamerName, active && styles.streamerNameActive]}
        numberOfLines={1}
      >
        {brand.name}
      </ThemeText>
      {typeof count === 'number' && count > 0 && (
        <ThemeText style={styles.streamerCount}>{count}</ThemeText>
      )}
    </SquashToggle>
  );
});

const ChannelLogo = React.memo(({ uri, name, size = 48 }: { uri?: string; name: string; size?: number }) => {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [uri]);

  const finalUri = !errored && uri ? uri : fallbackAvatarUrl(name);

  return (
    <Image
      source={{ uri: finalUri }}
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        backgroundColor: '#1E1E22',
      }}
      resizeMode="contain"
      onError={() => setErrored(true)}
    />
  );
});

const LiveTvScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const [heroPreviewReady, setHeroPreviewReady] = useState(true);

  useEffect(() => {
    setHeroPreviewReady(isFocused);
  }, [isFocused]);

  // Initialize ONCE synchronously from singleton JioTV cache so Frame 1 is instant!
  const initialJio = useMemo(() => {
    try {
      return getBundledJioTvChannels();
    } catch {
      return [];
    }
  }, []);

  const [allChannels, setAllChannels] = useState<LiveChannel[]>(initialJio);
  const [customChannels, setCustomChannels] = useState<LiveChannel[]>([]);
  const [sourceCounts, setSourceCounts] = useState<Record<string, number>>(() => ({
    jiotv: initialJio.length,
  }));
  const [favorites, setFavorites] = useState<LiveChannel[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  // UI filters & controls
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchPillAnim = useRef(new RNAnimated.Value(0)).current;

  const toggleSearch = () => {
    triggerLight();
    if (!searchOpen) {
      setSearchOpen(true);
      searchPillAnim.setValue(0);
      RNAnimated.timing(searchPillAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }).start();
    } else {
      RNAnimated.timing(searchPillAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        setSearchOpen(false);
        setSearchQuery('');
      });
    }
  };
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [selectedStreamer, setSelectedStreamer] = useState('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showCustomOnly, setShowCustomOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Hero slider active index
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroFailedIds, setHeroFailedIds] = useState<Record<string, boolean>>({});
  const heroListRef = useRef<FlatList<LiveChannel>>(null);

  // Modals + spring animation (matching app filter/server modal feel)
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const filterAnim = useRef(new RNAnimated.Value(0)).current;
  const customAnim = useRef(new RNAnimated.Value(0)).current;

  const openFilterModal = () => {
    setFilterModalVisible(true);
    filterAnim.setValue(0);
    RNAnimated.timing(filterAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();
  };

  const closeFilterModal = (cb?: () => void) => {
    RNAnimated.timing(filterAnim, {
      toValue: 0,
      duration: 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setFilterModalVisible(false);
      cb?.();
    });
  };

  const openCustomModal = () => {
    setCustomError('');
    setCustomModalVisible(true);
  };

  const closeCustomModal = () => {
    setCustomModalVisible(false);
  };
  const [customTab, setCustomTab] = useState<'url' | 'xtream'>('url');
  const [customUrl, setCustomUrl] = useState('');
  const [xtreamHost, setXtreamHost] = useState('');
  const [xtreamUser, setXtreamUser] = useState('');
  const [xtreamPass, setXtreamPass] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState('');

  const loadData = useCallback(async (force = false) => {
    try {
      setLoadError('');
      // Load saved favorites, custom channels & persistent disk cache immediately (<20ms)
      const [favs, custom, diskCache] = await Promise.all([
        getSavedFavorites(),
        getSavedCustomChannels(),
        !force ? getPersistentLiveCache() : Promise.resolve(null),
      ]);
      setFavorites(favs);
      setCustomChannels(custom);
      if (diskCache && diskCache.channels.length > 0) {
        setAllChannels(diskCache.channels);
        setSourceCounts(diskCache.sourceCounts);
        if (!diskCache.isStale && !force) {
          return;
        }
      }

      // Fetch/revalidate remote playlists (Sony LIV, Zee5, Yupp TV, Dangal Play, etc.) in background
      const res = await fetchAllLiveChannels(force);
      if (res.channels.length > 0) {
        setAllChannels(res.channels);
        setSourceCounts(res.sourceCounts);
      }
    } catch {
      // Keep already-displayed cached channels intact
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData(false);
    }, 120);
    return () => clearTimeout(t);
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setHeroFailedIds({});
    loadData(true);
  }, [loadData]);

  const combinedChannels = useMemo(() => {
    return [...customChannels, ...allChannels];
  }, [customChannels, allChannels]);

  // Hero Slider: curated verified public HLS streams FIRST + JioTV backup links for automatic failover
  const heroChannels = useMemo(() => {
    const token =
      '__hdnea__=st=1798691463~exp=1798777863~acl=/*~hmac=512de60789c36c9c21974b89a16abb687a7ef8b0cc2ecad51df771c4e643e3cb';
    const featured: LiveChannel[] = [
      {
        id: 'hero-dangal',
        name: 'Dangal TV',
        logo: 'https://dangaplay-json.s3.ap-south-1.amazonaws.com/Dangal_16x9.jpg',
        category: 'Entertainment',
        country: 'in',
        languages: ['hin'],
        source: 'dangalplay',
        sourceName: 'Dangal Play',
        url: 'https://live-dangal.akamaized.net/liveabr/playlist.m3u8',
        urls: [
          'https://live-dangal.akamaized.net/liveabr/playlist.m3u8',
          `https://live-dangal.akamaized.net/liveabr/playlist.m3u8?${token}`,
        ],
        streamCount: 2,
        isMpd: false,
      },
      {
        id: 'hero-9xm',
        name: '9XM',
        logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/9xm.png',
        category: 'Music',
        country: 'in',
        languages: ['hin'],
        source: 'india',
        sourceName: '9XM 1080p',
        url: 'https://wiselp.wiseplayout.com/9XM/master.m3u8',
        urls: [
          'https://wiselp.wiseplayout.com/9XM/master.m3u8',
          `https://jiotvmblive.cdn.jio.com/bpk-tv/9xm/HLSPartner/index.m3u8?${token}`,
        ],
        streamCount: 2,
        isMpd: false,
      },
      {
        id: 'hero-b4umovies',
        name: 'B4U Movies',
        logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/b4u_movies.png',
        category: 'Movies',
        country: 'in',
        languages: ['hin'],
        source: 'india',
        sourceName: 'B4U Movies',
        url: 'https://cdn.pishow.tv/ott/live/419/master.m3u8',
        urls: [
          'https://cdn.pishow.tv/ott/live/419/master.m3u8',
          `https://jiotvmblive.cdn.jio.com/bpk-tv/b4u_movies/HLSPartner/index.m3u8?${token}`,
        ],
        streamCount: 2,
        isMpd: false,
      },
      {
        id: 'hero-9xtashan',
        name: '9X Tashan',
        logo: 'https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_TASHAN/images/LOGO_HD/image.png',
        category: 'Music',
        country: 'in',
        languages: ['pan', 'hin'],
        source: 'india',
        sourceName: '9X Tashan',
        url: 'https://amg01281-9xmediapvtltd-9xtashan-samsungin-xz1sd.amagi.tv/playlist/amg01281-9xmediapvtltd-9xtashan-samsungin/playlist.m3u8',
        urls: [
          'https://amg01281-9xmediapvtltd-9xtashan-samsungin-xz1sd.amagi.tv/playlist/amg01281-9xmediapvtltd-9xtashan-samsungin/playlist.m3u8',
        ],
        streamCount: 1,
        isMpd: false,
      },
      {
        id: 'hero-aajtak',
        name: 'Aaj Tak HD',
        logo: 'https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AAJ_TAK/images/LOGO_HD/image.png',
        category: 'News',
        country: 'in',
        languages: ['hin'],
        source: 'india',
        sourceName: 'Aaj Tak HD',
        url: 'https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8',
        urls: [
          'https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8',
          'https://d1rc86nwwc9fag.cloudfront.net/vglive-sk-791258/master.m3u8',
        ],
        streamCount: 2,
        isMpd: false,
      },
      {
        id: 'hero-sethd',
        name: 'SET HD (Sony LIV)',
        logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/11/1d/5d/111d5d32-39bb-6b44-2037-a0b2cc34c076/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg',
        category: 'Entertainment',
        country: 'in',
        languages: ['hin'],
        source: 'sonyliv',
        sourceName: 'Sony LIV',
        url: 'https://sonylifetime.streamxlivenow.workers.dev/sethdgb.m3u8',
        urls: ['https://sonylifetime.streamxlivenow.workers.dev/sethdgb.m3u8'],
        streamCount: 1,
        isMpd: false,
      },
      {
        id: 'hero-zeenews',
        name: 'Zee News',
        logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuqgsvfVCC5WZxPxIp7vXTQ11WpCqTd8BZeg&s',
        category: 'News',
        country: 'in',
        languages: ['hin'],
        source: 'zee5',
        sourceName: 'Zee5 India',
        url: 'https://dknttpxmr0dwf.cloudfront.net/index_57.m3u8',
        urls: [
          'https://dknttpxmr0dwf.cloudfront.net/index_57.m3u8',
          'https://dknttpxmr0dwf.cloudfront.net/index_2.m3u8',
        ],
        streamCount: 2,
        isMpd: false,
      },
    ];

    // Attach any additional backup links discovered across merged playlists
    return featured.map((f) => {
      const match = allChannels.find(
        (c) => c.name.toLowerCase().trim() === f.name.toLowerCase().split(' (')[0].trim()
      );
      if (match && match.urls.length > 0) {
        const mergedUrls = Array.from(new Set([...f.urls, ...match.urls]));
        return {
          ...f,
          urls: mergedUrls,
          streamCount: mergedUrls.length,
        };
      }
      return f;
    });
  }, [allChannels]);

  // Fast A-Z sort without slow Hermes localeCompare on every render
  const filteredChannels = useMemo(() => {
    // When user types a search query, search across ALL channels & playlists so nothing is hidden!
    const isSearching = Boolean(searchQuery.trim());
    let list: LiveChannel[] = isSearching
      ? combinedChannels
      : showFavoritesOnly
      ? favorites
      : showCustomOnly
      ? customChannels
      : combinedChannels;

    let needsSort = !isSearching && (showFavoritesOnly || showCustomOnly);

    if (!isSearching && !showFavoritesOnly && !showCustomOnly) {
      if (selectedStreamer !== 'all') {
        list = list.filter(
          (c) =>
            c.source === selectedStreamer ||
            (Array.isArray(c.streams) && c.streams.some((s) => s.source === selectedStreamer))
        );
      }
      if (selectedCategory !== 'all') {
        const cat = selectedCategory.toLowerCase();
        list = list.filter((c) => c.category.toLowerCase().includes(cat));
      }
      if (selectedRegion !== 'all') {
        const reg = selectedRegion.toLowerCase();
        list = list.filter((c) => c.country.toLowerCase() === reg);
      }
      if (selectedLanguage !== 'all') {
        const lang = selectedLanguage.toLowerCase();
        list = list.filter(
          (c) =>
            c.languages.some((l) => l.toLowerCase().includes(lang)) ||
            c.name.toLowerCase().includes(lang)
        );
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.sourceName.toLowerCase().includes(q)
      );
    }

    if (needsSort) {
      return [...list].sort((a, b) => {
        const la = (a.name || '').toLowerCase();
        const lb = (b.name || '').toLowerCase();
        return la < lb ? -1 : la > lb ? 1 : 0;
      });
    }
    return list;
  }, [
    combinedChannels,
    customChannels,
    favorites,
    showFavoritesOnly,
    showCustomOnly,
    selectedStreamer,
    selectedCategory,
    selectedRegion,
    selectedLanguage,
    searchQuery,
  ]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedCategory,
    selectedRegion,
    selectedLanguage,
    selectedStreamer,
    showFavoritesOnly,
    showCustomOnly,
    searchQuery,
  ]);

  const displayedChannels = useMemo(
    () => filteredChannels.slice(0, visibleCount),
    [filteredChannels, visibleCount]
  );
  const hasMore = visibleCount < filteredChannels.length;

  const isFavorite = useCallback(
    (ch: LiveChannel) => favorites.some((f) => f.id === ch.id && f.url === ch.url),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (ch: LiveChannel) => {
      triggerSelection();
      setFavorites((prev) => {
        const exists = prev.some((f) => f.id === ch.id && f.url === ch.url);
        const next = exists
          ? prev.filter((f) => !(f.id === ch.id && f.url === ch.url))
          : [ch, ...prev].slice(0, 60);
        saveFavorites(next);
        return next;
      });
    },
    []
  );

  const openPlayer = useCallback(
    (channel: LiveChannel) => {
      triggerLight();
      navigation.navigate('LiveTvPlayer', {
        channel,
        channels: filteredChannels.length > 0 ? filteredChannels.slice(0, 80) : [channel],
      });
    },
    [navigation, filteredChannels]
  );

  const handleLoadCustom = async () => {
    setCustomError('');
    let url = customUrl.trim();
    if (customTab === 'xtream') {
      if (!xtreamHost.trim() || !xtreamUser.trim() || !xtreamPass.trim()) {
        setCustomError('Enter Xtream host URL, username, and password.');
        return;
      }
      url = buildXtreamUrl(xtreamHost, xtreamUser, xtreamPass);
    } else if (!url) {
      setCustomError('Enter a direct stream URL (.m3u8 / .mpd) or M3U playlist URL.');
      return;
    }

    setCustomLoading(true);
    try {
      const parsed = await loadCustomPlaylistFromUrl(url);
      const next = [...parsed, ...customChannels].slice(0, 500);
      setCustomChannels(next);
      await saveCustomChannels(next);
      setCustomUrl('');
      setCustomModalVisible(false);
      setShowFavoritesOnly(false);
      setShowCustomOnly(true);
      setSelectedStreamer('all');
      if (parsed.length === 1) {
        // Direct single stream URL plays immediately
        navigation.navigate('LiveTvPlayer', { channel: parsed[0], channels: next });
      }
    } catch (err: any) {
      setCustomError(err?.message || 'Failed to load custom stream or playlist.');
    } finally {
      setCustomLoading(false);
    }
  };

  const clearCustomChannels = async () => {
    triggerLight();
    setCustomChannels([]);
    await saveCustomChannels([]);
    setShowCustomOnly(false);
  };

  const activeFilterCount =
    (selectedRegion !== 'all' ? 1 : 0) +
    (selectedLanguage !== 'all' ? 1 : 0) +
    (selectedStreamer !== 'all' ? 1 : 0);

  const [heroStreamIdx, setHeroStreamIdx] = useState<Record<string, number>>({});

  const renderHeroItem = ({ item, index }: { item: LiveChannel; index: number }) => {
    const isActiveSlide = index === heroIndex;
    const previewFailed = Boolean(heroFailedIds[item.id]);
    const hUrls = item.urls?.length ? item.urls : [item.url];
    const hIdx = heroStreamIdx[item.id] || 0;
    const activeHeroUrl = hUrls[hIdx] || item.url;

    const handleHeroError = () => {
      if (hIdx + 1 < hUrls.length) {
        setHeroStreamIdx((prev) => ({ ...prev, [item.id]: hIdx + 1 }));
      } else {
        setHeroFailedIds((prev) => ({ ...prev, [item.id]: true }));
      }
    };

    return (
      <TouchableOpacity
        style={styles.heroCard}
        activeOpacity={0.92}
        onPress={() => openPlayer(item)}
      >
        {/* Instant 0ms Poster / Logo Background (always visible, never black!) */}
        <LinearGradient
          colors={['#1E293B', '#0F172A', '#000000']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {Boolean(item.logo && !item.logo.includes('ui-avatars')) && (
          <Image
            source={{ uri: item.logo }}
            style={[StyleSheet.absoluteFill, { opacity: 0.42 }]}
            resizeMode="cover"
          />
        )}

        {/* Background Live Stream Preview (muted trailer autoplay with automatic backup failover!) */}
        {isFocused && heroPreviewReady && isActiveSlide && !previewFailed && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {Platform.OS === 'web' && !item.isMpd ? (
              <HlsPlayer
                key={`hero-hls-${item.id}-${hIdx}-${activeHeroUrl}`}
                src={getWebStreamUrl(activeHeroUrl)}
                autoPlay
                isLive
                muted
                contentFit="cover"
                hasBackup={hIdx + 1 < hUrls.length}
                onError={handleHeroError}
              />
            ) : (
              <LiveTvPlayer
                key={`hero-nat-${item.id}-${hIdx}-${activeHeroUrl}`}
                src={activeHeroUrl}
                isMpd={/\.mpd(\?|$)/i.test(activeHeroUrl)}
                drm={item.drm}
                clearKeys={item.clearKeys}
                headers={item.headers}
                cookie={item.cookie}
                userAgent={item.userAgent}
                autoPlay
                muted
                showControls={false}
                showLiveBadge={false}
                contentFit="cover"
                hasBackup={hIdx + 1 < hUrls.length}
                onError={handleHeroError}
              />
            )}
          </View>
        )}

        {/* Subtle bottom scrim solely so the corner channel logo stays crisp */}
        <LinearGradient
          colors={['transparent', 'transparent', 'rgba(0,0,0,0.68)']}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* ONLY Channel Logo anchored on one side (bottom-left) */}
        <View style={styles.heroLogoCorner} pointerEvents="none">
          <ChannelLogo uri={item.logo} name={item.name} size={50} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderChannelRow = ({ item }: { item: LiveChannel }) => {
    const fav = isFavorite(item);
    return (
      <TouchableOpacity
        style={styles.channelRow}
        activeOpacity={0.78}
        onPress={() => openPlayer(item)}
      >
        <ChannelLogo uri={item.logo} name={item.name} size={48} />

        <View style={styles.channelInfo}>
          <ThemeText style={styles.channelName} numberOfLines={1}>
            {item.name}
          </ThemeText>
          <View style={styles.channelMetaRow}>
            <View style={styles.channelLiveMini}>
              <View style={styles.liveDotMini} />
              <ThemeText style={styles.channelLiveMiniText}>LIVE</ThemeText>
            </View>
            <ThemeText style={styles.channelMetaText} numberOfLines={1}>
              {item.category} • {item.sourceName}
              {item.streamCount > 1 ? ` • ${item.streamCount} streams` : ''}
            </ThemeText>
          </View>
        </View>

        <TouchableOpacity
          style={styles.favBtn}
          onPress={() => toggleFavorite(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Star
            size={19}
            color={fav ? Colors.star : '#8E8E93'}
            fill={fav ? Colors.star : 'none'}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const ListHeader = (
    <View>
      {/* 1. Pill-shaped Category Slider (exact HomeScreen filterPill style + SquashToggle animation) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <SquashToggle
          style={[
            styles.categoryPill,
            showFavoritesOnly && styles.categoryPillActive,
          ]}
          onPress={() => {
            triggerSelection();
            setShowCustomOnly(false);
            setShowFavoritesOnly((v) => !v);
          }}
        >
          <Star
            size={13}
            color={showFavoritesOnly ? '#FFF' : 'rgba(255,255,255,0.85)'}
            fill={showFavoritesOnly ? '#FFF' : 'none'}
          />
          <ThemeText
            style={[
              styles.categoryText,
              showFavoritesOnly && styles.categoryTextActive,
            ]}
          >
            Favorites{favorites.length > 0 ? ` (${favorites.length})` : ''}
          </ThemeText>
        </SquashToggle>

        {customChannels.length > 0 && (
          <SquashToggle
            style={[
              styles.categoryPill,
              showCustomOnly && styles.categoryPillActive,
            ]}
            onPress={() => {
              triggerSelection();
              setShowFavoritesOnly(false);
              setShowCustomOnly((v) => !v);
            }}
          >
            <Radio
              size={13}
              color={showCustomOnly ? '#FFF' : Colors.primary}
            />
            <ThemeText
              style={[
                styles.categoryText,
                showCustomOnly && styles.categoryTextActive,
              ]}
            >
              My Playlist ({customChannels.length})
            </ThemeText>
          </SquashToggle>
        )}

        {LIVE_CATEGORIES.map((cat) => {
          const active =
            !showFavoritesOnly && !showCustomOnly && selectedCategory === cat.id;
          return (
            <SquashToggle
              key={cat.id}
              style={[styles.categoryPill, active && styles.categoryPillActive]}
              onPress={() => {
                triggerSelection();
                setShowFavoritesOnly(false);
                setShowCustomOnly(false);
                setSelectedCategory(cat.id);
              }}
            >
              <ThemeText
                style={[styles.categoryText, active && styles.categoryTextActive]}
              >
                {cat.name}
              </ThemeText>
            </SquashToggle>
          );
        })}
      </ScrollView>

      {/* 2. Rectangular Hero Slider with Live Stream Background */}
      {heroChannels.length > 0 && !searchQuery.trim() && (
        <View style={styles.heroSection}>
          <FlatList
            ref={heroListRef}
            data={heroChannels}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={HERO_CARD_WIDTH + 12}
            decelerationRate="fast"
            contentContainerStyle={styles.heroScrollContent}
            keyExtractor={(item) => `hero-${item.id}`}
            renderItem={renderHeroItem}
            onMomentumScrollEnd={(e) => {
              const offsetX = e.nativeEvent.contentOffset.x;
              const idx = Math.round(offsetX / (HERO_CARD_WIDTH + 12));
              if (idx >= 0 && idx < heroChannels.length) {
                setHeroIndex(idx);
              }
            }}
          />
          {/* Pagination dots */}
          <View style={styles.heroDots}>
            {heroChannels.map((c, idx) => (
              <View
                key={`dot-${c.id}`}
                style={[
                  styles.heroDot,
                  idx === heroIndex && styles.heroDotActive,
                ]}
              />
            ))}
          </View>
        </View>
      )}

      {/* 3. Popular Streamers Icon Slider */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <ThemeText style={styles.sectionTitle}>Popular Streamers</ThemeText>
          {selectedStreamer !== 'all' && (
            <TouchableOpacity onPress={() => setSelectedStreamer('all')}>
              <ThemeText style={styles.clearLink}>Show All</ThemeText>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.streamersScroll}
        >
          {STREAMERS.map((brand) => (
            <StreamerLogoCard
              key={brand.id}
              brand={brand}
              active={selectedStreamer === brand.id}
              count={sourceCounts[brand.id]}
              onPress={() => {
                triggerSelection();
                setShowFavoritesOnly(false);
                setShowCustomOnly(false);
                setSelectedStreamer((prev) => (prev === brand.id ? 'all' : brand.id));
              }}
            />
          ))}
        </ScrollView>
      </View>

      {/* 4. Vertical Alphabetical Channel List Header */}
      <View style={styles.listHeaderRow}>
        <View>
          <ThemeText style={styles.sectionTitle}>
            {showFavoritesOnly
              ? 'Favorite Channels'
              : showCustomOnly
              ? 'My Playlist'
              : selectedStreamer !== 'all'
              ? STREAMERS.find((s) => s.id === selectedStreamer)?.name || 'Channels'
              : 'All Channels (A–Z)'}
          </ThemeText>
          <ThemeText style={styles.listSubtitle}>
            {filteredChannels.length} channels available
          </ThemeText>
        </View>
        {showCustomOnly && customChannels.length > 0 && (
          <TouchableOpacity
            style={styles.clearCustomBtn}
            onPress={clearCustomChannels}
          >
            <Trash2 size={14} color="#FF453A" />
            <ThemeText style={styles.clearCustomText}>Clear</ThemeText>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const ListFooter = (
    <View style={{ paddingBottom: insets.bottom + 140, paddingTop: 10 }}>
      {hasMore && (
        <TouchableOpacity
          style={styles.loadMoreBtn}
          activeOpacity={0.82}
          onPress={() => {
            triggerLight();
            setVisibleCount((prev) => prev + PAGE_SIZE);
          }}
        >
          <ThemeText style={styles.loadMoreText}>
            Load More ({filteredChannels.length - visibleCount} remaining)
          </ThemeText>
        </TouchableOpacity>
      )}
    </View>
  );

  const ListEmpty = loading ? (
    <View style={styles.emptyBox}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <ThemeText style={styles.emptyText}>Loading Live TV channels...</ThemeText>
    </View>
  ) : (
    <View style={styles.emptyBox}>
      <Tv size={36} color="#555" />
      <ThemeText style={styles.emptyTitle}>
        {loadError || 'No channels found'}
      </ThemeText>
      <ThemeText style={styles.emptyText}>
        {showFavoritesOnly
          ? 'Tap the star icon on any channel to save it here.'
          : selectedStreamer === 'jiotv' && !sourceCounts['jiotv']
          ? 'JioTV playlist is currently protected/unavailable from this network. Tap + to add a working M3U link.'
          : 'Try adjusting your search or filter settings.'}
      </ThemeText>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      {/* Top Header: "Live Tv" ALWAYS visible + Circle Search Button stretching into pill + Filter Button */}
      <View style={styles.header}>
        <ThemeText style={styles.headerTitle}>Live Tv</ThemeText>
        <View style={styles.headerActions}>
          {searchOpen ? (
            <RNAnimated.View
              style={[
                styles.expandingSearchPill,
                {
                  width: searchPillAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [40, Math.min(width - 178, 210)],
                  }),
                  opacity: searchPillAnim,
                },
              ]}
            >
              <Search color={Colors.primary} size={16} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search..."
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.searchInput}
                autoFocus
                returnKeyType="search"
              />
              <TouchableOpacity
                style={styles.searchClosePill}
                onPress={() => {
                  if (searchQuery.trim().length > 0) {
                    setSearchQuery('');
                  } else {
                    toggleSearch();
                  }
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <X color="#FFF" size={14} />
              </TouchableOpacity>
            </RNAnimated.View>
          ) : (
            <SquashToggle
              style={styles.headerIconBtn}
              activeOpacity={0.82}
              onPress={toggleSearch}
            >
              <Search color="#FFF" size={19} />
            </SquashToggle>
          )}
          <SquashToggle
            style={[
              styles.headerIconBtn,
              activeFilterCount > 0 && styles.headerIconBtnActive,
            ]}
            activeOpacity={0.82}
            onPress={() => {
              triggerLight();
              openFilterModal();
            }}
          >
            <SlidersHorizontal color="#FFF" size={19} />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <ThemeText style={styles.filterBadgeText}>
                  {activeFilterCount}
                </ThemeText>
              </View>
            )}
          </SquashToggle>
        </View>
      </View>

      {/* Main Scrollable Content (Category Pills + Hero + Streamers + Vertical A–Z List + Load More) */}
      <FlatList
        data={displayedChannels}
        keyExtractor={(item, idx) => `${item.id}-${item.url}-${idx}`}
        renderItem={renderChannelRow}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={ListEmpty}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
      />

      {/* Compact Floating Action Button (+) — press animation only */}
      <SquashToggle
        style={[
          styles.fab,
          { bottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 18) + 86 },
        ]}
        activeOpacity={0.85}
        onPress={() => {
          triggerLight();
          openCustomModal();
        }}
      >
        <Plus color="#FFF" size={22} strokeWidth={2.5} />
      </SquashToggle>

      {/* Library-style Anchored Filter Popover (no crashing Modal!) */}
      {filterModalVisible && (
        <Pressable
          style={styles.filterMenuBackdrop}
          onPress={() => closeFilterModal()}
        >
          <RNAnimated.View
            style={[
              styles.filterMenuPopover,
              {
                top: insets.top + 60,
                opacity: filterAnim,
                transform: [
                  {
                    scale: filterAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1],
                    }),
                  },
                  {
                    translateY: filterAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-18, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <ThemeText style={styles.filterMenuTitle}>Filter Channels</ThemeText>
              <TouchableOpacity onPress={() => closeFilterModal()}>
                <X color="#FFF" size={18} />
              </TouchableOpacity>
            </View>

            <ThemeText style={styles.filterGroupLabel}>Region</ThemeText>
            <View style={styles.chipWrap}>
              {LIVE_REGIONS.map((reg) => {
                const active = selectedRegion === reg.code;
                return (
                  <SquashToggle
                    key={reg.code}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => {
                      triggerSelection();
                      setSelectedRegion(reg.code);
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {reg.name}
                    </ThemeText>
                  </SquashToggle>
                );
              })}
            </View>

            <ThemeText style={styles.filterGroupLabel}>Language</ThemeText>
            <View style={styles.chipWrap}>
              {LIVE_LANGUAGES.map((lang) => {
                const active = selectedLanguage === lang.code;
                return (
                  <SquashToggle
                    key={lang.code}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => {
                      triggerSelection();
                      setSelectedLanguage(lang.code);
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {lang.name}
                    </ThemeText>
                  </SquashToggle>
                );
              })}
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  setSelectedRegion('all');
                  setSelectedLanguage('all');
                  setSelectedStreamer('all');
                  setSelectedCategory('all');
                  setShowFavoritesOnly(false);
                  setShowCustomOnly(false);
                }}
              >
                <ThemeText style={styles.modalSecondaryText}>Reset</ThemeText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => closeFilterModal()}
              >
                <Check color="#FFF" size={16} />
                <ThemeText style={styles.modalPrimaryText}>Apply</ThemeText>
              </TouchableOpacity>
            </View>
          </RNAnimated.View>
        </Pressable>
      )}

      {/* Compact Anchored FAB (+) Popover (matching Filter popover animation) */}
      {customModalVisible && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.fabPopoverBackdropWrap}
          pointerEvents="box-none"
        >
          <Pressable
            style={styles.filterMenuBackdrop}
            onPress={closeCustomModal}
          >
            <View
              style={[
                styles.fabPopoverSheet,
                {
                  bottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 18) + 144,
                },
              ]}
            >
              <Pressable style={styles.fabPopoverInner} onPress={() => {}}>
                <View style={styles.modalHeader}>
                  <ThemeText style={styles.filterMenuTitle}>Add Custom Stream</ThemeText>
                  <TouchableOpacity onPress={closeCustomModal}>
                    <X color="#FFF" size={19} />
                  </TouchableOpacity>
                </View>

                <View style={styles.tabSwitchRow}>
                  <TouchableOpacity
                    style={[
                      styles.tabSwitchBtn,
                      customTab === 'url' && styles.tabSwitchBtnActive,
                    ]}
                    onPress={() => {
                      setCustomTab('url');
                      setCustomError('');
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.tabSwitchText,
                        customTab === 'url' && styles.tabSwitchTextActive,
                      ]}
                    >
                      M3U / Stream
                    </ThemeText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.tabSwitchBtn,
                      customTab === 'xtream' && styles.tabSwitchBtnActive,
                    ]}
                    onPress={() => {
                      setCustomTab('xtream');
                      setCustomError('');
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.tabSwitchText,
                        customTab === 'xtream' && styles.tabSwitchTextActive,
                      ]}
                    >
                      Xtream Codes
                    </ThemeText>
                  </TouchableOpacity>
                </View>

                {customTab === 'url' ? (
                  <View style={styles.inputGroup}>
                    <ThemeText style={styles.inputLabel}>
                      Playlist (.m3u / JSON) or Direct (.m3u8 / .mpd)
                    </ThemeText>
                    <TextInput
                      value={customUrl}
                      onChangeText={setCustomUrl}
                      placeholder="https://example.com/playlist.m3u"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                ) : (
                  <View style={styles.inputGroup}>
                    <TextInput
                      value={xtreamHost}
                      onChangeText={setXtreamHost}
                      placeholder="Server URL (http://host:port)"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TextInput
                      value={xtreamUser}
                      onChangeText={setXtreamUser}
                      placeholder="Username"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TextInput
                      value={xtreamPass}
                      onChangeText={setXtreamPass}
                      placeholder="Password"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      secureTextEntry
                    />
                  </View>
                )}

                {!!customError && (
                  <ThemeText style={styles.customErrorText}>{customError}</ThemeText>
                )}

                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { marginTop: 12, flex: 0 }]}
                  onPress={handleLoadCustom}
                  disabled={customLoading}
                  activeOpacity={0.82}
                >
                  {customLoading ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <>
                      <Play color="#FFF" size={14} fill="#FFF" />
                      <ThemeText style={styles.modalPrimaryText}>
                        Load & Stream
                      </ThemeText>
                    </>
                  )}
                </TouchableOpacity>
              </Pressable>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  headerIconBtnActive: {
    backgroundColor: 'rgba(0,122,255,0.72)',
    borderColor: 'rgba(130,195,255,0.65)',
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FF453A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  searchPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  searchPillBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  expandingSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(24,26,32,0.98)',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  searchClosePill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterMenuBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1200,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  filterMenuPopover: {
    position: 'absolute',
    right: 16,
    width: Math.min(width - 32, 310),
    borderRadius: 22,
    backgroundColor: 'rgba(22, 24, 30, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 20,
  },
  filterMenuTitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginBottom: 12,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    paddingVertical: 0,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    alignItems: 'center',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  categoryPillActive: {
    backgroundColor: 'rgba(0,122,255,0.78)',
    borderColor: 'rgba(140,200,255,0.68)',
  },
  categoryText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '700',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  heroSection: {
    marginBottom: 18,
  },
  heroScrollContent: {
    paddingHorizontal: 18,
    gap: 12,
  },
  heroCard: {
    width: HERO_CARD_WIDTH,
    height: HERO_CARD_HEIGHT,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0A0A0C',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    position: 'relative',
  },
  heroLogoCorner: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(220,38,38,0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFF',
  },
  heroLiveText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroSourcePill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  heroSourceText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroLogoBox: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#1C1C1E',
  },
  heroTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '800',
  },
  heroMeta: {
    color: '#D1D1D6',
    fontSize: 12,
    marginTop: 2,
  },
  heroPlayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  heroDotActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
  sectionBlock: {
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  clearLink: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  streamersScroll: {
    paddingHorizontal: 18,
    gap: 14,
  },
  streamerItem: {
    alignItems: 'center',
    width: 72,
  },
  streamerCircle: {
    width: 62,
    height: 62,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  streamerCircleHasImg: {
    padding: 0,
  },
  streamerCircleActive: {
    borderColor: Colors.primary,
    transform: [{ scale: 1.05 }],
  },
  streamerLogoImg: {
    width: '100%',
    height: '100%',
  },
  streamerFallbackText: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  streamerName: {
    color: '#D1D1D6',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  streamerNameActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  streamerCount: {
    color: '#8E8E93',
    fontSize: 10,
    marginTop: 1,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  listSubtitle: {
    color: '#8E8E93',
    fontSize: 12,
    marginTop: 2,
  },
  clearCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,69,58,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearCustomText: {
    color: '#FF453A',
    fontSize: 12,
    fontWeight: '600',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  channelInfo: {
    flex: 1,
  },
  channelName: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  channelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  channelLiveMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(220,38,38,0.18)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  liveDotMini: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FF453A',
  },
  channelLiveMiniText: {
    color: '#FF453A',
    fontSize: 9,
    fontWeight: '800',
  },
  channelMetaText: {
    color: '#8E8E93',
    fontSize: 12,
    flexShrink: 1,
  },
  favBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 28,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  loadMoreText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: '#8E8E93',
    fontSize: 13,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 18,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,122,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(150,205,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 12,
    zIndex: 1001,
  },
  fabPopoverBackdropWrap: {
    ...StyleSheet.absoluteFill,
    zIndex: 1300,
  },
  fabPopoverSheet: {
    position: 'absolute',
    right: 16,
    width: Math.min(width - 32, 310),
    borderRadius: 22,
    backgroundColor: 'rgba(18, 20, 26, 0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 20,
  },
  fabPopoverInner: {
    width: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalSheet: {
    backgroundColor: '#161619',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  filterGroupLabel: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(0,122,255,0.78)',
    borderColor: 'rgba(140,200,255,0.68)',
  },
  filterChipText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#252529',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecondaryText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  tabSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#232327',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tabSwitchBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabSwitchBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabSwitchText: {
    color: '#AEAEB2',
    fontSize: 13,
    fontWeight: '600',
  },
  tabSwitchTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  inputGroup: {
    gap: 10,
  },
  inputLabel: {
    color: '#AEAEB2',
    fontSize: 12,
    marginBottom: 2,
  },
  modalInput: {
    backgroundColor: '#232327',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    color: '#FFF',
    fontSize: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  customErrorText: {
    color: '#FF453A',
    fontSize: 12,
    marginTop: 8,
  },
});

export default LiveTvScreen;
