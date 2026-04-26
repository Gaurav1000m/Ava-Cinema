export type RootStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  Verification: { email: string; type: 'signup' | 'reset' };
  ResetPassword: { email: string; code: string };
  AuthCompletion: { type: 'signup' | 'reset' };
  MainTabs: undefined;
  SearchEmpty: undefined;
  MovieDetail: {
    movie: {
      id: number;
      title: string;
      year: string;
      duration: string;
      rating: string;
      genre: string;
      type?: string;
      badge?: string;
      badgeColor?: string;
      synopsis?: string;
      posterPath?: string | null;
      backdropPath?: string | null;
      image?: any;
    };
  };
  Search: undefined;
  ActorProfile: { actorId: number; actorName?: string; actorImage?: string };
  Genre: undefined;
  Wishlist: undefined;
  Spotlight: undefined;
  Trailer: { movieId?: number; movie?: any };
  WatchMovie: { movieId: number; movie?: any };
  MostPopular: { genre?: string; genreId?: number };
  Notifications: undefined;
};
