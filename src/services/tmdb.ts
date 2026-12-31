import AsyncStorage from '@react-native-async-storage/async-storage';
import { safeStorageSet } from '../utils/safeStorage';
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
export const IMG_LOW = 'https://image.tmdb.org/t/p/w342';
export const IMG_BASE  = 'https://image.tmdb.org/t/p/w500';

let dataSaverEnabled = false;
AsyncStorage.getItem('ava_data_saver')
  .then((val) => {
    dataSaverEnabled = val === 'true';
  })
  .catch(() => {});

export const setDataSaverMode = (enabled: boolean) => {
  dataSaverEnabled = enabled;
};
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

// ─── Caching (L1 Memory + L2 AsyncStorage SWR + In-Flight Dedup) ─────────────
const cache = new Map<string, { data: any; expiry: number }>();
const inflight = new Map<string, Promise<any>>();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes L1
const PERSISTENT_TTL = 30 * 60 * 1000; // 30 minutes L2
const STORAGE_PREFIX = 'ava_tmdb_v1_';
const MAX_DISK_CACHE_KEYS = 25;
const MAX_DISK_ENTRY_CHARS = 120_000;
const persistedTmdbKeys: string[] = [];

const persistTmdbEntry = (storageKey: string, data: any) => {
  try {
    const serialized = JSON.stringify({ ts: Date.now(), data });
    if (serialized.length > MAX_DISK_ENTRY_CHARS) return;
    const existingIdx = persistedTmdbKeys.indexOf(storageKey);
    if (existingIdx !== -1) persistedTmdbKeys.splice(existingIdx, 1);
    persistedTmdbKeys.push(storageKey);
    while (persistedTmdbKeys.length > MAX_DISK_CACHE_KEYS) {
      const oldest = persistedTmdbKeys.shift();
      if (oldest) AsyncStorage.removeItem(oldest).catch(() => {});
    }
    safeStorageSet(storageKey, serialized, { isCache: true, maxChars: MAX_DISK_ENTRY_CHARS }).catch(() => {});
  } catch {
    // ignore serialization errors
  }
};

export const getTmdbCacheStats = () => {
  let bytes = 0;
  cache.forEach((v, k) => {
    bytes += k.length * 2 + JSON.stringify(v.data ?? '').length * 2;
  });
  return { count: cache.size, bytes };
};

export const clearTmdbCache = () => {
  cache.clear();
  inflight.clear();
};

const fetchNetworkJson = async <T>(url: string): Promise<T> => {
  const urls = [url, url.replace('https://api.tmdb.org/3', 'https://api.themoviedb.org/3')];
  let lastError: any = null;

  for (const targetUrl of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(targetUrl, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) {
        lastError = new Error(`TMDB API error: ${response.status} ${response.statusText}`);
        continue;
      }
      const data = await response.json();
      validateResponse(data);
      return data as T;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }
  throw lastError || new Error('TMDB API request failed');
};

const get = async <T>(path: string, params: Record<string, string | number> = {}): Promise<T> => {
  // Security: Check if query params are safe
  const unsafeParam = Object.values(params).find(v => typeof v === 'string' && !isSafeInput(v));
  if (unsafeParam) {
    throw new Error('Security Error: Malicious input detected');
  }

  const url = buildUrl(path, params);
  const now = Date.now();

  // 1. L1 Memory Cache (instant)
  const memCached = cache.get(url);
  if (memCached && now < memCached.expiry) {
    return memCached.data as T;
  }

  // 2. In-flight deduplication
  const existingFlight = inflight.get(url);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const storageKey = `${STORAGE_PREFIX}${url}`;

  const runFetch = (async () => {
    // 3. L2 Persistent Cache (Stale-While-Revalidate)
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data && parsed?.ts) {
          cache.set(url, { data: parsed.data, expiry: now + CACHE_DURATION });
          if (now - parsed.ts >= PERSISTENT_TTL) {
            // Refresh silently in background
            fetchNetworkJson<T>(url)
              .then((fresh) => {
                cache.set(url, { data: fresh, expiry: Date.now() + CACHE_DURATION });
                persistTmdbEntry(storageKey, fresh);
              })
              .catch(() => {});
          }
          return parsed.data as T;
        }
      }
    } catch {
      // Ignore storage read errors
    }

    // 4. Network fetch with fallback & timeout
    const data = await fetchNetworkJson<T>(url);
    cache.set(url, { data, expiry: Date.now() + CACHE_DURATION });
    persistTmdbEntry(storageKey, data);
    return data;
  })().finally(() => {
    inflight.delete(url);
  });

  inflight.set(url, runFetch);
  return runFetch;
};

export const posterUrl = (path: string | null | undefined, size: 'w500' | 'w780' | 'w1280' | 'original' = 'w500'): string => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  let base = dataSaverEnabled ? IMG_LOW : IMG_BASE;
  if (!dataSaverEnabled) {
    if (size === 'w780') base = IMG_MEDIUM;
    else if (size === 'w1280') base = IMG_LARGE;
    else if (size === 'original') base = IMG_ORIGINAL;
  } else if (size === 'w1280' || size === 'original') {
    base = IMG_BASE;
  }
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

export const fetchTvSeason = (id: number, seasonNumber = 1, language = 'en-US'): Promise<any> =>
  get(`/tv/${id}/season/${seasonNumber}`, { language });

export const fetchTvCredits = (id: number, language = 'en-US'): Promise<TMDBCredits> =>
  get(`/tv/${id}/credits`, { language });

export const fetchTvVideos = (id: number, language = 'en-US'): Promise<{ id: number; results: TMDBVideo[] }> =>
  get(`/tv/${id}/videos`, { language });

export const fetchTvImages = (id: number): Promise<{ backdrops: TMDBImageItem[]; posters: TMDBImageItem[]; logos?: TMDBImageItem[] }> =>
  get(`/tv/${id}/images`, { include_image_language: 'en,hi,ja,ko,null', language: '' });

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

export const fetchRecommendations = async (
  id: number,
  type: 'movie' | 'tv' = 'movie',
  page = 1,
  language = 'en-US'
): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get(`/${type}/${id}/recommendations`, { page, language });
  return {
    ...data,
    results: (data?.results || []).map((item: any) =>
      type === 'tv' ? normalizeTvItem(item) : { ...item, media_type: 'movie' }
    ),
  };
};

export const fetchByGenre = (genreId: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/discover/movie', { with_genres: genreId, sort_by: 'popularity.desc', page, language });

export const fetchBollywood = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/discover/movie', { with_original_language: 'hi', sort_by: 'popularity.desc', page, language });

const normalizeTvItem = (item: any): TMDBMovie => ({
  ...item,
  title: item.title || item.name || 'Untitled',
  release_date: item.release_date || item.first_air_date || '',
  media_type: 'tv',
});

export const fetchTrendingTV = async (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/trending/tv/week', { page, language });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

export const fetchPopularTV = async (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/tv/popular', { page, language });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

export const fetchIndianTV = async (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/discover/tv', {
    with_origin_country: 'IN',
    sort_by: 'popularity.desc',
    page,
    language,
  });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

export const fetchAnimeTV = async (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/discover/tv', {
    with_genres: 16,
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page,
    language,
  });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

export const fetchAnimeMovies = (page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> =>
  get('/discover/movie', {
    with_genres: 16,
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page,
    language,
  });

export const fetchTVByGenre = async (genreId: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/discover/tv', {
    with_genres: genreId,
    sort_by: 'popularity.desc',
    page,
    language,
  });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

export const fetchAnimeByGenre = async (genreId: number, page = 1, language = 'en-US'): Promise<TMDBPagedResponse<TMDBMovie>> => {
  const data: any = await get('/discover/tv', {
    with_genres: `16,${genreId}`,
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page,
    language,
  });
  return {
    ...data,
    results: (data?.results || []).map(normalizeTvItem),
  };
};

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
  get(`/movie/${id}/images`, { include_image_language: 'en,hi,ja,ko,null', language: '' });

export const pickMovieLogoUrl = (images?: { logos?: TMDBImageItem[] } | null): string | null => {
  const logos = images?.logos;
  if (!logos || logos.length === 0) return null;
  // React Native <Image> cannot render .svg; prefer PNG/WebP/JPG raster logos
  const rasterLogos = logos.filter(
    (l) => l?.file_path && !l.file_path.toLowerCase().endsWith('.svg')
  );
  if (rasterLogos.length === 0) return null;
  const preferred =
    rasterLogos.find((l) => l.iso_639_1 === 'en') ||
    rasterLogos.find((l) => l.iso_639_1 === null) ||
    rasterLogos.find((l) => l.iso_639_1 === 'hi') ||
    rasterLogos.find((l) => l.iso_639_1 === 'ja') ||
    rasterLogos[0];
  return preferred?.file_path ? `https://image.tmdb.org/t/p/w500${preferred.file_path}` : null;
};

export const fetchPersonDetail = (id: number, language = 'en-US'): Promise<any> =>
  get(`/person/${id}`, { language });

export const fetchPersonMovies = (id: number, language = 'en-US'): Promise<{ cast: TMDBMovie[] }> =>
  get(`/person/${id}/movie_credits`, { language });

export const fetchPersonImages = (id: number): Promise<{ profiles: { file_path: string }[] }> =>
  get(`/person/${id}/images`);
