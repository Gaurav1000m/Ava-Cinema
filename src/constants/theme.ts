import { Platform } from 'react-native';

export const Colors = {
  bg: '#000000', // iOS Pure Black for OLED
  surface: '#1C1C1E', // iOS Dark Surface
  card: '#1C1C1E',
  border: '#38383A',
  primary: '#007AFF', // iOS System Blue
  accent: '#0A84FF',
  danger: '#FF453A', // iOS System Red
  success: '#32D74B', // iOS System Green
  free: '#64D2FF',
  textPrimary: '#FFFFFF',
  textSecondary: '#EBEBF5', // iOS Secondary Label
  textMuted: '#8E8E93', // iOS Tertiary Label
  star: '#FFD60A', // iOS System Yellow
};

export const Radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 20,
  full: 999,
};

export const Font = {
  regular: Platform.OS === 'ios' ? 'System' : 'Inter_400Regular',
  bold: Platform.OS === 'ios' ? 'System' : 'Inter_700Bold',
};

export const MOVIES = [
  {
    id: '1',
    title: 'Spider-Man No Way..',
    year: '2021',
    duration: '148 Minutes',
    rating: '4.5',
    badge: 'Premium',
    badgeColor: '#FF8C00',
    genre: 'Action',
    type: 'Movie',
    image: { uri: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=500&auto=format&fit=crop' },
    synopsis:
      "For the first time in the cinematic history of Spider-Man, our friendly neighborhood hero's identity is revealed, bringing his Super Hero responsibilities into conflict with his normal life.",
  },
  {
    id: '2',
    title: 'Riverdale',
    year: '2021',
    duration: '148 Minutes',
    rating: '4.5',
    badge: 'Free',
    badgeColor: '#00BFFF',
    genre: 'Action',
    type: 'Series',
    image: { uri: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?q=80&w=500&auto=format&fit=crop' },
    synopsis:
      'While navigating the complexities of romance, school and family, Archie and his gang face a string of mysterious events in their small town.',
  },
  {
    id: '3',
    title: 'Life of PI',
    year: '2021',
    duration: '148 Minutes',
    rating: '4.5',
    badge: 'Premium',
    badgeColor: '#FF8C00',
    genre: 'Action',
    type: 'Movie',
    image: { uri: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=500&auto=format&fit=crop' },
    synopsis:
      'A young man who survives a disaster at sea is hurtled into an epic journey of adventure and discovery. While adrift, he forms an unexpected connection with another survivor.',
  },
  {
    id: '4',
    title: 'Movie Dotcase',
    year: '2021',
    duration: '148 Minutes',
    rating: '4.2',
    badge: 'Premium',
    badgeColor: '#FF8C00',
    genre: 'Comedy',
    type: 'Movie',
    image: { uri: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=500&auto=format&fit=crop' },
    synopsis: 'An epic comedy journey through a world of entertainment.',
  },
  {
    id: '5',
    title: 'The Jungle Waiting',
    year: '2022',
    duration: '132 Minutes',
    rating: '4.0',
    badge: 'Free',
    badgeColor: '#00BFFF',
    genre: 'Action',
    type: 'Movie',
    image: { uri: 'https://images.unsplash.com/photo-1511593358241-7eea1f3c84e5?q=80&w=500&auto=format&fit=crop' },
    synopsis: 'A survival story set deep in the Amazon.',
  },
];

export type Movie = typeof MOVIES[0];
