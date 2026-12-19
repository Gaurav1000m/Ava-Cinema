import {
  TMDBMovie,
  TMDBMovieDetail,
  TMDBCredits,
  TMDBVideo,
  TMDBGenre,
  TMDBPerson,
  TMDBPagedResponse,
} from '../types/tmdb';
import { sanitizeInput, isSafeInput } from '../utils/security';

// ─── Config ──────────────────────────────────────────────────────────────────
const API_KEY = process.env.EXPO_PUBLIC_TMDB_API || '05a1c6247adeeb5005de9baa8b8604e3';
const BASE_URL = 'https://api.tmdb.org/3';
export const IMG_BASE  = 'https://image.tmdb.org/t/p/w500';
export const IMG_MEDIUM = 'https://image.tmdb.org/t/p/w780';
export const IMG_LARGE = 'https://image.tmdb.org/t/p/w1280';
export const IMG_ORIGINAL = 'https://image.tmdb.org/t/p/original';
export const AVATAR_BASE = 'https://image.tmdb.org/t/p/w185';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const buildUrl = (path: string, params: Record<string, string | number> = {}): string => {
  const query = new URLSearchParams({
    api_key: API_KEY,
    language: 'en-US',
    ...Object.fromEntries(
      Object.entries(params).map(([k, v]) => [
        k, 
        typeof v === 'string' ? sanitizeInput(v) : String(v)
      ])
    ),
  });
  return `${BASE_URL}${path}?${query.toString()}`;
};

const validateResponse = (data: any) => {
  if (!data) throw new Error('Empty response from server');
  // Basic check for common TMDB structures
  if (data.success === false) {
    throw new Error(data.status_message || 'TMDB API Error');
  }
};

// ─── Caching ─────────────────────────────────────────────────────────────────
const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const getTmdbCacheStats = () => {
  let bytes = 0;
  cache.forEach((v, k) => {
    bytes += k.length * 2 + JSON.stringify(v.data ?? '').length * 2;
  });
  return { count: cache.size, bytes };
};

export const clearTmdbCache = () => {
  cache.clear();
};

const get = async <T>(path: string, params: Record<string, string | number> = {}): Promise<T> => {
  // Security: Check if query params are safe
  const unsafeParam = Object.values(params).find(v => typeof v === 'string' && !isSafeInput(v));
  if (unsafeParam) {
    throw new Error('Security Error: Malicious input detected');
  }

  const url = buildUrl(path, params);
  const now = Date.now();

  // Check cache
  const cached = cache.get(url);
  if (cached && now < cached.expiry) {
    return cached.data as T;
  }

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status} ${response.statusText} — ${url}`);
  }
  
  const data = await response.json();
  
  // Validation
  validateResponse(data);
  
  // Save to cache
  cache.set(url, { data, expiry: now + CACHE_DURATION });
  
  return data as T;
};

export const posterUrl = (path: string | null | undefined, size: 'w500' | 'w780' | 'w1280' | 'original' = 'w500'): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  let base = IMG_BASE;
  if (size === 'w780') base = IMG_MEDIUM;
  else if (size === 'w1280') base = IMG_LARGE;
  else if (size === 'original') base = IMG_ORIGINAL;
  return `${base}${path}`;
};

export const backdropUrl = (path: string | null | undefined): string => {
  if (!path) return 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1280&q=80';
  return posterUrl(path, 'w1280');
};

export const avatarUrl = (path: string | null | undefined): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${AVATAR_BASE}${path}`;
};

export const releaseYear = (release_date?: string): string => {
  if (!release_date || typeof release_date !== 'string') return 'N/A';
  return release_date.split('-')[0];
};

export const formatRuntime = (minutes: number): string => {
  if (!minutes) return 'N/A';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m} Min`;
};

export const formatRating = (vote: number): string => {
  return (vote / 2).toFixed(1);
};

// ─── Movie Endpoints ──────────────────────────────────────────────────────────

export const fetchTrending = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/trending/movie/week', { page, language });

export const fetchPopular = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/movie/popular', { page, language });

export const fetchTopRated = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/movie/top_rated', { page, language });

export const fetchUpcoming = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/movie/upcoming', { page, language });

export const fetchNowPlaying = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/movie/now_playing', { page, language });

// ─── TV Endpoints ─────────────────────────────────────────────────────────────
export const fetchPopularTv = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<any>> =>
  get('/tv/popular', { page, language });

export const fetchTopRatedTv = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<any>> =>
  get('/tv/top_rated', { page, language });

export const fetchMovieDetail = (id: number, language = 'en-US'): Promise<TMDBMovieDetail> =>
  get(`/movie/${id}`, { language });

export const fetchMovieExternalIds = (id: number): Promise<{ id: number; imdb_id?: string | null }> =>
  get(`/movie/${id}/external_ids`);

export const fetchTvDetail = async (id: number, language = 'en-US'): Promise<any> => {
  const data: any = await get(`/tv/${id}`, { language });
  return {
    ...data,
    title: data.name || data.title,
    release_date: data.first_air_date || data.release_date,
    runtime: Array.isArray(data.episode_run_time) && data.episode_run_time.length > 0 ? data.episode_run_time[0] : 45,
    media_type: 'tv',
  };
};

export const fetchTvExternalIds = (id: number): Promise<{ id: number; imdb_id?: string | null }> =>
  get(`/tv/${id}/external_ids`);

export const fetchTvCredits = (id: number, language = 'en-US'): Promise<TMDBCredits> =>
  get(`/tv/${id}/credits`, { language });

export const fetchTvVideos = (id: number, language = 'en-US'): Promise<{ id: number; results: TMDBVideo[] }> =>
  get(`/tv/${id}/videos`, { language });

export const fetchTvImages = (id: number): Promise<{ backdrops: TMDBImageItem[]; posters: TMDBImageItem[]; logos?: TMDBImageItem[] }> =>
  get(`/tv/${id}/images`, { include_image_language: 'en,null' });

export const fetchTvSimilar = async (id: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get(`/tv/${id}/similar`, { page, language });
  return {
    ...data,
    results: (data.results || []).map((item: any) => ({
      ...item,
      title: item.name || item.title,
      release_date: item.first_air_date || item.release_date,
      media_type: 'tv',
    })),
  };
};

export const findByImdbId = (imdbId: string, language = 'en-US'): Promise<{ movie_results: TMDBMovie[]; tv_results: any[] }> =>
  get(`/find/${imdbId}`, { external_source: 'imdb_id', language });

export const fetchCredits = (id: number, language = 'en-US'): Promise<TMDBCredits> =>
  get(`/movie/${id}/credits`, { language });

export const fetchVideos = (id: number, language = 'en-US'): Promise<{ id: number; results: TMDBVideo[] }> =>
  get(`/movie/${id}/videos`, { language });

export const fetchSimilar = (id: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get(`/movie/${id}/similar`, { page, language });

export const fetchByGenre = (genreId: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/discover/movie', { with_genres: genreId, sort_by: 'popularity.desc', page, language });

export const fetchBollywood = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/discover/movie', { with_original_language: 'hi', sort_by: 'popularity.desc', page, language });

export const searchMovies = (query: string, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/search/movie', { query, page, language });

export const searchMulti = (query: string, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<any>> =>
  get('/search/multi', { query, page, language });

export const searchPeople = (query: string, language = 'en-US'): Promise<TMDBPagedResponse<TMDBPerson>> =>
  get('/search/person', { query, language });

export const fetchGenres = (language = 'en-US'): Promise<{ genres: TMDBGenre[] }> =>
  get('/genre/movie/list', { language });

export const fetchPopularPeople = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBPerson>> =>
  get('/person/popular', { page, language });

export interface TMDBImageItem {
  file_path: string;
  iso_639_1?: string | null;
  aspect_ratio?: number;
}

export const fetchImages = (id: number): Promise<{ backdrops: TMDBImageItem[]; posters: TMDBImageItem[]; logos?: TMDBImageItem[] }> =>
  get(`/movie/${id}/images`, { include_image_language: 'en,null' });

export const pickMovieLogoUrl = (images?: { logos?: TMDBImageItem[] } | null): string | null => {
  const logos = images?.logos;
  if (!logos || logos.length === 0) return null;
  const preferred =
    logos.find((l) => l.iso_639_1 === 'en') ||
    logos.find((l) => l.iso_639_1 === null) ||
    logos[0];
  return preferred?.file_path ? `https://image.tmdb.org/t/p/w500${preferred.file_path}` : null;
};

export const fetchPersonDetail = (id: number, language = 'en-US'): Promise<any> =>
  get(`/person/${id}`, { language });

export const fetchPersonMovies = (id: number, language = 'en-US'): Promise<{ cast: TMDBMovie[] }> =>
  get(`/person/${id}/movie_credits`, { language });

export const fetchPersonImages = (id: number): Promise<{ profiles: { file_path: string }[] }> =>
  get(`/person/${id}/images`);
