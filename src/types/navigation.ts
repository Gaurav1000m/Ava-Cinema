export type MediaKind = 'movie';

export type MovieNavPayload = {
  id: number;
  title: string;
  year: string;
  duration: string;
  rating: string;
  genre: string;
  type?: string;
  mediaType?: MediaKind;
  imdbId?: string;
  hdplay4uUrl?: string;
  badge?: string;
  badgeColor?: string;
  synopsis?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  image?: any;
};

export type RootStackParamList = {
  MainTabs: undefined;
  LiveTV: undefined;
  LiveTvPlayer: {
    channel: any;
    channels?: any[];
  };
  SearchEmpty: undefined;
  MovieDetail: {
    movie: MovieNavPayload;
  };
  Search: undefined;
  ActorProfile: { actorId: number; actorName?: string; actorImage?: string };
  Genre: undefined;
  Wishlist: undefined;
  Spotlight: undefined;
  Trailer: { movieId?: number; mediaType?: MediaKind; movie?: any };
  WatchMovie: {
    movieId: number;
    imdbId?: string;
    mediaType?: MediaKind;
    hdplay4uUrl?: string;
    movie?: any;
  };
  MostPopular: {
    genre?: string;
    genreId?: number;
    hdplay4uCategory?: 'home' | 'latest' | 'movies';
    hdplay4uFilter?: { kind: 'industry' | 'lang' | 'genre'; slug: string; name: string };
  };
  Notifications: undefined;
  DnsGuide: undefined;
};
