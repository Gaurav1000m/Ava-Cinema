import React, { useState, useMemo } from 'react';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  Dimensions,
  Platform,
  StatusBar,
  TextInput,
  Modal,
  Pressable
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Play, 
  Bookmark, 
  MoreVertical,
  Clock,
  LayoutGrid,
  Filter,
  ChevronRight,
  Heart,
  Plus,
  Check
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { posterUrl, releaseYear, formatRating } from '../services/tmdb';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useWatchlist } from '../context/WatchlistContext';
import { useLanguage } from '../context/LanguageContext';
import Animated, { FadeInDown, FadeIn, FadeOut, Layout as ReanimatedLayout, SlideInUp, SlideOutUp } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const LibraryScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { watchlist } = useWatchlist();
  const { t } = useLanguage();

  const SORT_OPTIONS = [
    { id: 'recent', label: t('recentlyAdded'), icon: Clock },
    { id: 'title', label: t('alphabetical'), icon: LayoutGrid },
    { id: 'rating', label: t('highestRated'), icon: Heart },
  ];

  // Filter States
  const [sortBy, setSortBy] = useState('recent');
  const [isSortModalVisible, setIsSortModalVisible] = useState(false);

  const filteredWatchlist = useMemo(() => {
    let result = [...watchlist];

    // Empty Search Logic Removed

    // Apply sorting
    if (sortBy === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.vote_average - a.vote_average);
    } else {
      // 'recent' is the default (newest first)
      // Since our context prepends new items, this is already the order
    }

    return result;
  }, [watchlist, sortBy]);

  const navigateToDetail = (item: any) => {
    navigation.navigate('MovieDetail', {
      movie: {
        ...item,
        year: releaseYear(item.release_date || item.first_air_date),
        rating: formatRating(item.vote_average),
      },
    });
  };

  const renderEmptyState = () => (
    <Animated.View entering={FadeIn.duration(800)} style={styles.emptyContainer}>
      <View style={styles.emptyIllustrationWrapper}>
        <LinearGradient
          colors={['rgba(167, 139, 255, 0.15)', 'transparent']}
          style={styles.emptyGlow}
        />
        <Bookmark color={Colors.primary} size={64} style={styles.emptyIcon} />
      </View>
      <ThemeText style={styles.emptyTitle}>
        {t('emptyLibraryTitle')}
      </ThemeText>
      <ThemeText style={styles.emptySub}>
        {t('emptyLibrarySub')}
      </ThemeText>
      <TouchableOpacity 
        style={styles.exploreBtn}
        onPress={() => navigation.navigate('Home')}
      >
        <LinearGradient
          colors={[Colors.primary, '#0066FF']}
          style={styles.exploreGradient}
        >
          <ThemeText style={styles.exploreBtnText}>{t('discoverMovies')}</ThemeText>
          <Plus color="#FFF" size={20} />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {/* Search Overlay Removed */}

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}
      >
        {/* Premium Header */}
        <View style={styles.header}>
          <View>
            <ThemeText style={styles.headerLabel}>{t('savedCollections')}</ThemeText>
            <ThemeText style={styles.headerTitle}>{t('myLibrary')}</ThemeText>
          </View>
          <View style={styles.headerActions}>
            {/* Search Action Removed */}
            <TouchableOpacity 
              style={styles.headerActionBtn}
              onPress={() => setIsSortModalVisible(true)}
            >
              <BlurView intensity={20} tint="dark" style={styles.actionBlur}>
                <Filter color={sortBy !== 'recent' ? Colors.primary : "#FFF"} size={20} />
              </BlurView>
            </TouchableOpacity>
          </View>
        </View>

        {/* Library Info Card */}
        {watchlist.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100)} style={styles.infoCard}>
            <LinearGradient
              colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
              style={styles.infoCardGradient}
            >
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <ThemeText style={styles.infoValue}>{watchlist.length}</ThemeText>
                  <ThemeText style={styles.infoLabel}>{t('movies')}</ThemeText>
                </View>
                <View style={styles.infoDivider} />
                <View style={styles.infoItem}>
                  <ThemeText style={styles.infoValue}>{Math.ceil(watchlist.length * 2.1)}h</ThemeText>
                  <ThemeText style={styles.infoLabel}>{t('runtime')}</ThemeText>
                </View>
                <View style={styles.infoDivider} />
                <View style={styles.infoItem}>
                  <ThemeText style={styles.infoValue}>HD</ThemeText>
                  <ThemeText style={styles.infoLabel}>{t('quality')}</ThemeText>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Sort Status */}
        {sortBy !== 'recent' && filteredWatchlist.length > 0 && (
          <View style={styles.sortStatus}>
            <ThemeText style={styles.sortStatusText}>
              {t('sortedBy')} {SORT_OPTIONS.find(o => o.id === sortBy)?.label}
            </ThemeText>
            <TouchableOpacity onPress={() => setSortBy('recent')}>
               <ThemeText style={styles.resetSort}>{t('reset')}</ThemeText>
            </TouchableOpacity>
          </View>
        )}

        {/* Library Grid */}
        {filteredWatchlist.length === 0 ? (
          renderEmptyState()
        ) : (
          <View style={styles.gridContainer}>
            {filteredWatchlist.map((item, index) => (
              <Animated.View 
                key={item.id} 
                entering={FadeInDown.delay(index * 50).springify()}
                style={styles.cardWrapper}
                layout={ReanimatedLayout.springify()}
              >
                <TouchableOpacity 
                  style={styles.card}
                  onPress={() => navigateToDetail(item)}
                  activeOpacity={0.9}
                >
                  <Image 
                    source={{ uri: posterUrl(item.poster_path) || 'https://via.placeholder.com/500x750?text=No+Poster' }} 
                    style={styles.cardPoster} 
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                    style={styles.cardOverlay}
                  />
                  <View style={styles.ratingBadge}>
                    <Heart color="#FF3B30" size={10} fill="#FF3B30" />
                    <ThemeText style={styles.ratingText}>{formatRating(item.vote_average)}</ThemeText>
                  </View>
                  <View style={styles.cardInfo}>
                    <ThemeText style={styles.cardTitle} numberOfLines={1}>
                      {item.title}
                    </ThemeText>
                    <ThemeText style={styles.cardMeta}>
                      {releaseYear(item.release_date)} • Action
                    </ThemeText>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sort Modal */}
      <Modal
        visible={isSortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSortModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay} 
          onPress={() => setIsSortModalVisible(false)}
        >
          <Animated.View 
            entering={FadeInDown.springify()}
            style={styles.sortMenu}
          >
            <ThemeText style={styles.modalTitle}>{t('sortLibrary')}</ThemeText>
            {SORT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = sortBy === option.id;
              return (
                <TouchableOpacity 
                  key={option.id} 
                  style={[styles.sortItem, isSelected && styles.sortItemSelected]}
                  onPress={() => {
                    setSortBy(option.id);
                    setIsSortModalVisible(false);
                  }}
                >
                  <View style={styles.sortItemLeft}>
                    <Icon color={isSelected ? Colors.primary : "rgba(255,255,255,0.6)"} size={20} />
                    <ThemeText style={[styles.sortLabel, isSelected && styles.sortLabelSelected]}>
                      {option.label}
                    </ThemeText>
                  </View>
                  {isSelected && <Check color={Colors.primary} size={20} />}
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#000' 
  },
  scrollContent: {
    paddingBottom: 150,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    marginBottom: 25,
  },
  headerLabel: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 32,
    fontWeight: '900',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: 'hidden',
  },
  actionBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  infoCard: {
    marginHorizontal: 25,
    marginBottom: 30,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  infoCardGradient: {
    paddingVertical: 20,
    paddingHorizontal: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  infoItem: {
    alignItems: 'center',
  },
  infoValue: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 2,
  },
  infoLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  infoDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 17,
  },
  cardWrapper: {
    width: '50%',
    padding: 8,
  },
  card: {
    width: '100%',
    aspectRatio: 2/3.2,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  cardPoster: {
    width: '100%',
    height: '100%',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  ratingBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ratingText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  cardInfo: {
    position: 'absolute',
    bottom: 15,
    left: 15,
    right: 15,
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardMeta: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
    paddingHorizontal: 40,
  },
  emptyIllustrationWrapper: {
    width: 160,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  emptyGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 80,
  },
  emptyIcon: {
    opacity: 0.8,
  },
  emptyTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySub: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 35,
  },
  exploreBtn: {
    width: '100%',
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
  },
  exploreGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  exploreBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sortMenu: {
    backgroundColor: '#111',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 25,
    paddingBottom: Platform.OS === 'ios' ? 40 : 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
  },
  sortItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  sortItemSelected: {
    backgroundColor: 'rgba(36, 150, 255, 0.1)',
    borderColor: 'rgba(36, 150, 255, 0.2)',
    borderWidth: 1,
  },
  sortItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  sortLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    fontWeight: '600',
  },
  sortLabelSelected: {
    color: Colors.primary,
    fontWeight: '700',
  },
  sortStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    marginBottom: 15,
  },
  sortStatusText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '600',
  },
  resetSort: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});

export default LibraryScreen;
