import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  StatusBar,
  Modal,
  Pressable,
  RefreshControl,
  Animated as RNAnimated,
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Play,
  Bookmark,
  Clock,
  LayoutGrid,
  Filter,
  Heart,
  Plus,
  Check,
  History,
  Trash2,
  CheckCircle2,
  Star as StarIcon,
  Eye,
  X,
  Film,
  Sparkles,
} from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { posterUrl, releaseYear, formatRating } from '../services/tmdb';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useWatchlist, Movie } from '../context/WatchlistContext';
import { useLanguage } from '../context/LanguageContext';
import { SquashToggle, GlidingTabBar } from '../components/MotionUI';
import { triggerLight, triggerSelection } from '../utils/haptics';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const IS_WIDE = width >= 768;

const LibraryScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const {
    watchlist,
    history,
    watchedIds,
    removeFromWatchlist,
    removeFromHistory,
    clearHistory,
    isWatched,
    toggleWatched,
    refreshLibrary,
  } = useWatchlist();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'watchlist' | 'history'>('watchlist');
  const [statusFilter, setStatusFilter] = useState<'all' | 'movies' | 'tv' | 'watched' | 'unwatched'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'rating'>('recent');
  const [isSortModalVisible, setIsSortModalVisible] = useState(false);
  const filterMenuAnim = React.useRef(new RNAnimated.Value(0)).current;

  const openFilterMenu = () => {
    setIsSortModalVisible(true);
    filterMenuAnim.setValue(0);
    RNAnimated.spring(filterMenuAnim, {
      toValue: 1,
      damping: 16,
      stiffness: 250,
      useNativeDriver: true,
    }).start();
  };

  const closeFilterMenu = (cb?: () => void) => {
    RNAnimated.timing(filterMenuAnim, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setIsSortModalVisible(false);
      cb?.();
    });
  };
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshLibrary();
    }, [refreshLibrary])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshLibrary();
    setRefreshing(false);
  }, [refreshLibrary]);

  const SORT_OPTIONS: Array<{ id: 'recent' | 'title' | 'rating'; label: string; icon: any }> = [
    { id: 'recent', label: t('recentlyAdded'), icon: Clock },
    { id: 'title', label: t('alphabetical'), icon: LayoutGrid },
    { id: 'rating', label: t('highestRated'), icon: Heart },
  ];

  const sourceList = activeTab === 'watchlist' ? watchlist : history;

  const filteredItems = useMemo(() => {
    let result = [...sourceList];

    if (statusFilter === 'movies') {
      result = result.filter((item: any) => (item.mediaType || item.media_type) !== 'tv');
    } else if (statusFilter === 'tv') {
      result = result.filter((item: any) => (item.mediaType || item.media_type) === 'tv');
    } else if (statusFilter === 'watched') {
      result = result.filter((item: any) => isWatched(item.id));
    } else if (statusFilter === 'unwatched') {
      result = result.filter((item: any) => !isWatched(item.id));
    }

    if (sortBy === 'title') {
      result.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    }

    return result;
  }, [sourceList, statusFilter, sortBy, watchedIds, isWatched]);

  const navigateToDetail = (item: any) => {
    triggerLight();
    const resolvedType = item.mediaType || (item.media_type === 'tv' ? 'tv' : 'movie');
    navigation.navigate('MovieDetail', {
      movie: {
        ...item,
        year: releaseYear(item.release_date) !== 'N/A'
          ? releaseYear(item.release_date)
          : (item.year || 'N/A'),
        rating: item.vote_average ? formatRating(item.vote_average) : (item.rating || 'N/A'),
        mediaType: resolvedType,
        posterPath: item.poster_path ?? item.posterPath ?? null,
        backdropPath: item.backdrop_path ?? item.backdropPath ?? null,
      },
    });
  };

  const navigateToWatch = (item: any) => {
    triggerLight();
    const resolvedType = item.mediaType || (item.media_type === 'tv' ? 'tv' : 'movie');
    navigation.navigate('WatchMovie', {
      movieId: item.id,
      imdbId: item.imdbId,
      mediaType: resolvedType,
      hdplay4uUrl: item.hdplay4uUrl,
      movie: item,
    });
  };

  const renderEmptyState = () => (
    <Animated.View entering={FadeIn.duration(500)} style={styles.emptyContainer}>
      <View style={styles.emptyIllustrationWrapper}>
        <LinearGradient
          colors={['rgba(0, 122, 255, 0.22)', 'transparent']}
          style={styles.emptyGlow}
        />
        {activeTab === 'watchlist' ? (
          <Bookmark color={Colors.primary} size={58} style={styles.emptyIcon} />
        ) : (
          <History color={Colors.primary} size={58} style={styles.emptyIcon} />
        )}
      </View>
      <ThemeText style={styles.emptyTitle}>
        {activeTab === 'watchlist' ? t('emptyLibraryTitle') : 'No Watch History Yet'}
      </ThemeText>
      <ThemeText style={styles.emptySub}>
        {activeTab === 'watchlist'
          ? t('emptyLibrarySub')
          : 'Movies you open or stream will appear here automatically.'}
      </ThemeText>
      <TouchableOpacity
        style={styles.exploreBtn}
        onPress={() => navigation.navigate('Home')}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={[Colors.primary, '#0056B3']}
          style={styles.exploreGradient}
        >
          <ThemeText style={styles.exploreBtnText}>{t('discoverMovies')}</ThemeText>
          <Plus color="#FFF" size={20} />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#000000', '#000000']}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingTop: 14, paddingBottom: insets.bottom + 120 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemeText style={styles.headerTitle}>{t('myLibrary')}</ThemeText>
          <View style={styles.headerActions}>
            {activeTab === 'history' && history.length > 0 && (
              <TouchableOpacity
                style={styles.headerActionBtn}
                onPress={() => {
                  triggerSelection();
                  clearHistory();
                }}
              >
                <BlurView intensity={45} tint="dark" style={styles.actionBlur}>
                  <Trash2 color={Colors.danger} size={19} />
                </BlurView>
              </TouchableOpacity>
            )}
            <SquashToggle
              style={styles.headerActionBtn}
              onPress={openFilterMenu}
            >
              <BlurView intensity={45} tint="dark" style={styles.actionBlur}>
                <Filter color={sortBy !== 'recent' ? Colors.primary : '#FFF'} size={19} />
              </BlurView>
            </SquashToggle>
          </View>
        </View>

        {/* Glassmorphic Stats Card */}
        <Animated.View entering={FadeInDown.delay(60)} style={styles.infoCard}>
          <BlurView intensity={25} tint="dark" style={styles.infoCardBlur}>
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <View style={[styles.statIconPill, { backgroundColor: 'rgba(0, 122, 255, 0.16)' }]}>
                  <Bookmark color={Colors.primary} size={15} />
                </View>
                <ThemeText style={styles.infoValue}>{watchlist.length}</ThemeText>
                <ThemeText style={styles.infoLabel}>{t('watchlist')}</ThemeText>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoItem}>
                <View style={[styles.statIconPill, { backgroundColor: 'rgba(255, 214, 10, 0.15)' }]}>
                  <History color={Colors.star} size={15} />
                </View>
                <ThemeText style={styles.infoValue}>{history.length}</ThemeText>
                <ThemeText style={styles.infoLabel}>{t('history')}</ThemeText>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoItem}>
                <View style={[styles.statIconPill, { backgroundColor: 'rgba(50, 215, 75, 0.16)' }]}>
                  <CheckCircle2 color={Colors.success} size={15} />
                </View>
                <ThemeText style={styles.infoValue}>{watchedIds.length}</ThemeText>
                <ThemeText style={styles.infoLabel}>{t('watched')}</ThemeText>
              </View>
            </View>
          </BlurView>
        </Animated.View>

        {/* Segmented Tab Switcher with Gliding Slider */}
        <View style={styles.segmentedWrap}>
          <GlidingTabBar
            fullWidth
            tabs={[
              { id: 'watchlist', label: `${t('watchlist')} (${watchlist.length})`, Icon: Bookmark },
              { id: 'history', label: `${t('history')} (${history.length})`, Icon: History },
            ]}
            activeId={activeTab}
            onChange={(tab) => setActiveTab(tab)}
          />
        </View>

        {/* Filter Chips (All / Movies / TV Shows / Watched / Unwatched) with Toggle Squash */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipsRow}
        >
          {[
            { id: 'all', label: 'All', icon: LayoutGrid },
            { id: 'movies', label: 'Movies', icon: Film },
            { id: 'tv', label: 'TV & Anime', icon: Sparkles },
            { id: 'watched', label: 'Watched', icon: CheckCircle2 },
            { id: 'unwatched', label: 'Unwatched', icon: Eye },
          ].map((chip) => {
            const Icon = chip.icon;
            const active = statusFilter === chip.id;
            return (
              <SquashToggle
                key={chip.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => {
                  triggerSelection();
                  setStatusFilter(chip.id as any);
                }}
              >
                <Icon color={active ? '#FFF' : Colors.textMuted} size={14} />
                <ThemeText style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {chip.label}
                </ThemeText>
              </SquashToggle>
            );
          })}
        </ScrollView>

        {/* Sort Status */}
        {sortBy !== 'recent' && filteredItems.length > 0 && (
          <View style={styles.sortStatus}>
            <ThemeText style={styles.sortStatusText}>
              {t('sortedBy')} {SORT_OPTIONS.find((o) => o.id === sortBy)?.label}
            </ThemeText>
            <TouchableOpacity onPress={() => setSortBy('recent')}>
              <ThemeText style={styles.resetSort}>{t('reset')}</ThemeText>
            </TouchableOpacity>
          </View>
        )}

        {/* Library Grid */}
        {filteredItems.length === 0 ? (
          renderEmptyState()
        ) : (
          <View style={styles.gridContainer}>
            {filteredItems.map((item: any, index: number) => {
              const watched = isWatched(item.id);
              const displayYear =
                releaseYear(item.release_date) !== 'N/A'
                  ? releaseYear(item.release_date)
                  : (item.year || 'N/A');
              const displayRating = item.vote_average
                ? formatRating(item.vote_average)
                : (item.rating || 'HD');

              return (
                <Animated.View
                  key={`${activeTab}-${item.id}-${index}`}
                  entering={FadeInDown.delay(Math.min(index, 8) * 45)}
                  style={styles.cardWrapper}
                >
                  <TouchableOpacity
                    style={styles.card}
                    onPress={() => navigateToDetail(item)}
                    activeOpacity={0.9}
                  >
                    <Image
                      source={{
                        uri: posterUrl(item.poster_path || item.posterPath || item.backdrop_path),
                      }}
                      style={styles.cardPoster}
                    />
                    <LinearGradient
                      colors={['rgba(0,0,0,0.2)', 'transparent', 'rgba(0,0,0,0.92)']}
                      locations={[0, 0.4, 1]}
                      style={styles.cardOverlay}
                    />

                    {/* Top Left Movie / Watched Pill */}
                    <View style={styles.topLeftRow}>
                      <View style={styles.typeBadge}>
                        <ThemeText style={styles.typeBadgeText}>
                          {(item.mediaType || item.media_type) === 'tv' ? 'TV' : 'MOVIE'}
                        </ThemeText>
                      </View>
                      {watched && (
                        <TouchableOpacity
                          style={styles.watchedPill}
                          onPress={() => toggleWatched(item as Movie)}
                        >
                          <Check color="#000" size={11} strokeWidth={3} />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Top Right Rating & Remove */}
                    <View style={styles.topRightRow}>
                      <View style={styles.ratingBadge}>
                        <StarIcon color={Colors.star} size={10} fill={Colors.star} />
                        <ThemeText style={styles.ratingText}>{displayRating}</ThemeText>
                      </View>
                      {activeTab === 'watchlist' ? (
                        <TouchableOpacity
                          style={styles.removeBtn}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={(e) => {
                            e?.stopPropagation?.();
                            triggerSelection();
                            removeFromWatchlist(item.id);
                          }}
                        >
                          <Bookmark color={Colors.primary} size={13} fill={Colors.primary} />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={styles.removeBtn}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={(e) => {
                            e?.stopPropagation?.();
                            triggerSelection();
                            removeFromHistory(item.id);
                          }}
                        >
                          <X color="#FF453A" size={13} />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Bottom Info + Quick Play */}
                    <View style={styles.cardInfo}>
                      <ThemeText style={styles.cardTitle} numberOfLines={1}>
                        {item.title}
                      </ThemeText>
                      <View style={styles.cardBottomRow}>
                        <ThemeText style={styles.cardMeta} numberOfLines={1}>
                          {displayYear} • Movie
                        </ThemeText>
                        <TouchableOpacity
                          style={styles.quickPlayBtn}
                          onPress={() => navigateToWatch(item)}
                        >
                          <Play color="#FFF" size={11} fill="#FFF" />
                          <ThemeText style={styles.quickPlayText}>Watch</ThemeText>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Menu-from-Button Filter/Sort Popover */}
      {isSortModalVisible && (
        <Pressable
          style={styles.filterMenuBackdrop}
          onPress={() => closeFilterMenu()}
        >
          <RNAnimated.View
            style={[
              styles.filterMenuPopover,
              {
                top: insets.top + 64,
                opacity: filterMenuAnim,
                transform: [
                  { scale: filterMenuAnim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) },
                  { translateY: filterMenuAnim.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) },
                ],
              },
            ]}
          >
            <ThemeText style={styles.filterMenuTitle}>{t('sortLibrary')}</ThemeText>
            {SORT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = sortBy === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[styles.sortItem, isSelected && styles.sortItemSelected]}
                  onPress={() => closeFilterMenu(() => setSortBy(option.id))}
                >
                  <View style={styles.sortItemLeft}>
                    <Icon color={isSelected ? Colors.primary : 'rgba(255,255,255,0.65)'} size={18} />
                    <ThemeText style={[styles.sortLabel, isSelected && styles.sortLabelSelected]}>
                      {option.label}
                    </ThemeText>
                  </View>
                  {isSelected && <Check color={Colors.primary} size={18} />}
                </TouchableOpacity>
              );
            })}
          </RNAnimated.View>
        </Pressable>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    paddingBottom: 140,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 10,
    marginBottom: 14,
    backgroundColor: '#000000',
  },
  headerLabel: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  actionBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  infoCard: {
    marginHorizontal: 22,
    marginBottom: 20,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  infoCardBlur: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(28, 28, 30, 0.65)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  infoItem: {
    alignItems: 'center',
    gap: 4,
  },
  statIconPill: {
    width: 30,
    height: 30,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  infoValue: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
  },
  infoLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoDivider: {
    width: 1,
    height: 38,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  segmentedWrap: {
    paddingHorizontal: 22,
    marginBottom: 14,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 14,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  filterChipsRow: {
    paddingHorizontal: 22,
    paddingBottom: 14,
    gap: 10,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.22)',
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: '#FFF',
  },
  sortStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    marginBottom: 10,
  },
  sortStatusText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  resetSort: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
  },
  cardWrapper: {
    width: IS_WIDE ? '25%' : '50%',
    padding: 7,
  },
  card: {
    width: '100%',
    aspectRatio: 2 / 3.1,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
  },
  cardPoster: {
    width: '100%',
    height: '100%',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFill,
  },
  topLeftRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeBadge: {
    backgroundColor: 'rgba(0,0,0,0.68)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  typeBadgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  watchedPill: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topRightRow: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 9,
    gap: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  ratingText: {
    color: Colors.star,
    fontSize: 10,
    fontWeight: '900',
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  cardInfo: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardMeta: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  quickPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 122, 255, 0.75)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  quickPlayText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    paddingHorizontal: 36,
  },
  emptyIllustrationWrapper: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 70,
  },
  emptyIcon: {
    opacity: 0.9,
  },
  emptyTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 28,
  },
  exploreBtn: {
    width: '100%',
    maxWidth: 260,
    height: 54,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  exploreGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  exploreBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  sortMenu: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  sortItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
  },
  sortItemSelected: {
    backgroundColor: 'rgba(0, 122, 255, 0.14)',
  },
  sortItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    fontWeight: '600',
  },
  sortLabelSelected: {
    color: '#FFF',
    fontWeight: '800',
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
    width: 225,
    borderRadius: 22,
    backgroundColor: 'rgba(18, 20, 26, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 20,
  },
  filterMenuTitle: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingHorizontal: 6,
  },
});

export default LibraryScreen;
