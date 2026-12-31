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
  Eye,
  EyeOff,
  RefreshCw,
  Clock,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react-native';
import ThemeText from '../components/ThemeText';
import LiveTvPlayer from '../components/LiveTvPlayer';
import HlsPlayer from '../components/HlsPlayer';
import { SquashToggle } from '../components/MotionUI';
import { Colors } from '../constants/theme';
import {
  LiveChannel,
  CustomPlaylistSource,
  XtreamAccountMeta,
  VERIFIED_VIP_PORTALS,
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
  getSavedCustomSources,
  saveCustomSources,
  getActiveVipPortals,
  markPortalExpired,
  isCustomCleared,
  setCustomCleared,
  formatExpiryDateTime,
  formatExpiryRemaining,
  isPortalExpired,
  extractXtreamFromUrl,
  extractStalkerFromText,
  normalizeMacAddress,
  normalizeServerUrl,
  loadCustomPlaylistFromUrl,
  loadXtreamWithMeta,
  loadStalkerWithMeta,
  verifyAndPrunePortals,
  reloadSavedCustomSources,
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
          Boolean((brand.localLogo || brand.logo) && !imgFailed) && styles.streamerCircleHasImg,
          active && styles.streamerCircleActive,
        ]}
      >
        {(brand.localLogo || brand.logo) && !imgFailed ? (
          <Image
            source={brand.localLogo ? brand.localLogo : { uri: brand.logo }}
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
    <View style={styles.logoFrame}>
      <Image
        source={{ uri: finalUri }}
        style={{
          width: size - 4,
          height: size - 4,
          borderRadius: 12,
        }}
        resizeMode="contain"
        onError={() => setErrored(true)}
      />
    </View>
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
  const [customTab, setCustomTab] = useState<'url' | 'xtream' | 'stalker' | 'portals'>('url');
  const [customUrl, setCustomUrl] = useState('');
  const [xtreamHost, setXtreamHost] = useState('');
  const [xtreamUser, setXtreamUser] = useState('');
  const [xtreamPass, setXtreamPass] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [portalMac, setPortalMac] = useState('');
  const [showXtreamPass, setShowXtreamPass] = useState(false);
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState('');
  const [customSources, setCustomSources] = useState<CustomPlaylistSource[]>([]);
  const [vipPortals, setVipPortals] = useState<CustomPlaylistSource[]>(() =>
    VERIFIED_VIP_PORTALS.filter((p) => !isPortalExpired(p.expTimestamp, p.status))
  );
  const [xtreamMeta, setXtreamMeta] = useState<XtreamAccountMeta | null>(null);
  const [selectedCustomGroup, setSelectedCustomGroup] = useState('all');
  const [selectedFavCategory, setSelectedFavCategory] = useState('all');
  const [groupPickerOpen, setGroupPickerOpen] = useState(false);
  const [groupSearch, setGroupSearch] = useState('');
  const [activeVipId, setActiveVipId] = useState<string>(VERIFIED_VIP_PORTALS[0].id);
  const [vipLoadingId, setVipLoadingId] = useState<string | null>(null);

  const loadData = useCallback(async (force = false) => {
    try {
      setLoadError('');
      // Load saved favorites, custom preview channels, compact sources, active VIP portals & disk cache (<20ms)
      const [favs, customPreview, savedSources, activeVips, userCleared, diskCache] = await Promise.all([
        getSavedFavorites(),
        getSavedCustomChannels(),
        getSavedCustomSources(),
        getActiveVipPortals(),
        isCustomCleared(),
        !force ? getPersistentLiveCache() : Promise.resolve(null),
      ]);
      setFavorites(favs);
      setCustomChannels(customPreview);
      setCustomSources(savedSources);
      setVipPortals(activeVips);
      if (diskCache && diskCache.channels.length > 0) {
        setAllChannels(diskCache.channels);
        setSourceCounts(diskCache.sourceCounts);
      }

      // Reload & auto-prune expired custom/Xtream sources in background, or auto-load working Xtream on first start
      if (savedSources.length > 0) {
        reloadSavedCustomSources()
          .then(async (reloaded) => {
            setCustomSources(reloaded.activeSources);
            if (reloaded.channels.length > 0) {
              setCustomChannels(reloaded.channels);
            } else if (reloaded.removedExpired.length > 0) {
              setCustomChannels([]);
            }
            if (reloaded.meta) {
              setXtreamMeta(reloaded.meta);
            }
            if (reloaded.removedExpired.length > 0) {
              setVipPortals(await getActiveVipPortals());
            }
          })
          .catch(() => {});
      } else if (!userCleared && activeVips.length > 0) {
        const defaultPortal = activeVips[0];
        setActiveVipId(defaultPortal.id);
        loadXtreamWithMeta(
          defaultPortal.host || '',
          defaultPortal.username || '',
          defaultPortal.password || ''
        )
          .then(async (res) => {
            const metaPortal: CustomPlaylistSource = {
              ...defaultPortal,
              channelCount: res.channels.length,
              status: res.meta.status,
              expDate: res.meta.expDate,
              expTimestamp: res.meta.expTimestamp,
              maxConnections: res.meta.maxConnections,
            };
            setXtreamMeta(res.meta);
            setCustomChannels(res.channels);
            setCustomSources([metaPortal]);
            await Promise.all([saveCustomSources([metaPortal]), saveCustomChannels(res.channels)]);
          })
          .catch(async (err: any) => {
            if (/expired|invalid|blocked|401/i.test(err?.message || '')) {
              await markPortalExpired(defaultPortal.id);
              setVipPortals(await getActiveVipPortals());
            }
          });
      }

      // Live background check across ALL VIP & custom portals so any expired/blocked portal is removed automatically
      verifyAndPrunePortals([...activeVips, ...savedSources])
        .then(async ({ removedIds }) => {
          if (removedIds.length > 0) {
            const nextVips = await getActiveVipPortals();
            setVipPortals(nextVips);
            const remainingSaved = savedSources.filter((s) => !removedIds.includes(s.id));
            setCustomSources(remainingSaved);
            await saveCustomSources(remainingSaved);
            if (remainingSaved.length === 0) {
              setCustomChannels([]);
              await saveCustomChannels([]);
            }
          }
        })
        .catch(() => {});

      if (diskCache && diskCache.channels.length > 0 && !diskCache.isStale && !force) {
        return;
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

  // Periodic local expiry watcher: removes any expired portal the moment its expiry time arrives
  useEffect(() => {
    const interval = setInterval(async () => {
      const expired = vipPortals.filter((p) => isPortalExpired(p.expTimestamp, p.status));
      const expiredSaved = customSources.filter((s) => isPortalExpired(s.expTimestamp, s.status));
      if (expired.length === 0 && expiredSaved.length === 0) return;

      for (const p of [...expired, ...expiredSaved]) {
        await markPortalExpired(p.id);
      }
      const nextVips = await getActiveVipPortals();
      setVipPortals(nextVips);
      const nextSaved = customSources.filter((s) => !isPortalExpired(s.expTimestamp, s.status));
      setCustomSources(nextSaved);
      await saveCustomSources(nextSaved);
      if (expired.some((p) => p.id === activeVipId) || nextSaved.length === 0) {
        setCustomChannels([]);
        await saveCustomChannels([]);
        setXtreamMeta(null);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [vipPortals, customSources, activeVipId]);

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
        ],
        streamCount: 1,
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
        metadataUrl: 'https://sonylifetime.streamxlivenow.workers.dev/sethdgb.json',
        url: 'https://sonylifetime.streamxlivenow.workers.dev/sethdgb.json',
        urls: ['https://sonylifetime.streamxlivenow.workers.dev/sethdgb.json'],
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
          'https://dt3lrqnyx3dks.cloudfront.net/index.m3u8',
          'https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeenews/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/8744f9fb-d696-4204-9795-5215ad930c39/main.m3u8',
        ],
        streamCount: 3,
        isMpd: false,
      },
    ];

    // Attach resolved live URLs (e.g. Sony LIV direct dishmt.slivcdn.com) & backup links
    return featured.map((f) => {
      const targetName = f.name.toLowerCase().split(' (')[0].trim();
      const match = allChannels.find(
        (c) =>
          c.name.toLowerCase().trim() === targetName ||
          (f.source === 'sonyliv' &&
            Array.isArray(c.streams) &&
            c.streams.some((s) => s.metadataUrl && s.metadataUrl === f.metadataUrl))
      );
      if (match && match.urls.length > 0) {
        const mergedUrls =
          f.source === 'sonyliv'
            ? Array.from(new Set([...match.urls.filter((u) => u.includes('slivcdn')), ...match.urls]))
            : Array.from(new Set([...f.urls, ...match.urls]));
        return {
          ...f,
          url: mergedUrls[0] || f.url,
          urls: mergedUrls,
          streams: match.streams,
          metadataUrl: match.metadataUrl || f.metadataUrl,
          drm: match.drm,
          clearKeys: match.clearKeys,
          cookie: match.cookie,
          userAgent: match.userAgent,
          headers: match.headers,
          streamCount: mergedUrls.length,
        };
      }
      return f;
    });
  }, [allChannels]);

  // OTT Navigator-style group list extracted from custom playlist channels
  const customGroups = useMemo(() => {
    if (customChannels.length === 0) return [];
    const counts = new Map<string, number>();
    for (const c of customChannels) {
      const g = (c.category || 'All Channels').trim();
      counts.set(g, (counts.get(g) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [customChannels]);

  const favoriteCategories = useMemo(() => {
    if (favorites.length === 0) return [];
    const counts = new Map<string, number>();
    for (const c of favorites) {
      const cat = (c.category || 'Entertainment').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [favorites]);

  const clearAllFavorites = async () => {
    triggerLight();
    setFavorites([]);
    setSelectedFavCategory('all');
    await saveFavorites([]);
  };

  // Fast A-Z sort without slow Hermes localeCompare on every render
  const filteredChannels = useMemo(() => {
    // Search stays scoped to Favorites / My Playlist when inside those views, otherwise searches across everything
    const isSearching = Boolean(searchQuery.trim());
    let list: LiveChannel[] = isSearching
      ? showCustomOnly
        ? customChannels
        : showFavoritesOnly
        ? favorites
        : combinedChannels
      : showFavoritesOnly
      ? favorites
      : showCustomOnly
      ? customChannels
      : combinedChannels;

    let needsSort = !isSearching && showFavoritesOnly;

    if (!isSearching && showCustomOnly && selectedCustomGroup !== 'all') {
      list = list.filter((c) => (c.category || '').trim() === selectedCustomGroup);
    }

    if (!isSearching && showFavoritesOnly && selectedFavCategory !== 'all') {
      list = list.filter((c) => (c.category || 'Entertainment').trim() === selectedFavCategory);
    }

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
    selectedCustomGroup,
    selectedFavCategory,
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
    selectedCustomGroup,
    selectedFavCategory,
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
      // If user tapped a channel inside a specific streamer section (e.g. Sony LIV / ZEE5),
      // prioritize that streamer's live HLS stream variant at index 0.
      let targetChannel = channel;
      if (
        selectedStreamer !== 'all' &&
        Array.isArray(channel.streams) &&
        channel.streams.length > 1
      ) {
        const reorderedStreams = [...channel.streams].sort((a, b) => {
          const aMatch = a.source === selectedStreamer ? 0 : 1;
          const bMatch = b.source === selectedStreamer ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
          const aMpd = a.isMpd ? 1 : 0;
          const bMpd = b.isMpd ? 1 : 0;
          return aMpd - bMpd;
        });
        const reorderedUrls = reorderedStreams.map((s) => s.url);
        targetChannel = {
          ...channel,
          source: reorderedStreams[0].source || channel.source,
          sourceName: reorderedStreams[0].sourceName || channel.sourceName,
          metadataUrl: reorderedStreams[0].metadataUrl,
          url: reorderedUrls[0],
          urls: reorderedUrls,
          streams: reorderedStreams,
          isMpd: reorderedStreams[0].isMpd,
          drm: reorderedStreams[0].drm,
          clearKeys: reorderedStreams[0].clearKeys,
          cookie: reorderedStreams[0].cookie,
          userAgent: reorderedStreams[0].userAgent,
          headers: reorderedStreams[0].headers,
        };
      }
      const tappedIdx = filteredChannels.findIndex(
        (c) => c.id === channel.id && c.url === channel.url
      );
      const start = tappedIdx > 20 ? tappedIdx - 20 : 0;
      const nearby =
        filteredChannels.length > 0
          ? filteredChannels.slice(start, start + 80)
          : [targetChannel];
      navigation.navigate('LiveTvPlayer', {
        channel: targetChannel,
        channels: nearby,
      });
    },
    [navigation, filteredChannels, selectedStreamer]
  );

  const handleLoadCustom = async () => {
    setCustomError('');
    setCustomLoading(true);
    try {
      let parsed: LiveChannel[] = [];
      let newSource: CustomPlaylistSource;

      if (customTab === 'xtream') {
        const extracted = extractXtreamFromUrl(xtreamHost);
        const effHost = extracted?.host || normalizeServerUrl(xtreamHost);
        const effUser = (xtreamUser.trim() || extracted?.username || '').replace(/\s+/g, '');
        const effPass = (xtreamPass.trim() || extracted?.password || '').replace(/\s+/g, '');
        if (!effHost || !effUser || !effPass) {
          setCustomError('Enter Xtream server URL, username, and password.');
          setCustomLoading(false);
          return;
        }
        const res = await loadXtreamWithMeta(effHost, effUser, effPass);
        parsed = res.channels;
        setXtreamMeta(res.meta);
        newSource = {
          id: `xtream-${effHost}-${effUser}`,
          type: 'xtream',
          label: `${res.meta.host.replace(/^https?:\/\//i, '')} (${effUser})`,
          host: effHost,
          username: effUser,
          password: effPass,
          addedAt: Date.now(),
          channelCount: parsed.length,
          status: res.meta.status,
          expDate: res.meta.expDate,
          expTimestamp: res.meta.expTimestamp,
          maxConnections: res.meta.maxConnections,
        };
      } else if (customTab === 'stalker') {
        const parsedBlock = extractStalkerFromText(`${portalUrl}\n${portalMac}`);
        const effPortal = normalizeServerUrl(portalUrl.trim() || parsedBlock.portalUrl || '');
        const effMac = normalizeMacAddress(portalMac.trim() || parsedBlock.mac || '');
        if (!effPortal || !effMac) {
          setCustomError('Enter Stalker Portal URL (http://.../c) and MAC Address (00:1A:79:...).');
          setCustomLoading(false);
          return;
        }
        const res = await loadStalkerWithMeta(effPortal, effMac);
        parsed = res.channels;
        setXtreamMeta(res.meta);
        newSource = {
          id: `stalker-${effPortal}-${effMac}`,
          type: 'stalker',
          label: `${res.meta.host.replace(/^https?:\/\//i, '')} (MAC)`,
          host: effPortal,
          mac: effMac,
          addedAt: Date.now(),
          channelCount: parsed.length,
          status: res.meta.status,
          expDate: res.meta.expDate,
          expTimestamp: res.meta.expTimestamp,
        };
      } else {
        const rawUrl = customUrl.trim();
        if (!rawUrl) {
          setCustomError('Enter a direct stream URL (.m3u8 / .mpd), M3U/get.php URL, or Portal+MAC.');
          setCustomLoading(false);
          return;
        }
        const extracted = extractXtreamFromUrl(rawUrl);
        const extractedMac = extractStalkerFromText(rawUrl);
        if (extracted) {
          const res = await loadXtreamWithMeta(extracted.host, extracted.username, extracted.password);
          parsed = res.channels;
          setXtreamMeta(res.meta);
          newSource = {
            id: `xtream-${extracted.host}-${extracted.username}`,
            type: 'xtream',
            label: `${res.meta.host.replace(/^https?:\/\//i, '')} (${extracted.username})`,
            host: extracted.host,
            username: extracted.username,
            password: extracted.password,
            addedAt: Date.now(),
            channelCount: parsed.length,
            status: res.meta.status,
            expDate: res.meta.expDate,
            expTimestamp: res.meta.expTimestamp,
            maxConnections: res.meta.maxConnections,
          };
        } else if (extractedMac.portalUrl && extractedMac.mac) {
          const res = await loadStalkerWithMeta(extractedMac.portalUrl, extractedMac.mac);
          parsed = res.channels;
          setXtreamMeta(res.meta);
          newSource = {
            id: `stalker-${extractedMac.portalUrl}-${extractedMac.mac}`,
            type: 'stalker',
            label: `${res.meta.host.replace(/^https?:\/\//i, '')} (MAC)`,
            host: extractedMac.portalUrl,
            mac: extractedMac.mac,
            addedAt: Date.now(),
            channelCount: parsed.length,
            status: res.meta.status,
            expDate: res.meta.expDate,
            expTimestamp: res.meta.expTimestamp,
          };
        } else {
          const normalized = normalizeServerUrl(rawUrl);
          parsed = await loadCustomPlaylistFromUrl(normalized);
          newSource = {
            id: `m3u-${normalized}`,
            type: parsed.length === 1 ? 'direct' : 'm3u',
            label: parsed[0]?.sourceName || 'Custom M3U',
            url: normalized,
            addedAt: Date.now(),
            channelCount: parsed.length,
          };
        }
      }

      // Deduplicate/merge custom sources and keep ALL parsed channels in memory (no 500-item chop!)
      await setCustomCleared(false);
      const nextSources = [
        newSource,
        ...customSources.filter((s) => s.id !== newSource.id),
      ].slice(0, 10);
      setCustomSources(nextSources);
      await saveCustomSources(nextSources);

      const incomingIds = new Set(parsed.map((c) => c.id));
      const nextChannels = [
        ...parsed,
        ...customChannels.filter((c) => !incomingIds.has(c.id)),
      ];
      setCustomChannels(nextChannels);
      await saveCustomChannels(nextChannels);

      setCustomUrl('');
      setCustomModalVisible(false);
      setShowFavoritesOnly(false);
      setShowCustomOnly(true);
      setSelectedCustomGroup('all');
      setSelectedStreamer('all');
      if (parsed.length === 1) {
        navigation.navigate('LiveTvPlayer', { channel: parsed[0], channels: nextChannels });
      }
    } catch (err: any) {
      setCustomError(err?.message || 'Failed to load custom stream or playlist.');
    } finally {
      setCustomLoading(false);
    }
  };

  const loadVerifiedVipPortal = async (portal: CustomPlaylistSource) => {
    triggerSelection();
    setActiveVipId(portal.id);
    setVipLoadingId(portal.id);
    setLoadError('');
    try {
      let res: { channels: LiveChannel[]; meta: XtreamAccountMeta };
      if (portal.type === 'stalker' && portal.host && portal.mac) {
        res = await loadStalkerWithMeta(portal.host, portal.mac);
      } else if (portal.type === 'xtream' && portal.host && portal.username && portal.password) {
        res = await loadXtreamWithMeta(portal.host, portal.username, portal.password);
      } else {
        return;
      }
      await setCustomCleared(false);
      setXtreamMeta(res.meta);
      const userAddedOnly = customChannels.filter(
        (c) => !c.id.startsWith('xtream-falcon-sa.xyz-') && !c.id.startsWith('stalker-')
      );
      const mergedCustom = [...res.channels, ...userAddedOnly];
      setCustomChannels(mergedCustom);
      setSelectedCustomGroup('all');
      const updatedPortal: CustomPlaylistSource = {
        ...portal,
        channelCount: res.channels.length,
        status: res.meta.status,
        expDate: res.meta.expDate || portal.expDate,
        expTimestamp: res.meta.expTimestamp ?? portal.expTimestamp,
        maxConnections: res.meta.maxConnections || portal.maxConnections,
      };
      const nextSources = [
        updatedPortal,
        ...customSources.filter((s) => !s.id.startsWith('vip-')),
      ].slice(0, 10);
      setCustomSources(nextSources);
      await Promise.all([saveCustomSources(nextSources), saveCustomChannels(mergedCustom)]);
      setVipPortals(await getActiveVipPortals());
    } catch (err: any) {
      const msg = err?.message || `Unable to connect to ${portal.label}`;
      if (/expired|invalid|blocked|suspended|not registered|401/i.test(msg)) {
        await markPortalExpired(portal.id);
        const remaining = await getActiveVipPortals();
        setVipPortals(remaining);
        const nextSources = customSources.filter((s) => s.id !== portal.id);
        setCustomSources(nextSources);
        await saveCustomSources(nextSources);
      }
      setLoadError(msg);
    } finally {
      setVipLoadingId(null);
    }
  };

  const removeCustomSource = async (source: CustomPlaylistSource) => {
    triggerLight();
    const nextSources = customSources.filter((s) => s.id !== source.id);
    setCustomSources(nextSources);
    await saveCustomSources(nextSources);
    if (source.id.startsWith('vip-')) {
      await markPortalExpired(source.id);
      setVipPortals(await getActiveVipPortals());
    }
    const reloaded = await reloadSavedCustomSources();
    setCustomChannels(reloaded.channels);
    setXtreamMeta(reloaded.meta);
    await saveCustomChannels(reloaded.channels);
  };

  const refreshCustomSources = async () => {
    triggerLight();
    setRefreshing(true);
    try {
      const [reloaded, currentVip] = await Promise.all([
        reloadSavedCustomSources(),
        getActiveVipPortals(),
      ]);
      const vipPruned = await verifyAndPrunePortals(currentVip);
      const removedVipLabels = currentVip
        .filter((p) => vipPruned.removedIds.includes(p.id))
        .map((p) => p.label);
      const filteredSources =
        vipPruned.removedIds.length > 0
          ? reloaded.activeSources.filter((s) => !vipPruned.removedIds.includes(s.id))
          : reloaded.activeSources;
      if (vipPruned.removedIds.length > 0 && filteredSources.length !== reloaded.activeSources.length) {
        await saveCustomSources(filteredSources);
      }
      setCustomSources(filteredSources);
      setCustomChannels(reloaded.channels);
      setXtreamMeta(reloaded.meta);
      setVipPortals(vipPruned.active);
      const allRemoved = Array.from(new Set([...reloaded.removedExpired, ...removedVipLabels]));
      if (allRemoved.length > 0) {
        setLoadError(`Removed expired: ${allRemoved.join(', ')}`);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const clearCustomChannels = async () => {
    triggerLight();
    setCustomChannels([]);
    setCustomSources([]);
    setXtreamMeta(null);
    setSelectedCustomGroup('all');
    await Promise.all([saveCustomChannels([]), saveCustomSources([]), setCustomCleared(true)]);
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

        <SquashToggle
          style={[
            styles.categoryPill,
            showCustomOnly && styles.categoryPillActive,
          ]}
          onPress={() => {
            triggerSelection();
            setShowFavoritesOnly(false);
            const next = !showCustomOnly;
            setShowCustomOnly(next);
            if (next && customChannels.length === 0 && !vipLoadingId && vipPortals.length > 0) {
              const target =
                vipPortals.find((p) => p.id === activeVipId) || vipPortals[0];
              loadVerifiedVipPortal(target);
            }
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
            My Playlist{customChannels.length > 0 ? ` (${customChannels.length})` : vipPortals.length > 0 ? ` (${vipPortals.length})` : ''}
          </ThemeText>
        </SquashToggle>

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

      {/* 2. Rectangular Hero Slider with Live Stream Background (hidden in My Playlist / Favorites / Search mode) */}
      {heroChannels.length > 0 && !searchQuery.trim() && !showCustomOnly && !showFavoritesOnly && (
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

      {/* 3. Popular Streamers Icon Slider (hidden in My Playlist / Favorites mode) */}
      {!showCustomOnly && !showFavoritesOnly && (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <ThemeText style={styles.sectionTitle}>Popular Streamers</ThemeText>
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
      )}

      {/* 4A. Ultra-Clean My Playlist Header: Underline Portal Tabs + Single Control Bar */}
      {showCustomOnly ? (
        <View style={styles.myPlaylistWrap}>
          {/* Underline Portal Switcher Tabs */}
          {(vipPortals.length > 0 || customSources.length > 0) && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.portalTabsRow}
            >
              {[
                ...vipPortals,
                ...customSources.filter((c) => !vipPortals.some((v) => v.id === c.id)),
              ].map((portal) => {
                const active = activeVipId === portal.id && customChannels.length > 0;
                const busy = vipLoadingId === portal.id;
                const shortLabel = portal.label.replace(/\s*\([^)]*\)\s*$/, '');
                return (
                  <TouchableOpacity
                    key={portal.id}
                    style={[styles.portalTab, active && styles.portalTabActive]}
                    activeOpacity={0.8}
                    onPress={() => loadVerifiedVipPortal(portal)}
                    disabled={Boolean(vipLoadingId)}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <ThemeText
                        style={[
                          styles.portalTabText,
                          active && styles.portalTabTextActive,
                        ]}
                      >
                        {shortLabel}
                      </ThemeText>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Compact Expiry Status & Category Dropdown Bar */}
          <View style={styles.playlistBarRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={styles.playlistActiveDot} />
                <ThemeText style={styles.playlistBarCount} numberOfLines={1}>
                  {vipLoadingId
                    ? 'Loading portal...'
                    : `${filteredChannels.length.toLocaleString()} channels`}
                </ThemeText>
              </View>
              <ThemeText style={styles.playlistBarExpiry} numberOfLines={1}>
                {xtreamMeta?.expDate
                  ? `Exp ${xtreamMeta.expDate}${
                      xtreamMeta.expTimestamp
                        ? ` • ${formatExpiryRemaining(xtreamMeta.expTimestamp)}`
                        : ''
                    }`
                  : 'Tap Categories or Search to filter'}
              </ThemeText>
            </View>

            <View style={styles.playlistBarRight}>
              {customGroups.length > 1 && (
                <SquashToggle
                  style={[
                    styles.groupDropdownBtn,
                    selectedCustomGroup !== 'all' && styles.groupDropdownBtnActive,
                  ]}
                  onPress={() => {
                    triggerLight();
                    setGroupSearch('');
                    setGroupPickerOpen(true);
                  }}
                >
                  <ThemeText
                    style={styles.groupDropdownText}
                    numberOfLines={1}
                  >
                    {selectedCustomGroup === 'all'
                      ? `Categories (${customGroups.length})`
                      : selectedCustomGroup}
                  </ThemeText>
                  <ChevronDown size={14} color="#FFF" />
                </SquashToggle>
              )}
              <SquashToggle
                style={styles.playlistSyncIconBtn}
                onPress={refreshCustomSources}
              >
                <RefreshCw size={14} color="#60A5FA" />
              </SquashToggle>
            </View>
          </View>
        </View>
      ) : showFavoritesOnly ? (
        /* 4B. Dedicated Favorites Header + Category Chips (no Hero/Streamers clutter) */
        <View style={styles.favSectionWrap}>
          <View style={styles.favHeaderBar}>
            <View style={styles.favTitleCluster}>
              <View style={styles.favStarBadge}>
                <Star size={17} color={Colors.star} fill={Colors.star} />
              </View>
              <View style={{ flex: 1 }}>
                <ThemeText style={styles.sectionTitle}>Favorite Channels</ThemeText>
                <ThemeText style={styles.listSubtitle}>
                  {favorites.length === 0
                    ? 'Pin channels with ★ for instant access'
                    : `${filteredChannels.length} of ${favorites.length} saved`}
                </ThemeText>
              </View>
            </View>
            {favorites.length > 0 && (
              <SquashToggle style={styles.favClearPill} onPress={clearAllFavorites}>
                <Trash2 size={13} color="#FF453A" />
                <ThemeText style={styles.clearCustomText}>Clear</ThemeText>
              </SquashToggle>
            )}
          </View>

          {favoriteCategories.length > 1 && !searchQuery.trim() && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.customGroupScroll}
            >
              <SquashToggle
                style={[
                  styles.customGroupPill,
                  selectedFavCategory === 'all' && styles.favGroupPillActive,
                ]}
                onPress={() => {
                  triggerSelection();
                  setSelectedFavCategory('all');
                }}
              >
                <ThemeText
                  style={[
                    styles.customGroupText,
                    selectedFavCategory === 'all' && styles.customGroupTextActive,
                  ]}
                >
                  All ({favorites.length})
                </ThemeText>
              </SquashToggle>
              {favoriteCategories.map((cat) => {
                const active = selectedFavCategory === cat.name;
                return (
                  <SquashToggle
                    key={cat.name}
                    style={[styles.customGroupPill, active && styles.favGroupPillActive]}
                    onPress={() => {
                      triggerSelection();
                      setSelectedFavCategory(cat.name);
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.customGroupText,
                        active && styles.customGroupTextActive,
                      ]}
                    >
                      {cat.name} ({cat.count})
                    </ThemeText>
                  </SquashToggle>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : (
        /* 4C. Standard Browse Header */
        <View style={styles.listHeaderRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <ThemeText style={styles.sectionTitle}>
              {searchQuery.trim()
                ? 'Search Results'
                : selectedStreamer !== 'all'
                ? STREAMERS.find((s) => s.id === selectedStreamer)?.name || 'Channels'
                : 'All Channels (A–Z)'}
            </ThemeText>
            <ThemeText style={styles.listSubtitle} numberOfLines={1}>
              {filteredChannels.length} channels available
            </ThemeText>
          </View>
        </View>
      )}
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
  ) : showFavoritesOnly ? (
    <View style={styles.emptyBox}>
      <View style={styles.favEmptyCircle}>
        <Star size={30} color={Colors.star} fill="rgba(255,214,10,0.22)" />
      </View>
      <ThemeText style={styles.emptyTitle}>
        {searchQuery.trim() ? 'No matching favorites' : 'No Favorite Channels Yet'}
      </ThemeText>
      <ThemeText style={styles.emptyText}>
        {searchQuery.trim()
          ? `No saved channels match "${searchQuery.trim()}".`
          : 'Tap the star icon on any Live TV channel to save it here for instant access.'}
      </ThemeText>
      {!searchQuery.trim() && (
        <SquashToggle
          style={styles.favBrowseBtn}
          onPress={() => {
            triggerLight();
            setShowFavoritesOnly(false);
            setSelectedFavCategory('all');
          }}
        >
          <ThemeText style={styles.favBrowseBtnText}>Browse Live Channels</ThemeText>
        </SquashToggle>
      )}
    </View>
  ) : (
    <View style={styles.emptyBox}>
      <Tv size={36} color="#555" />
      <ThemeText style={styles.emptyTitle}>
        {loadError || 'No channels found'}
      </ThemeText>
      <ThemeText style={styles.emptyText}>
        {selectedStreamer === 'jiotv' && !sourceCounts['jiotv']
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

      {/* Searchable My Playlist Category Picker Popover */}
      {groupPickerOpen && (
        <Pressable
          style={styles.filterMenuBackdrop}
          onPress={() => setGroupPickerOpen(false)}
        >
          <View
            style={[styles.groupPickerSheet, { top: insets.top + 115 }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.modalHeader}>
              <ThemeText style={styles.filterMenuTitle}>
                Select Category ({customGroups.length})
              </ThemeText>
              <TouchableOpacity onPress={() => setGroupPickerOpen(false)}>
                <X color="#FFF" size={18} />
              </TouchableOpacity>
            </View>
            <View style={styles.groupSearchWrap}>
              <Search size={14} color="#8E8E93" />
              <TextInput
                value={groupSearch}
                onChangeText={setGroupSearch}
                placeholder="Search category (India, Sports, UK...)"
                placeholderTextColor="#6E6E73"
                style={styles.groupSearchInput}
                autoCapitalize="none"
              />
              {groupSearch.length > 0 && (
                <TouchableOpacity onPress={() => setGroupSearch('')}>
                  <X size={14} color="#8E8E93" />
                </TouchableOpacity>
              )}
            </View>
            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[
                  styles.groupPickerItem,
                  selectedCustomGroup === 'all' && styles.groupPickerItemActive,
                ]}
                onPress={() => {
                  triggerSelection();
                  setSelectedCustomGroup('all');
                  setGroupPickerOpen(false);
                }}
              >
                <ThemeText style={styles.groupPickerName}>All Channels</ThemeText>
                <ThemeText style={styles.groupPickerCount}>{customChannels.length}</ThemeText>
              </TouchableOpacity>
              {customGroups
                .filter((g) =>
                  !groupSearch.trim() ||
                  g.name.toLowerCase().includes(groupSearch.trim().toLowerCase())
                )
                .map((g) => {
                  const active = selectedCustomGroup === g.name;
                  return (
                    <TouchableOpacity
                      key={g.name}
                      style={[
                        styles.groupPickerItem,
                        active && styles.groupPickerItemActive,
                      ]}
                      onPress={() => {
                        triggerSelection();
                        setSelectedCustomGroup(g.name);
                        setGroupPickerOpen(false);
                      }}
                    >
                      <ThemeText style={styles.groupPickerName} numberOfLines={1}>
                        {g.name}
                      </ThemeText>
                      <ThemeText style={styles.groupPickerCount}>{g.count}</ThemeText>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </View>
        </Pressable>
      )}

      {/* Compact Floating Action Button (+) with Active Portal Badge — press animation only */}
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
        {(vipPortals.length > 0 || customSources.length > 0) && (
          <View style={styles.fabCountBadge}>
            <ThemeText style={styles.fabCountBadgeText}>
              {new Set([...vipPortals.map((p) => p.id), ...customSources.map((s) => s.id)]).size}
            </ThemeText>
          </View>
        )}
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
                  <ThemeText style={styles.filterMenuTitle}>Portals & Custom Stream</ThemeText>
                  <TouchableOpacity onPress={closeCustomModal}>
                    <X color="#FFF" size={19} />
                  </TouchableOpacity>
                </View>

                <View style={styles.tabSwitchRow}>
                  {(
                    [
                      { id: 'url', label: 'URL' },
                      { id: 'xtream', label: 'Xtream' },
                      { id: 'stalker', label: 'MAC' },
                      { id: 'portals', label: 'Portals' },
                    ] as const
                  ).map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.tabSwitchBtn,
                        customTab === t.id && styles.tabSwitchBtnActive,
                      ]}
                      onPress={() => {
                        setCustomTab(t.id);
                        setCustomError('');
                      }}
                    >
                      <ThemeText
                        style={[
                          styles.tabSwitchText,
                          customTab === t.id && styles.tabSwitchTextActive,
                        ]}
                      >
                        {t.label}
                      </ThemeText>
                    </TouchableOpacity>
                  ))}
                </View>

                {customTab === 'portals' ? (
                  <View style={{ maxHeight: 270 }}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                      {[
                        ...customSources,
                        ...vipPortals.filter((v) => !customSources.some((c) => c.id === v.id)),
                      ].map((p) => {
                        const expLabel =
                          formatExpiryDateTime(p.expTimestamp) || p.expDate || 'No expiry info';
                        const rem = p.expTimestamp ? formatExpiryRemaining(p.expTimestamp) : '';
                        const isActive =
                          (activeVipId === p.id && customChannels.length > 0) ||
                          customSources.some((c) => c.id === p.id && customChannels.length > 0);
                        return (
                          <View key={p.id} style={styles.portalManagerCard}>
                            <TouchableOpacity
                              style={{ flex: 1 }}
                              onPress={() => {
                                closeCustomModal();
                                setShowFavoritesOnly(false);
                                setShowCustomOnly(true);
                                loadVerifiedVipPortal(p);
                              }}
                            >
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <View style={styles.portalTypeBadge}>
                                  <ThemeText style={styles.portalTypeBadgeText}>
                                    {p.type.toUpperCase()}
                                  </ThemeText>
                                </View>
                                <ThemeText style={styles.portalCardName} numberOfLines={1}>
                                  {p.label}
                                </ThemeText>
                                {isActive && (
                                  <ThemeText style={styles.portalActiveDotText}>ACTIVE</ThemeText>
                                )}
                              </View>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                                <Clock size={11} color="#9CA3AF" />
                                <ThemeText style={styles.portalCardExp} numberOfLines={1}>
                                  Exp: {expLabel}
                                  {rem ? ` (${rem})` : ''}
                                </ThemeText>
                              </View>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.portalDeleteBtn}
                              onPress={() => removeCustomSource(p)}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            >
                              <Trash2 size={15} color="#FF453A" />
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                      {customSources.length === 0 && vipPortals.length === 0 && (
                        <ThemeText style={styles.inputLabel}>
                          No active portals. Add one in URL, Xtream, or MAC tab.
                        </ThemeText>
                      )}
                    </ScrollView>
                    <TouchableOpacity
                      style={[styles.modalPrimaryBtn, { marginTop: 10, flex: 0 }]}
                      onPress={() => refreshCustomSources()}
                      disabled={refreshing}
                    >
                      <ShieldCheck color="#FFF" size={15} />
                      <ThemeText style={styles.modalPrimaryText}>
                        Prune Expired & Sync
                      </ThemeText>
                    </TouchableOpacity>
                  </View>
                ) : customTab === 'url' ? (
                  <View style={styles.inputGroup}>
                    <ThemeText style={styles.inputLabel}>
                      M3U / get.php URL or Direct (.m3u8 / .mpd / .ts)
                    </ThemeText>
                    <TextInput
                      value={customUrl}
                      onChangeText={setCustomUrl}
                      placeholder="http://host:port/get.php?username=...&type=m3u_plus"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                ) : customTab === 'stalker' ? (
                  <View style={styles.inputGroup}>
                    <TextInput
                      value={portalUrl}
                      onChangeText={(val) => {
                        setPortalUrl(val);
                        const parsed = extractStalkerFromText(val);
                        if (parsed.mac && !portalMac) setPortalMac(parsed.mac);
                      }}
                      placeholder="Portal URL (http://host/c)"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TextInput
                      value={portalMac}
                      onChangeText={(val) => {
                        const parsed = extractStalkerFromText(val);
                        if (parsed.portalUrl && !portalUrl) setPortalUrl(parsed.portalUrl);
                        setPortalMac(parsed.mac || val);
                      }}
                      placeholder="MAC Address (00:1A:79:XX:XX:XX)"
                      placeholderTextColor="#6E6E73"
                      style={styles.modalInput}
                      autoCapitalize="characters"
                      autoCorrect={false}
                    />
                  </View>
                ) : (
                  <View style={styles.inputGroup}>
                    <TextInput
                      value={xtreamHost}
                      onChangeText={(val) => {
                        setXtreamHost(val);
                        const parsed = extractXtreamFromUrl(val);
                        if (parsed) {
                          if (!xtreamUser) setXtreamUser(parsed.username);
                          if (!xtreamPass) setXtreamPass(parsed.password);
                        }
                      }}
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
                    <View style={styles.passwordWrap}>
                      <TextInput
                        value={xtreamPass}
                        onChangeText={setXtreamPass}
                        placeholder="Password"
                        placeholderTextColor="#6E6E73"
                        style={styles.passwordInput}
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!showXtreamPass}
                      />
                      <TouchableOpacity
                        onPress={() => setShowXtreamPass((v) => !v)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        {showXtreamPass ? (
                          <EyeOff color="#AEAEB2" size={18} />
                        ) : (
                          <Eye color="#AEAEB2" size={18} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {!!customError && (
                  <ThemeText style={styles.customErrorText}>{customError}</ThemeText>
                )}

                {customTab !== 'portals' && (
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
                )}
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
    right: 14,
    width: Math.min(width - 28, 336),
    borderRadius: 22,
    backgroundColor: 'rgba(18, 20, 26, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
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
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#232327',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  passwordInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    paddingVertical: 0,
  },
  refreshCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(0,122,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0,122,255,0.35)',
  },
  refreshCustomText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  customGroupScroll: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
    alignItems: 'center',
  },
  customGroupPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  customGroupPillActive: {
    backgroundColor: 'rgba(0,122,255,0.72)',
    borderColor: 'rgba(130,195,255,0.65)',
  },
  customGroupText: {
    color: '#D1D1D6',
    fontSize: 12,
    fontWeight: '600',
  },
  customGroupTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  vipPortalPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  vipPortalPillActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    borderColor: 'rgba(52, 211, 153, 0.72)',
  },
  vipPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  vipPillDotActive: {
    backgroundColor: '#34D399',
  },
  vipPortalText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  vipPortalTextActive: {
    color: '#6EE7B7',
    fontWeight: '800',
  },
  vipPortalExpSub: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 2,
  },
  fabCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    borderWidth: 1.5,
    borderColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  fabCountBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  portalManagerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#232328',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 8,
  },
  portalTypeBadge: {
    backgroundColor: 'rgba(0,122,255,0.22)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  portalTypeBadgeText: {
    color: '#60A5FA',
    fontSize: 9,
    fontWeight: '800',
  },
  portalCardName: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  portalActiveDotText: {
    color: '#34D399',
    fontSize: 9,
    fontWeight: '800',
  },
  portalCardExp: {
    color: '#9CA3AF',
    fontSize: 11,
    flexShrink: 1,
  },
  portalDeleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,69,58,0.14)',
  },
  myPlaylistWrap: {
    paddingTop: 4,
    paddingBottom: 4,
  },
  playlistGlassCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 10,
  },
  playlistCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  playlistStatusCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  playlistActiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
    shadowColor: '#34D399',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  playlistCardTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  playlistTypePill: {
    backgroundColor: 'rgba(59,130,246,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(96,165,250,0.45)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  playlistTypePillText: {
    color: '#93C5FD',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  playlistActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  playlistGlassIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistGlassDangerBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,69,58,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.34)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  playlistStatCell: {
    flex: 1,
    alignItems: 'flex-start',
  },
  playlistStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginHorizontal: 10,
  },
  playlistStatLabel: {
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  playlistStatValue: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  playlistStatValueSmall: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  playlistCountdownText: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  playlistSubSection: {
    marginBottom: 8,
  },
  playlistSubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  playlistSubTitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  vipPortalCard: {
    minWidth: 162,
    maxWidth: 205,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  vipPortalCardActive: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderColor: 'rgba(52,211,153,0.72)',
  },
  vipCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  vipCardTypeChip: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  vipCardTypeChipActive: {
    backgroundColor: 'rgba(16,185,129,0.3)',
  },
  vipCardTypeText: {
    color: '#E5E7EB',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  vipActivePulse: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#34D399',
  },
  vipCardBusyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  vipCardBusyText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
  },
  portalTabsRow: {
    paddingHorizontal: 18,
    gap: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    marginBottom: 10,
  },
  portalTab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  portalTabActive: {
    borderBottomColor: Colors.primary,
  },
  portalTabText: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: '600',
  },
  portalTabTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  playlistBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  playlistBarCount: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  playlistBarExpiry: {
    color: '#8E8E93',
    fontSize: 11,
    marginTop: 2,
  },
  playlistBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 165,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  groupDropdownBtnActive: {
    backgroundColor: 'rgba(0,122,255,0.72)',
    borderColor: 'rgba(130,195,255,0.65)',
  },
  groupDropdownText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  playlistSyncIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupPickerSheet: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 22,
    backgroundColor: 'rgba(18,20,26,0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.65,
    shadowRadius: 20,
    elevation: 22,
  },
  groupSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#232327',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  groupSearchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 13,
    paddingVertical: 0,
  },
  groupPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
  },
  groupPickerItemActive: {
    backgroundColor: 'rgba(0,122,255,0.24)',
  },
  groupPickerName: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  groupPickerCount: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '700',
  },
  favSectionWrap: {
    paddingTop: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  favHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  favTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  favStarBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,214,10,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,10,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favClearPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(255,69,58,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.35)',
  },
  favGroupPillActive: {
    backgroundColor: 'rgba(255,214,10,0.22)',
    borderColor: 'rgba(255,214,10,0.6)',
  },
  favEmptyCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,214,10,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,10,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  favBrowseBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favBrowseBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  logoFrame: {
    padding: 2,
    borderRadius: 14,
    backgroundColor: '#14161C',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LiveTvScreen;
