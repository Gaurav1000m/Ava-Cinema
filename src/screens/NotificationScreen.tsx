import React from 'react';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  Platform 
} from 'react-native';
import ThemeText from '../components/ThemeText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  ChevronLeft, 
  Bell, 
  Trash2, 
  CheckCircle2, 
  Info, 
  AlertCircle,
  Clock,
  Play,
  Users
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeOutRight } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const NOTIFICATIONS = [
  {
    id: 1,
    title: 'New Release: Dune Part Two',
    message: 'The epic saga continues. Watch the official trailer now!',
    time: '2 hours ago',
    type: 'release',
    icon: Play,
    isNew: true,
  },
  {
    id: 2,
    title: 'Spotlight Update',
    message: 'New trending titles added to your Spotlight feed.',
    time: '5 hours ago',
    type: 'success',
    icon: Play,
    isNew: true,
  },
  {
    id: 3,
    title: 'Subscription Renewed',
    message: 'Your Cinematic Pro plan has been successfully renewed.',
    time: 'Yesterday',
    type: 'billing',
    icon: Info,
    isNew: false,
  },
  {
    id: 4,
    title: 'Community Invite',
    message: 'Your friend invited you to a Watch Party for "The Batman".',
    time: '2 days ago',
    type: 'alert',
    icon: Users,
    isNew: false,
  },
];

const NotificationScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#000000', '#000000']}
        style={StyleSheet.absoluteFill}
      />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BlurView intensity={20} tint="dark" style={styles.circleBtn}>
            <ChevronLeft color="#FFF" size={24} />
          </BlurView>
        </TouchableOpacity>
        
        <View style={styles.titleContainer}>
           <ThemeText style={styles.title}>Notifications</ThemeText>
           <ThemeText style={styles.subtitle}>Stay updated with Nexus</ThemeText>
        </View>

        <TouchableOpacity style={styles.clearBtn}>
           <Trash2 color="rgba(255,255,255,0.4)" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {NOTIFICATIONS.map((notif, index) => {
          const Icon = notif.icon;
          return (
            <Animated.View 
              key={notif.id}
              entering={FadeInDown.delay(index * 100)}
              exiting={FadeOutRight}
              style={styles.notifWrapper}
            >
              <BlurView intensity={10} tint="dark" style={styles.notifCard}>
                <View style={[
                  styles.iconContainer, 
                  notif.type === 'release' && styles.releaseIcon,
                  notif.type === 'success' && styles.successIcon,
                  notif.type === 'alert' && styles.alertIcon,
                ]}>
                  <Icon 
                    color={
                      notif.type === 'release' ? '#A78BFF' : 
                      notif.type === 'success' ? '#34C759' : 
                      notif.type === 'alert' ? '#FF3B30' : '#FFF'
                    } 
                    size={22} 
                  />
                </View>
                
                <View style={styles.contentContainer}>
                  <View style={styles.notifHeader}>
                    <ThemeText style={styles.notifTitle}>{notif.title}</ThemeText>
                    {notif.isNew && <View style={styles.dot} />}
                  </View>
                  <ThemeText style={styles.notifMessage} numberOfLines={2}>
                    {notif.message}
                  </ThemeText>
                  <View style={styles.timeRow}>
                    <Clock color="rgba(255,255,255,0.3)" size={12} />
                    <ThemeText style={styles.timeText}>{notif.time}</ThemeText>
                  </View>
                </View>
              </BlurView>
            </Animated.View>
          );
        })}
        
        <View style={styles.emptyState}>
           <ThemeText style={styles.emptyText}>You're all caught up!</ThemeText>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 15,
    backgroundColor: '#000000',
  },
  backBtn: {},
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  titleContainer: { flex: 1 },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '600',
  },
  clearBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 100,
  },
  notifWrapper: {
    marginBottom: 16,
  },
  notifCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  releaseIcon: { backgroundColor: 'rgba(167, 139, 255, 0.1)' },
  successIcon: { backgroundColor: 'rgba(52, 199, 89, 0.1)' },
  alertIcon: { backgroundColor: 'rgba(255, 59, 48, 0.1)' },
  contentContainer: {
    flex: 1,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notifTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#A78BFF',
  },
  notifMessage: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
    opacity: 0.3,
  },
  emptyText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default NotificationScreen;
