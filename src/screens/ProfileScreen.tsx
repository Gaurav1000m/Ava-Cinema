import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions, 
  Modal,
  Platform,
  StatusBar,
  Linking,
  TextInput,
  Switch,
  ActivityIndicator,
  Animated as RNAnimated,
  PanResponder,
  Easing
} from 'react-native';
import { 
  User, 
  Shield, 
  Smartphone, 
  History, 
  Headset, 
  ChevronLeft,
  ChevronRight,
  Crown,
  Play,
  Heart,
  Settings,
  Zap,
  Info,
  ShieldCheck,
  ArrowUpCircle,
  Globe,
  Search,
  CheckCircle2,
  Code2,
  Send,
  ArrowUpRight,
  RefreshCcw,
} from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useWatchlist } from '../context/WatchlistContext';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import { posterUrl, setDataSaverMode } from '../services/tmdb';
import { getRealTimeCacheStats, clearAllAppCache, AppCacheStats } from '../utils/cache';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ThemeText from '../components/ThemeText';
import ProfileCard from '../components/ProfileCard';
import { APP_VERSION, checkAppUpdates, AppUpdateInfo } from '../services/appUpdate';
import AppUpdateModal from '../components/AppUpdateModal';
import CustomAlertModal, { AlertVariant, CustomAlertButton } from '../components/CustomAlertModal';
import ReportIssueModal from '../components/ReportIssueModal';
import TelegramJoinModal from '../components/TelegramJoinModal';
import { safeGoBack } from '../utils/navigation';
import BorderGlow from '../components/BorderGlow';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInDown, Layout as ReanimatedLayout } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

// Move configurations inside the component to use translations

const ProfileScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { watchlist, history, watchedIds, clearHistory, refreshLibrary } = useWatchlist();
  const { language, setLanguage, t } = useLanguage();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [languageQuery, setLanguageQuery] = useState('');
  const [cacheStats, setCacheStats] = useState<AppCacheStats>({
    totalBytes: 0,
    itemCount: 0,
    formattedSize: '0 KB',
  });
  const [lastCleanupMsg, setLastCleanupMsg] = useState<string | null>(null);
  const [devPopupVisible, setDevPopupVisible] = useState(false);

  const slideAnim = useRef(new RNAnimated.Value(height)).current;
  const backdropAnim = useRef(new RNAnimated.Value(0)).current;
  const popupScale = useRef(new RNAnimated.Value(0.88)).current;
  const popupOpacity = useRef(new RNAnimated.Value(0)).current;
  const scrollOffsetRef = useRef(0);

  const refreshCacheStats = async () => {
    const stats = await getRealTimeCacheStats();
    setCacheStats(stats);
  };

  useFocusEffect(
    React.useCallback(() => {
      refreshCacheStats();
      refreshLibrary();
    }, [refreshLibrary])
  );

  const openDevPopup = () => {
    setDevPopupVisible(true);
    popupScale.setValue(0.88);
    popupOpacity.setValue(0);
    RNAnimated.parallel([
      RNAnimated.spring(popupScale, {
        toValue: 1,
        damping: 20,
        stiffness: 260,
        useNativeDriver: true,
      }),
      RNAnimated.timing(popupOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeDevPopup = () => {
    RNAnimated.parallel([
      RNAnimated.timing(popupScale, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: true,
      }),
      RNAnimated.timing(popupOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => setDevPopupVisible(false));
  };

  const openSection = (sectionId: string) => {
    if (sectionId === 'developer') {
      openDevPopup();
      return;
    }
    if (sectionId === 'settings') {
      setLastCleanupMsg(null);
      refreshCacheStats();
    }
    scrollOffsetRef.current = 0;
    setActiveSection(sectionId);
    slideAnim.setValue(height * 0.85);
    backdropAnim.setValue(0);
    RNAnimated.parallel([
      RNAnimated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        mass: 0.9,
        useNativeDriver: true,
      }),
      RNAnimated.timing(backdropAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeSheet = (afterClose?: () => void) => {
    RNAnimated.parallel([
      RNAnimated.timing(slideAnim, {
        toValue: height,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      RNAnimated.timing(backdropAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveSection(null);
      if (afterClose) afterClose();
    });
  };

  const handleSheetPanMove = (_: any, gs: any) => {
    const nextY = gs.dy < 0 ? gs.dy * 0.2 : gs.dy;
    slideAnim.setValue(nextY);
    if (gs.dy > 0) {
      const progress = Math.max(0, 1 - gs.dy / (height * 0.45));
      backdropAnim.setValue(progress);
    }
  };

  const handleSheetPanRelease = (_: any, gs: any) => {
    if (gs.dy > 75 || gs.vy > 0.45) {
      closeSheet();
    } else {
      RNAnimated.parallel([
        RNAnimated.spring(slideAnim, {
          toValue: 0,
          damping: 22,
          stiffness: 240,
          useNativeDriver: true,
        }),
        RNAnimated.timing(backdropAnim, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: handleSheetPanMove,
      onPanResponderRelease: handleSheetPanRelease,
      onPanResponderTerminate: handleSheetPanRelease,
    })
  ).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        scrollOffsetRef.current <= 2 && gs.dy > 6 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.15,
      onMoveShouldSetPanResponderCapture: (_, gs) =>
        scrollOffsetRef.current <= 2 && gs.dy > 10 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.3,
      onPanResponderMove: handleSheetPanMove,
      onPanResponderRelease: handleSheetPanRelease,
      onPanResponderTerminate: handleSheetPanRelease,
    })
  ).current;

  const STATS = [
    { label: t('watched'), value: String(watchedIds.length), icon: Play, color: '#A78BFF' },
    { label: t('library'), value: String(watchlist.length), icon: Heart, color: '#FF453A' },
    { label: t('streak'), value: '12d', icon: Zap, color: '#FFD700' },
  ];

  const MENU_GROUPS = [
    {
      title: t('accountSettings'),
      items: [
        { id: 'personal', icon: User, label: t('personalInfo') },
        { id: 'privacy', icon: Shield, label: t('privacy') },
        { id: 'language', icon: Globe, label: t('language') },
      ]
    },
    {
      title: t('contentPreferences'),
      items: [
        { id: 'history', icon: History, label: t('history') },
        { id: 'watchlist', icon: Heart, label: t('library'), route: 'Library' },
        { id: 'settings', icon: Settings, label: t('appSettings') },
      ]
    },
    {
      title: t('supportAbout'),
      items: [
        { id: 'telegram_channels', icon: Send, label: 'Telegram Channels' },
        { id: 'help', icon: Headset, label: t('helpCenter') },
        { id: 'check_update', icon: ArrowUpCircle, label: t('checkUpdates') },
        { id: 'about', icon: Info, label: t('aboutAva') },
      ]
    }
  ];
  
  // Profile States
  const [displayName, setDisplayName] = useState(user?.displayName || 'User');
  const [avatarUri, setAvatarUri] = useState(user?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80');
  const [isUploading, setIsUploading] = useState(false);

  // App Settings States
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isDataSaver, setIsDataSaver] = useState(false);
  const [isAutoplay, setIsAutoplay] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [streak, setStreak] = useState(1);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [telegramModalVisible, setTelegramModalVisible] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    variant?: AlertVariant;
    buttons?: CustomAlertButton[];
  }>({ visible: false, title: '' });

  const showCustomAlert = (
    title: string,
    message: string,
    variant: AlertVariant = 'info',
    buttons?: CustomAlertButton[]
  ) => {
    setAlertState({ visible: true, title, message, variant, buttons });
  };

  useEffect(() => {
    handleStreak();
    loadSettings();
  }, []);

  // Sync local state with context user when it changes
  useEffect(() => {
    if (user) {
      if (user.displayName) setDisplayName(user.displayName);
      if (user.photoURL) setAvatarUri(user.photoURL);
    }
  }, [user]);

  const loadSettings = async () => {
    try {
      const dark = await AsyncStorage.getItem('ava_dark_mode');
      const saver = await AsyncStorage.getItem('ava_data_saver');
      const auto = await AsyncStorage.getItem('ava_autoplay');
      
      if (dark !== null) setIsDarkMode(dark === 'true');
      if (saver !== null) setIsDataSaver(saver === 'true');
      if (auto !== null) setIsAutoplay(auto === 'true');
    } catch (e) {
      console.error('Error loading settings:', e);
    }
  };

  const toggleSetting = async (key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value);
    if (key === 'ava_data_saver') {
      setDataSaverMode(value);
    }
    try {
      await AsyncStorage.setItem(key, value.toString());
    } catch (e) {
      console.error(`Error saving ${key}:`, e);
    }
  };


  const saveProfile = async () => {
    try {
      await updateProfile(displayName, avatarUri);
      closeSheet();
      showCustomAlert('Profile Updated', 'Your profile changes have been saved.', 'success');
    } catch (e) {
      showCustomAlert('Save Failed', 'Unable to save your profile right now.', 'danger');
    }
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      const permission = useCamera 
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== 'granted') {
        showCustomAlert(
          'Permission Needed',
          'Please allow camera or photo library access to update your avatar.',
          'warning'
        );
        return;
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          });

      if (!result.canceled) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (e) {
      showCustomAlert('Image Error', 'Something went wrong while picking that image.', 'danger');
    }
  };

  const handleStreak = async () => {
    try {
      const storedStreak = await AsyncStorage.getItem('ava_streak');
      const lastVisit = await AsyncStorage.getItem('ava_last_visit');
      const today = new Date().toDateString();
      
      if (lastVisit === today) {
        // Already visited today
        setStreak(storedStreak ? parseInt(storedStreak) : 1);
      } else {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (lastVisit === yesterday.toDateString()) {
          // Consecutive visit
          const newStreak = (storedStreak ? parseInt(storedStreak) : 0) + 1;
          setStreak(newStreak);
          await AsyncStorage.setItem('ava_streak', newStreak.toString());
        } else {
          // Streak broken
          setStreak(1);
          await AsyncStorage.setItem('ava_streak', '1');
        }
        await AsyncStorage.setItem('ava_last_visit', today);
      }
    } catch (e) {
      console.error('Streak error:', e);
    }
  };

  const handleClearCache = () => {
    showCustomAlert(
      'Clear App Cache',
      `This will clear ${cacheStats.formattedSize} (${cacheStats.itemCount} cached entries). Your Watchlist, Watch History, and App Settings will stay saved.`,
      'danger',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Now',
          style: 'destructive',
          onPress: async () => {
            setIsClearing(true);
            try {
              const result = await clearAllAppCache();
              setCacheStats(result.newStats);
              setLastCleanupMsg(
                result.clearedItems > 0
                  ? `Freed ${result.freedFormatted} (${result.clearedItems} cached items)`
                  : 'Cache is already clean (0 KB)'
              );
              showCustomAlert(
                'Cleanup Complete',
                result.clearedItems > 0
                  ? `Cleared ${result.freedFormatted} (${result.clearedItems} cached entries). Watchlist & History preserved.`
                  : 'App cache is already clean.',
                'success'
              );
            } finally {
              setIsClearing(false);
            }
          },
        },
      ]
    );
  };

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const info = await checkAppUpdates();
      if (info.hasUpdate) {
        setUpdateInfo(info);
        setUpdateModalVisible(true);
      } else {
        showCustomAlert(
          'Up to Date',
          `You are running the latest version of AVA Cinema (v${APP_VERSION}).`,
          'update'
        );
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleItemPress = (item: any) => {
    if (item.id === 'check_update') {
      handleCheckUpdate();
    } else if (item.id === 'telegram_channels') {
      setTelegramModalVisible(true);
    } else if (item.route) {
      navigation.navigate(item.route);
    } else if (item.id) {
      openSection(item.id);
    }
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'personal':
        return (
          <View style={styles.sheetContent}>
            <ThemeText style={styles.sheetTitle}>Edit Profile</ThemeText>
            
            <View style={styles.editAvatarContainer}>
              <Image source={{ uri: avatarUri }} style={styles.editAvatar} />
              <View style={styles.avatarActions}>
                <TouchableOpacity style={styles.avatarBtn} onPress={() => pickImage(false)}>
                  <Play color="#FFF" size={16} />
                  <ThemeText style={styles.avatarBtnText}>Gallery</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.avatarBtn} onPress={() => pickImage(true)}>
                  <Smartphone color="#FFF" size={16} />
                  <ThemeText style={styles.avatarBtnText}>Camera</ThemeText>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <ThemeText style={styles.inputLabel}>Display Name</ThemeText>
              <TextInput 
                style={styles.inputBoxText}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Enter your name"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={saveProfile}>
              <ShieldCheck color="#FFF" size={20} />
              <ThemeText style={styles.saveBtnText}>Save Changes</ThemeText>
            </TouchableOpacity>
          </View>
        );
      case 'history':
        return (
          <View style={styles.sheetContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
              <ThemeText style={[styles.sheetTitle, { marginBottom: 0 }]}>Watch History</ThemeText>
              {history.length > 0 && (
                <TouchableOpacity onPress={clearHistory}>
                  <ThemeText style={{ color: '#FF453A', fontSize: 13, fontWeight: '700' }}>Clear All</ThemeText>
                </TouchableOpacity>
              )}
            </View>
            
            {history.length === 0 ? (
              <View style={styles.emptyState}>
                <History color="rgba(255,255,255,0.2)" size={60} />
                <ThemeText style={styles.comingSoonText}>No watch history yet</ThemeText>
              </View>
            ) : (
              <View style={styles.historyList}>
                {history.map((movie, index) => (
                  <TouchableOpacity 
                    key={`${movie.id}-${index}`} 
                    style={styles.historyItem}
                    onPress={() => { 
                      closeSheet(() => navigation.navigate('MovieDetail', { movie })); 
                    }}
                  >
                    <Image 
                      source={{ uri: posterUrl(movie.poster_path) }} 
                      style={styles.historyPoster} 
                    />
                    <View style={styles.historyInfo}>
                      <ThemeText style={styles.historyMovieTitle} numberOfLines={1}>{movie.title}</ThemeText>
                      <ThemeText style={styles.historyDate}>
                        {movie.watchedAt ? new Date(movie.watchedAt).toLocaleDateString(undefined, { 
                          month: 'short', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'Recently'}
                      </ThemeText>
                    </View>
                    <ChevronRight color="rgba(255,255,255,0.2)" size={18} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        );
      case 'settings':
        return (
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <ThemeText style={[styles.sheetTitle, { marginBottom: 0 }]}>App Settings</ThemeText>
              <TouchableOpacity
                onPress={refreshCacheStats}
                style={styles.refreshCachePill}
                activeOpacity={0.8}
              >
                <RefreshCcw color={Colors.primary} size={14} />
                <ThemeText style={styles.refreshCacheText}>Live Sync</ThemeText>
              </TouchableOpacity>
            </View>
            <View style={styles.iosListContainer}>
              <View style={styles.iosListItem}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Dark Appearance</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Optimized for OLED screens</ThemeText>
                </View>
                <Switch 
                  value={isDarkMode} 
                  onValueChange={(v) => toggleSetting('ava_dark_mode', v, setIsDarkMode)}
                  trackColor={{ false: '#333', true: Colors.primary }}
                  thumbColor="#FFF"
                />
              </View>
              <View style={styles.iosListItem}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Data Saver Mode</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Lower video quality to save data</ThemeText>
                </View>
                <Switch 
                  value={isDataSaver} 
                  onValueChange={(v) => toggleSetting('ava_data_saver', v, setIsDataSaver)}
                  trackColor={{ false: '#333', true: Colors.primary }}
                  thumbColor="#FFF"
                />
              </View>
              <View style={[styles.iosListItem, { borderBottomWidth: 0 }]}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Autoplay Sliders & Trailers</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Automatically cycle featured movies</ThemeText>
                </View>
                <Switch 
                  value={isAutoplay} 
                  onValueChange={(v) => toggleSetting('ava_autoplay', v, setIsAutoplay)}
                  trackColor={{ false: '#333', true: Colors.primary }}
                  thumbColor="#FFF"
                />
              </View>
            </View>

            <View style={styles.cacheStatsBanner}>
              <View>
                <ThemeText style={styles.cacheBannerTitle}>Live Cache Usage</ThemeText>
                <ThemeText style={styles.cacheBannerSub}>
                  {cacheStats.itemCount} cached API & search items
                </ThemeText>
              </View>
              <ThemeText style={styles.cacheSizeValue}>{cacheStats.formattedSize}</ThemeText>
            </View>
            
            <TouchableOpacity 
              style={[styles.dangerActionItem, isClearing && { opacity: 0.7 }]} 
              onPress={handleClearCache}
              disabled={isClearing}
            >
              {isClearing ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <ActivityIndicator color="#FF453A" size="small" />
                  <ThemeText style={styles.dangerActionText}>Cleaning App Cache...</ThemeText>
                </View>
              ) : (
                <>
                  <ThemeText style={styles.dangerActionText}>Clear App Cache</ThemeText>
                  <ThemeText style={styles.dangerActionSubText}>
                    {lastCleanupMsg
                      ? lastCleanupMsg
                      : cacheStats.totalBytes > 0
                        ? `Free up ${cacheStats.formattedSize} of temporary cache`
                        : 'Cache is clean (0 KB)'}
                  </ThemeText>
                </>
              )}
            </TouchableOpacity>
          </View>
        );
      case 'language': {
        const filteredLanguages = LANGUAGES.filter((lang) => {
          const q = languageQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            lang.name.toLowerCase().includes(q) ||
            lang.nativeName.toLowerCase().includes(q) ||
            lang.code.toLowerCase().includes(q)
          );
        });
        return (
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <ThemeText style={styles.sheetTitle}>{t('language')}</ThemeText>
              <Globe color={Colors.primary} size={24} />
            </View>
            <View style={styles.iosSearchBox}>
              <Search size={16} color="rgba(255,255,255,0.45)" />
              <TextInput
                value={languageQuery}
                onChangeText={setLanguageQuery}
                placeholder={t('searchLanguage') || 'Search Language'}
                placeholderTextColor="rgba(255,255,255,0.35)"
                style={styles.iosSearchInput}
              />
              {languageQuery.length > 0 && (
                <TouchableOpacity onPress={() => setLanguageQuery('')}>
                  <ThemeText style={{ color: Colors.primary, fontSize: 12, fontWeight: '700' }}>Clear</ThemeText>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.iosListContainer}>
              {filteredLanguages.map((lang, index) => {
                const isActive = language === lang.code;
                return (
                  <TouchableOpacity 
                    key={lang.code} 
                    style={[
                      styles.iosListItem,
                      index === 0 && styles.iosListItemFirst,
                      index === filteredLanguages.length - 1 && styles.iosListItemLast
                    ]}
                    onPress={() => setLanguage(lang.code)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.iosListLeft}>
                      <View style={[styles.iosLangBadge, isActive && { backgroundColor: Colors.primary }]}>
                        <ThemeText style={[styles.iosLangBadgeText, isActive && { color: '#FFF' }]}>
                          {lang.code.split('-')[0].toUpperCase()}
                        </ThemeText>
                      </View>
                      <View>
                        <ThemeText style={[styles.iosLangNativeName, isActive && { color: Colors.primary, fontWeight: '700' }]}>
                          {lang.nativeName}
                        </ThemeText>
                        <ThemeText style={styles.iosLangEnglishName}>{lang.name}</ThemeText>
                      </View>
                    </View>
                    
                    {isActive && (
                      <Animated.View entering={FadeIn.duration(200)} style={styles.iosActiveCheck}>
                         <CheckCircle2 size={22} color={Colors.primary} strokeWidth={2.5} />
                      </Animated.View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      }
      case 'privacy':
        return (
          <View style={styles.sheetContent}>
            <ThemeText style={styles.sheetTitle}>Privacy & Policy</ThemeText>
            <View style={styles.settingsGroup}>
              <View style={styles.privacyBox}>
                <ThemeText style={styles.privacyText}>
                  Your privacy is important to us. AVA collects minimal data to provide you with the best streaming experience.
                  {"\n\n"}
                  1. Data Collection: We only store your watchlist and basic profile info locally.
                  {"\n\n"}
                  2. Security: Your data is encrypted and never shared with third parties.
                  {"\n\n"}
                  3. Analytics: We use anonymous analytics to improve app performance.
                </ThemeText>
              </View>
            </View>
          </View>
        );
      case 'help':
        return (
          <View style={styles.sheetContent}>
            <ThemeText style={styles.sheetTitle}>Help Center</ThemeText>
            <ThemeText style={styles.helpText}>
              Found a broken stream, missing subtitle, or bug? Submit an issue directly to our Telegram group or message developer support.
            </ThemeText>
            <TouchableOpacity
              style={[styles.contactBtn, { marginBottom: 12, backgroundColor: 'rgba(255,69,58,0.14)', borderColor: 'rgba(255,69,58,0.35)' }]}
              onPress={() => closeSheet(() => setReportModalVisible(true))}
              activeOpacity={0.85}
            >
              <ThemeText style={styles.contactBtnText}>Report an Issue (Auto-Post)</ThemeText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Linking.openURL('https://t.me/gaurav_tnwr00')}
              activeOpacity={0.85}
            >
              <Send color={Colors.primary} size={18} />
              <ThemeText style={styles.contactBtnText}>Message @gaurav_tnwr00 on Telegram</ThemeText>
            </TouchableOpacity>
          </View>
        );
      case 'about':
        return (
          <View style={styles.sheetContent}>
            <ThemeText style={styles.sheetTitle}>{t('aboutAva') || 'About AVA'}</ThemeText>

            <View style={styles.aboutHeroCard}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.aboutLogo}
                resizeMode="contain"
              />
              <View style={styles.aboutVersionPill}>
                <ThemeText style={styles.aboutVersionText}>Version {APP_VERSION}</ThemeText>
              </View>
              <ThemeText style={styles.aboutDesc}>
                AVA Cinema is a sleek streaming & discovery app for Movies, TV Series, and Anime — featuring curated spotlights, multi-server playback, personal Watchlist & Watch History, and multi-language support.
              </ThemeText>
            </View>

            <View style={styles.iosListContainer}>
              <View style={styles.iosListItem}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Movies, TV & Anime</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Trending carousels, genres, and Spotlight feed</ThemeText>
                </View>
              </View>
              <View style={styles.iosListItem}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Multi-Server Streaming</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Fast playback switching with trailer previews</ThemeText>
                </View>
              </View>
              <View style={[styles.iosListItem, { borderBottomWidth: 0 }]}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.iosLangNativeName}>Local Library & Privacy</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Watchlist and history stored directly on your device</ThemeText>
                </View>
              </View>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
      >
        {/* Modern Glassmorphic Header */}
        <View style={styles.headerSection}>
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070&auto=format&fit=crop' }} 
            style={styles.headerBg} 
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)', Colors.bg]}
            style={StyleSheet.absoluteFill}
          />

          {/* Static In-Page Back & Developer Buttons */}
          <View style={[styles.topActions, { top: insets.top + 10 }]}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => safeGoBack(navigation)}
              activeOpacity={0.85}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <BlurView intensity={45} tint="dark" style={styles.actionBtnBlur}>
                <ChevronLeft color="#FFF" size={22} />
              </BlurView>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionBtn}
              onPress={() => openSection('developer')}
              activeOpacity={0.85}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <BlurView intensity={45} tint="dark" style={styles.actionBtnBlur}>
                <Code2 color="#FFF" size={20} />
              </BlurView>
            </TouchableOpacity>
          </View>
          
          <Animated.View 
            entering={FadeIn.duration(800)}
            style={[styles.profileInfo, { marginTop: insets.top + 50 }]}
          >
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={() => openSection('personal')}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[Colors.primary, '#A78BFF', '#FF453A']}
                style={styles.avatarBorder}
              >
                <Image 
                  source={{ uri: avatarUri }} 
                  style={styles.avatar} 
                />
              </LinearGradient>
              <View style={styles.onlineDot} />
            </TouchableOpacity>
            
            <ThemeText style={styles.userName}>{displayName}</ThemeText>
            <ThemeText style={styles.userEmail}>Local Cinema Profile • No Account Needed</ThemeText>
          </Animated.View>
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <BlurView intensity={20} tint="dark" style={styles.statsBlur}>
            <View style={styles.statItem}>
              <Play color="#A78BFF" size={22} />
              <ThemeText style={styles.statValue}>{watchedIds.length}</ThemeText>
              <ThemeText style={styles.statLabel}>{t('watched')}</ThemeText>
            </View>
            <View style={styles.statItem}>
              <Heart color="#FF453A" size={22} />
              <ThemeText style={styles.statValue}>{watchlist.length}</ThemeText>
              <ThemeText style={styles.statLabel}>{t('watchlist')}</ThemeText>
            </View>
            <View style={styles.statItem}>
              <Zap color="#FFD700" size={22} />
              <ThemeText style={styles.statValue}>{streak}d</ThemeText>
              <ThemeText style={styles.statLabel}>{t('streak')}</ThemeText>
            </View>
          </BlurView>
        </View>

        {/* Menu Section */}
        <View style={styles.menuWrapper}>
          {MENU_GROUPS.map((group, gIdx) => (
            <Animated.View 
              key={gIdx}
              entering={FadeInDown.delay(200 + gIdx * 100).springify()}
              style={styles.menuGroup}
            >
              <ThemeText style={styles.groupTitle}>{group.title}</ThemeText>
              <View style={styles.groupCard}>
                {group.items.map((item, iIdx) => {
                  const Icon = item.icon;
                  return (
                    <TouchableOpacity 
                      key={iIdx} 
                      style={[
                        styles.menuItem,
                        iIdx < group.items.length - 1 && styles.menuItemBorder
                      ]}
                      onPress={() => handleItemPress(item)}
                    >
                      <View style={styles.menuItemLeft}>
                        <View style={styles.menuIconBox}>
                          <Icon color="rgba(255,255,255,0.8)" size={20} />
                        </View>
                        <ThemeText style={styles.menuItemLabel}>{item.label}</ThemeText>
                      </View>
                      <View style={styles.menuItemRight}>
                        <ChevronRight color="rgba(255,255,255,0.3)" size={18} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          ))}

          <View style={styles.disclaimerCard}>
            <View style={styles.disclaimerHeader}>
              <Info size={15} color="#64D2FF" />
              <ThemeText style={styles.disclaimerTitle}>Educational Purpose Disclaimer</ThemeText>
            </View>
            <ThemeText style={styles.disclaimerBody}>
              This app is created strictly for educational and demonstration purposes only. It does not host, upload, or store any video or media files on its own servers. All metadata and streams are provided via public third-party APIs.
            </ThemeText>
          </View>

          <ThemeText style={styles.versionInfo}>Developed by GAURAV TNWR • v{APP_VERSION}</ThemeText>
        </View>
      </ScrollView>

      <AppUpdateModal
        visible={updateModalVisible}
        updateInfo={updateInfo}
        onClose={() => setUpdateModalVisible(false)}
      />

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        buttons={alertState.buttons}
        onClose={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />

      <ReportIssueModal
        visible={reportModalVisible}
        reporterName={displayName}
        onClose={() => setReportModalVisible(false)}
      />

      <TelegramJoinModal
        visible={telegramModalVisible}
        onClose={() => setTelegramModalVisible(false)}
      />

      <Modal
        visible={activeSection !== null}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="none"
        onRequestClose={() => closeSheet()}
      >
        <View style={styles.modalOverlay}>
          <RNAnimated.View
            style={[
              styles.dismissBackdrop,
              { opacity: backdropAnim },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => closeSheet()}
            />
          </RNAnimated.View>

          <RNAnimated.View
            style={[
              styles.bottomSheetOuter,
              { transform: [{ translateY: slideAnim }] },
            ]}
            {...panResponder.panHandlers}
          >
            <View style={styles.bottomSheetClip}>
              <BlurView intensity={75} tint="dark" style={[styles.bottomSheet, { paddingBottom: Math.max(insets.bottom, 20) + 10 }]}>
                <View style={styles.sheetDragArea} {...handlePanResponder.panHandlers}>
                  <View style={styles.sheetHandle} />
                </View>

                <ScrollView 
                  showsVerticalScrollIndicator={false}
                  style={{ flexGrow: 0 }}
                  contentContainerStyle={styles.sheetScrollContent}
                  keyboardShouldPersistTaps="handled"
                  scrollEventThrottle={16}
                  onScroll={(e) => {
                    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
                  }}
                >
                  {renderSectionContent()}
                </ScrollView>

                <TouchableOpacity 
                  style={styles.closeSheetBtn} 
                  onPress={() => closeSheet()}
                  activeOpacity={0.85}
                >
                  <ThemeText style={styles.closeSheetText}>{t('close') || 'Close'}</ThemeText>
                </TouchableOpacity>
              </BlurView>
            </View>
          </RNAnimated.View>
        </View>
      </Modal>

      {/* React Bits BorderGlow + ProfileCard Centered Developer Popup (Full-Screen Dark Black) */}
      <Modal
        visible={devPopupVisible}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="none"
        onRequestClose={closeDevPopup}
      >
        <View style={styles.devPopupOverlay}>
          <RNAnimated.View
            style={[styles.devDarkBackdrop, { opacity: popupOpacity }]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeDevPopup}
            />
          </RNAnimated.View>

          <RNAnimated.View
            style={[
              styles.devPopupWrapper,
              {
                opacity: popupOpacity,
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <ProfileCard
              name="GAURAV TNWR"
              title="Software Architect"
              handle="gaurav_tnwr00"
              status="Online"
              statusColor="#22c55e"
              contactText="Contact"
              avatarUrl={require('../assets/devloper.jpeg')}
              miniAvatarUrl={require('../assets/devloper.jpeg')}
              holo={0}
              glare={0}
              tiltStrength={12}
              parallax={8}
              radius={16}
              enableTilt={true}
              intro={true}
              showUserInfo={true}
              theme="dark"
              onContactClick={() => Linking.openURL('https://t.me/gaurav_tnwr00')}
            />

            <View style={styles.devPopupBottomBar}>
              <TouchableOpacity
                style={styles.idSocialBtn}
                onPress={() => Linking.openURL('https://instagram.com/gaurav_tnwr00')}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2111/2111463.png' }}
                  style={styles.brandIcon}
                />
                <ThemeText style={styles.idSocialBtnText}>Instagram</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.idSocialBtn}
                onPress={() => Linking.openURL('https://github.com/Gaurav1000m')}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/25/25231.png' }}
                  style={[styles.brandIcon, { tintColor: '#FFF' }]}
                />
                <ThemeText style={styles.idSocialBtnText}>GitHub</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.devPopupDonePill}
                onPress={closeDevPopup}
                activeOpacity={0.85}
              >
                <ThemeText style={styles.closeSheetText}>{t('done') || 'Done'}</ThemeText>
              </TouchableOpacity>
            </View>
          </RNAnimated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { paddingBottom: 120 },
  headerSection: {
    height: 440,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    alignItems: 'center',
    zIndex: 10,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatarBorder: {
    width: 130,
    height: 130,
    borderRadius: 65,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 4,
    borderColor: Colors.bg,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#32D74B',
    borderWidth: 4,
    borderColor: Colors.bg,
  },
  userName: {
    color: '#FFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  userEmail: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 16,
  },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,215,0,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  membershipText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginTop: -40,
    zIndex: 20,
  },
  statsBlur: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  menuWrapper: {
    paddingHorizontal: 20,
    marginTop: 30,
  },
  menuGroup: {
    marginBottom: 25,
  },
  groupTitle: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 8,
  },
  groupCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItemLabel: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  logoutBtn: {
    marginTop: 10,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.2)',
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  logoutText: {
    color: '#FF453A',
    fontSize: 16,
    fontWeight: '800',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  settingsGroup: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    paddingHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  settingSubLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    marginTop: 2,
  },
  dangerActionItem: {
    backgroundColor: 'rgba(255,69,58,0.1)',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.2)',
  },
  refreshCachePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 122, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.3)',
  },
  refreshCacheText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  cacheStatsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cacheBannerTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  cacheBannerSub: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    marginTop: 2,
  },
  cacheSizeValue: {
    color: '#64D2FF',
    fontSize: 16,
    fontWeight: '900',
  },
  dangerActionText: {
    color: '#FF453A',
    fontSize: 16,
    fontWeight: '700',
  },
  dangerActionSubText: {
    color: 'rgba(255,69,58,0.5)',
    fontSize: 12,
    marginTop: 2,
  },
  versionInfo: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.15)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 20,
  },
  disclaimerCard: {
    marginTop: 18,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  disclaimerTitle: {
    color: '#64D2FF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  disclaimerBody: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 11.5,
    lineHeight: 17,
    fontWeight: '500',
  },
  topActions: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 200,
    elevation: 20,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  actionBtnBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  // Modal & Sheet Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
  },
  bottomSheetOuter: {
    width: '100%',
    maxHeight: '84%',
  },
  bottomSheetClip: {
    width: '100%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    backgroundColor: '#050608',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  bottomSheet: {
    backgroundColor: 'rgba(5, 6, 8, 0.92)',
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  sheetDragArea: {
    width: '100%',
    paddingTop: 6,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScrollContent: {
    paddingBottom: 8,
  },
  sheetHandle: {
    width: 44,
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderRadius: 3,
    alignSelf: 'center',
  },
  sheetContent: {},
  sheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 24,
  },
  closeSheetBtn: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  closeSheetText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  // Sub-section Component Styles
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  inputBox: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  inputText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
  },
  inputBoxText: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
  },
  editAvatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  editAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  avatarActions: {
    flexDirection: 'row',
    gap: 12,
  },
  avatarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  avatarBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  activeIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  iosSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  iosSearchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 0,
  },
  iosListContainer: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  iosListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  iosListItemFirst: {
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  iosListItemLast: {
    borderBottomWidth: 0,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
  },
  iosListLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iosLangBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iosLangBadgeText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: '800',
  },
  iosLangNativeName: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  iosLangEnglishName: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    marginTop: 2,
    fontWeight: '500',
  },
  iosActiveCheck: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  privacyBox: {
    paddingVertical: 10,
  },
  privacyText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 16,
    marginTop: 10,
    gap: 10,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  sheetActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    gap: 12,
  },
  sheetActionText: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  toggleOff: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  toggleOn: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  historyThumb: {
    width: 80,
    height: 50,
    borderRadius: 8,
  },
  helpText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  contactBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,122,255,0.14)',
    borderRadius: 999,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,122,255,0.35)',
  },
  contactBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  aboutHeroCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  aboutLogo: {
    width: 140,
    height: 44,
    marginBottom: 12,
  },
  aboutVersionPill: {
    backgroundColor: 'rgba(0, 122, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  aboutVersionText: {
    color: '#64D2FF',
    fontSize: 12,
    fontWeight: '800',
  },
  aboutDesc: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  versionText: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  comingSoonBadge: {
    backgroundColor: 'rgba(255, 184, 0, 0.15)',
    color: '#FFB800',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  comingSoonText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 16,
    fontWeight: '600',
  },
  historyList: {
    gap: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  historyPoster: {
    width: 50,
    height: 75,
    borderRadius: 8,
    backgroundColor: '#1A1C22',
  },
  historyInfo: {
    flex: 1,
    marginLeft: 15,
  },
  historyMovieTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  historyDate: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '600',
  },
  checkDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  // Developer Info ProfileCard + BorderGlow Popup Styles
  devPopupOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    backgroundColor: '#000000',
  },
  devDarkBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  devPopupWrapper: {
    width: '100%',
    maxWidth: 348,
    alignItems: 'center',
    gap: 14,
  },
  devPopupBottomBar: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  idSocialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 22, 28, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  idSocialBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  devPopupDonePill: {
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: Colors.primary,
  },
  brandIcon: {
    width: 15,
    height: 15,
    resizeMode: 'contain',
  },
});

export default ProfileScreen;
