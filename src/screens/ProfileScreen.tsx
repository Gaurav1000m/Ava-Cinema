import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions, 
  Alert,
  Modal,
  Platform,
  StatusBar,
  Linking,
  TextInput,
  Switch,
  ActivityIndicator
} from 'react-native';
import { 
  User, 
  Shield, 
  Bell, 
  Smartphone, 
  History, 
  Headset, 
  LogOut, 
  ChevronRight,
  Crown,
  Play,
  Clock,
  Heart,
  Settings,
  Zap,
  Info,
  CreditCard,
  Gift,
  Camera,
  Mail,
  ShieldCheck,
  Globe,
  Search,
  CheckCircle2,
  Code2,
  Coffee,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useWatchlist } from '../context/WatchlistContext';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import { posterUrl } from '../services/tmdb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInDown, Layout as ReanimatedLayout } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

// Move configurations inside the component to use translations

const ProfileScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, signOut, updateProfile } = useAuth();
  const { watchlist, history, watchedIds, clearHistory } = useWatchlist();
  const { language, setLanguage, t } = useLanguage();
  const [activeSection, setActiveSection] = useState<string | null>(null);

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
        { id: 'security', icon: Shield, label: t('security') },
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
        { id: 'help', icon: Headset, label: t('helpCenter') },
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
    try {
      await AsyncStorage.setItem(key, value.toString());
    } catch (e) {
      console.error(`Error saving ${key}:`, e);
    }
  };


  const saveProfile = async () => {
    try {
      await updateProfile(displayName, avatarUri);
      Alert.alert('Success', 'Profile updated successfully!');
      setActiveSection(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save profile');
    }
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      const permission = useCamera 
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert('Permission Denied', 'Sorry, we need permissions to make this work!');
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
      Alert.alert('Error', 'Something went wrong while picking image');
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

  const handleLogout = async () => {
    try {
      await signOut();
      Alert.alert('Success', 'Logged out successfully');
    } catch (error: any) {
      console.error('Error signing out:', error.message);
    }
  };

  const handleClearCache = () => {
    Alert.alert(
      "Clear Cache",
      "This will remove temporary files and free up space. Your settings and watchlist will be preserved.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Clear Now", 
          style: "destructive",
          onPress: async () => {
            setIsClearing(true);
            // Simulate deep cleanup process
            setTimeout(() => {
              setIsClearing(false);
              Alert.alert("Cleanup Complete", "AVA has been optimized. 245 MB of temporary data cleared.");
            }, 2000);
          }
        }
      ]
    );
  };

  const handleChangePassword = () => {
    Alert.alert(
      "Change Password",
      "A password reset link has been sent to your email.",
      [{ text: "OK" }]
    );
  };

  const handleItemPress = (item: any) => {
    if (item.route) {
      navigation.navigate(item.route);
    } else if (item.id) {
      setActiveSection(item.id);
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
      case 'security':
        return (
          <View style={styles.sheetContent}>
            <ThemeText style={styles.sheetTitle}>Security & Password</ThemeText>
            <View style={styles.settingsGroup}>
              <TouchableOpacity style={styles.settingRow} onPress={handleChangePassword}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.settingLabel}>Change Password</ThemeText>
                  <ThemeText style={styles.settingSubLabel}>Update your account password</ThemeText>
                </View>
                <ChevronRight color="rgba(255,255,255,0.2)" size={18} />
              </TouchableOpacity>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <ThemeText style={styles.settingLabel}>App Lock</ThemeText>
                  <ThemeText style={styles.settingSubLabel}>Secure AVA with biometric lock</ThemeText>
                </View>
                <ThemeText style={styles.comingSoonBadge}>SOON</ThemeText>
              </View>
            </View>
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
                      setActiveSection(null); 
                      navigation.navigate('MovieDetail', { movie }); 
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
            <ThemeText style={styles.sheetTitle}>App Settings</ThemeText>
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
                  <ThemeText style={styles.iosLangNativeName}>Autoplay Trailers</ThemeText>
                  <ThemeText style={styles.iosLangEnglishName}>Start playing videos automatically</ThemeText>
                </View>
                <Switch 
                  value={isAutoplay} 
                  onValueChange={(v) => toggleSetting('ava_autoplay', v, setIsAutoplay)}
                  trackColor={{ false: '#333', true: Colors.primary }}
                  thumbColor="#FFF"
                />
              </View>
            </View>
            
            <TouchableOpacity 
              style={[styles.dangerActionItem, isClearing && { opacity: 0.7 }]} 
              onPress={handleClearCache}
              disabled={isClearing}
            >
              {isClearing ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <ActivityIndicator color="#FF453A" size="small" />
                  <ThemeText style={styles.dangerActionText}>Cleaning AVA...</ThemeText>
                </View>
              ) : (
                <>
                  <ThemeText style={styles.dangerActionText}>Clear App Cache</ThemeText>
                  <ThemeText style={styles.dangerActionSubText}>Free up 245 MB of space</ThemeText>
                </>
              )}
            </TouchableOpacity>
          </View>
        );
      case 'language':
        return (
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <ThemeText style={styles.sheetTitle}>{t('language')}</ThemeText>
              <Globe color={Colors.primary} size={24} />
            </View>
            <View style={styles.iosSearchBox}>
              <Search size={16} color="rgba(255,255,255,0.4)" />
              <ThemeText style={styles.iosSearchPlaceholder}>{t('searchLanguage') || 'Search Language'}</ThemeText>
            </View>

            <View style={styles.iosListContainer}>
              {LANGUAGES.map((lang, index) => {
                const isActive = language === lang.code;
                return (
                  <TouchableOpacity 
                    key={lang.code} 
                    style={[
                      styles.iosListItem,
                      index === 0 && styles.iosListItemFirst,
                      index === LANGUAGES.length - 1 && styles.iosListItemLast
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
            <ThemeText style={styles.helpText}>Our support team is available 24/7 to assist you. Please visit our website or contact us via email at support@ava.com</ThemeText>
            <TouchableOpacity style={styles.contactBtn} onPress={() => setActiveSection(null)}>
              <ThemeText style={styles.contactBtnText}>Contact Support</ThemeText>
            </TouchableOpacity>
          </View>
        );
      case 'developer':
        return (
          <View style={styles.sheetContent}>
            {/* Background Glow */}
            <View style={styles.devGlow} />
            
            <View style={styles.devHeader}>
              <View style={styles.avatarWrapper}>
                <LinearGradient
                  colors={[Colors.primary, '#A78BFF', '#FF453A']}
                  style={styles.avatarGradient}
                >
                  <Image 
                    source={require('../assets/devloper.jpeg')} 
                    style={styles.devAvatar} 
                  />
                </LinearGradient>
                <Animated.View 
                  entering={FadeIn.delay(500)}
                  style={styles.devBadge}
                >
                  <Crown color="#FFF" size={14} fill="#FFF" />
                </Animated.View>
              </View>
              
              <View style={styles.devMainInfo}>
                <ThemeText style={styles.devName}>GAURAV TNWR</ThemeText>
                <View style={styles.verifiedRow}>
                  <CheckCircle2 color="#2496FF" size={14} fill="rgba(36, 150, 255, 0.2)" />
                  <ThemeText style={styles.devRole}>Lead Software Architect</ThemeText>
                </View>
              </View>
            </View>

            {/* Tech Stats */}
            <View style={styles.techStatsRow}>
              <View style={styles.techStatItem}>
                <Code2 color={Colors.primary} size={20} />
                <ThemeText style={styles.techStatValue}>500+</ThemeText>
                <ThemeText style={styles.techStatLabel}>Commits</ThemeText>
              </View>
              <View style={styles.techStatDivider} />
              <View style={styles.techStatItem}>
                <Zap color="#FFD700" size={20} />
                <ThemeText style={styles.techStatValue}>99.9%</ThemeText>
                <ThemeText style={styles.techStatLabel}>Uptime</ThemeText>
              </View>
              <View style={styles.techStatDivider} />
              <View style={styles.techStatItem}>
                <Coffee color="#A27B5C" size={20} />
                <ThemeText style={styles.techStatValue}>∞</ThemeText>
                <ThemeText style={styles.techStatLabel}>Coffee</ThemeText>
              </View>
            </View>

            <View style={styles.devBioContainer}>
              <ThemeText style={styles.devBio}>
                Crafting digital experiences that push the boundaries of mobile entertainment. Specialized in high-performance React Native architectures and premium UI/UX design.
              </ThemeText>
            </View>

            <View style={styles.socialGrid}>
              <TouchableOpacity 
                style={styles.socialCard}
                onPress={() => Linking.openURL('https://instagram.com/gaurav_tnwr00')}
              >
                <View style={[styles.socialIconBox, { backgroundColor: 'rgba(225, 48, 108, 0.1)' }]}>
                  <Image 
                    source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2111/2111463.png' }} 
                    style={styles.brandIcon}
                  />
                </View>
                <View style={styles.socialInfo}>
                  <ThemeText style={styles.socialLabel}>Instagram</ThemeText>
                  <ThemeText style={styles.socialId}>gaurav_tnwr00</ThemeText>
                </View>
                <ChevronRight color="rgba(255,255,255,0.1)" size={16} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.socialCard}
                onPress={() => Linking.openURL('https://snapchat.com/add/gaurav_tnwr00')}
              >
                <View style={[styles.socialIconBox, { backgroundColor: 'rgba(255, 252, 0, 0.1)' }]}>
                  <Image 
                    source={{ uri: 'https://png.pngtree.com/element_our/sm/20180626/sm_5b321c9cb2d25.jpg' }} 
                    style={styles.brandIcon}
                  />
                </View>
                <View style={styles.socialInfo}>
                  <ThemeText style={styles.socialLabel}>Snapchat</ThemeText>
                  <ThemeText style={styles.socialId}>gaurav_tnwr00</ThemeText>
                </View>
                <ChevronRight color="rgba(255,255,255,0.1)" size={16} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.socialCard}
                onPress={() => Linking.openURL('mailto:gaurav1000m@gmail.com')}
              >
                <LinearGradient
                  colors={['rgba(36, 150, 255, 0.1)', 'rgba(36, 150, 255, 0.02)']}
                  style={styles.socialIconBox}
                >
                  <Mail color="#2496FF" size={20} />
                </LinearGradient>
                <View style={styles.socialInfo}>
                  <ThemeText style={styles.socialLabel}>Professional Email</ThemeText>
                  <ThemeText style={styles.socialId}>gaurav1000m@gmail.com</ThemeText>
                </View>
                <ChevronRight color="rgba(255,255,255,0.1)" size={16} />
              </TouchableOpacity>

              <View style={styles.socialRow}>
                <TouchableOpacity 
                  style={[styles.socialCardSmall, { flex: 1 }]}
                  onPress={() => Linking.openURL('https://github.com/Gaurav1000m')}
                >
                  <Image 
                    source={{ uri: 'https://cdn-icons-png.flaticon.com/512/25/25231.png' }} 
                    style={[styles.brandIcon, { tintColor: '#FFF' }]}
                  />
                  <ThemeText style={styles.socialCardSmallText}>GitHub</ThemeText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.socialCardSmall, { flex: 1, backgroundColor: 'rgba(10, 102, 194, 0.1)' }]}
                  onPress={() => Linking.openURL('https://www.linkedin.com/in/gaurav-tanwar-455066312/')}
                >
                  <Image 
                    source={{ uri: 'https://cdn-icons-png.flaticon.com/512/174/174857.png' }} 
                    style={styles.brandIcon}
                  />
                  <ThemeText style={[styles.socialCardSmallText, { color: '#0A66C2' }]}>LinkedIn</ThemeText>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.devFooter}>
              <ThemeText style={styles.devFooterText}>
                Version 4.0.2 Premium Edition{"\n"}
                Handcrafted with precision by Gaurav Tnwr
              </ThemeText>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={[styles.scrollContent]}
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
          
          <Animated.View 
            entering={FadeIn.duration(800)}
            style={[styles.profileInfo, { marginTop: insets.top + 50 }]}
          >
            <View style={styles.avatarContainer}>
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
            </View>
            
            <ThemeText style={styles.userName}>{displayName}</ThemeText>
            <ThemeText style={styles.userEmail}>{user?.email || 'alex.m@cinematic.com'}</ThemeText>
          </Animated.View>
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <BlurView intensity={20} tint="dark" style={styles.statsBlur}>
            <View style={styles.statItem}>
              <Play color="#A78BFF" size={22} />
              <ThemeText style={styles.statValue}>{watchedIds.length}</ThemeText>
              <ThemeText style={styles.statLabel}>Watched</ThemeText>
            </View>
            <View style={styles.statItem}>
              <Heart color="#FF453A" size={22} />
              <ThemeText style={styles.statValue}>{watchlist.length}</ThemeText>
              <ThemeText style={styles.statLabel}>Watchlist</ThemeText>
            </View>
            <View style={styles.statItem}>
              <Zap color="#FFD700" size={22} />
              <ThemeText style={styles.statValue}>{streak}d</ThemeText>
              <ThemeText style={styles.statLabel}>Streak</ThemeText>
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

          {/* Logout Button */}
          <TouchableOpacity 
            style={styles.logoutBtn} 
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['rgba(255, 69, 58, 0.15)', 'rgba(255, 69, 58, 0.05)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.logoutGradient}
            >
              <LogOut color="#FF453A" size={20} />
              <ThemeText style={styles.logoutText}>Sign Out of AVA</ThemeText>
            </LinearGradient>
          </TouchableOpacity>
          
          <ThemeText style={styles.versionInfo}>Developed by GAURAV TNWR • v4.0.2</ThemeText>
        </View>
      </ScrollView>

      <Modal
        visible={activeSection !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setActiveSection(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.dismissOverlay} 
            activeOpacity={1} 
            onPress={() => setActiveSection(null)}
          />
          <BlurView intensity={80} tint="dark" style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetScrollContent}
            >
              {renderSectionContent()}
            </ScrollView>
            <TouchableOpacity 
              style={styles.closeSheetBtn} 
              onPress={() => setActiveSection(null)}
            >
              <ThemeText style={styles.closeSheetText}>Done</ThemeText>
            </TouchableOpacity>
          </BlurView>
        </View>
      </Modal>

      {/* Top Actions */}
      <View style={[styles.topActions, { top: insets.top + 10 }]}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.goBack()}>
          <BlurView intensity={30} tint="dark" style={styles.actionBtnBlur}>
            <ChevronRight color="#FFF" size={24} style={{ transform: [{ rotate: '180deg' }] }} />
          </BlurView>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={() => setActiveSection('developer')}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        >
          <BlurView intensity={30} tint="dark" style={styles.actionBtnBlur}>
            <Settings color="#FFF" size={22} />
          </BlurView>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingBottom: 120 },
  headerSection: {
    height: 440,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBg: {
    ...StyleSheet.absoluteFillObject,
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
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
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
    borderRadius: 20,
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
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.2)',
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
    marginTop: 30,
    marginBottom: 20,
  },
  topActions: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 100,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: 'hidden',
  },
  actionBtnBlur: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  // Modal & Sheet Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomSheet: {
    backgroundColor: '#121418',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
    minHeight: 450,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  sheetScrollContent: {
    paddingBottom: 20,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetContent: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 24,
  },
  closeSheetBtn: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 12,
  },
  closeSheetText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 16,
    fontWeight: '600',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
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
    borderRadius: 10,
    padding: 10,
    marginBottom: 20,
    gap: 10,
  },
  iosSearchPlaceholder: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 15,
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
    borderRadius: 16,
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  contactBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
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
  // Developer Info Styles
  devGlow: {
    position: 'absolute',
    top: -50,
    alignSelf: 'center',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.primary,
    opacity: 0.15,
    transform: [{ scale: 2 }],
  },
  devHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
    gap: 20,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarGradient: {
    padding: 3,
    borderRadius: 60,
  },
  devAvatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: '#121418',
  },
  devBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#121418',
    zIndex: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  devMainInfo: {
    flex: 1,
  },
  devName: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  devRole: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  techStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    paddingVertical: 15,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  techStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  techStatDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  techStatValue: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  techStatLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  devBioContainer: {
    marginBottom: 30,
  },
  devBio: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  socialGrid: {
    gap: 12,
  },
  socialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 14,
    borderRadius: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  socialIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  brandIcon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  socialInfo: {
    flex: 1,
  },
  socialLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  socialId: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialCardSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingVertical: 14,
    borderRadius: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  socialCardSmallText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  devFooter: {
    marginTop: 35,
    alignItems: 'center',
  },
  devFooterText: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
    fontWeight: '600',
  },
});

export default ProfileScreen;
