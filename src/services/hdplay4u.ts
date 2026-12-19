export const HDPLAY4U_API_BASE = 'https://hdplay4u-api.onrender.com/api';

export interface HDPlay4uItem {
  id?: number;
  title: string;
  link: string;
  image: string | null;
  backdrop?: string | null;
  type: 'movie' | 'series' | string;
  release_year?: string | null;
  age_rating?: string | null;
  season_tag?: string | null;
  subtitle?: string | null;
  languages?: string[];
  genres?: string[];
  quality?: string | null;
  runtime?: string | null;
  runtime_minutes?: number | null;
  imdb_id?: string | null;
  tmdb_id?: number | null;
  overview?: string | null;
  rating?: string | number | null;
  vote_count?: number | null;
  source?: string;
}

export interface HDPlay4uFilterItem {
  name: string;
  slug: string;
  count?: number | null;
  param?: string;
  url?: string;
}

export interface HDPlay4uPagination {
  current_page: number;
  total_pages: number;
  has_prev?: boolean;
  prev_page?: number | null;
  has_next?: boolean;
  next_page?: number | null;
}

export interface HDPlay4uCatalogResponse {
  source: string;
  url: string;
  total_sections?: number;
  total?: number;
  pagination?: HDPlay4uPagination;
  categories?: HDPlay4uFilterItem[];
  industries?: HDPlay4uFilterItem[];
  languages?: HDPlay4uFilterItem[];
  genres?: HDPlay4uFilterItem[];
  sections?: Array<{
    title?: string;
    row_count_text?: string;
    items: HDPlay4uItem[];
  }>;
}

export interface HDPlay4uSearchResponse {
  source: string;
  query: string;
  total: number;
  pagination?: HDPlay4uPagination;
  results: HDPlay4uItem[];
}

export interface HDPlay4uCastMember {
  name: string;
  character?: string;
  profile_url?: string | null;
}

export interface HDPlay4uDetailsResponse {
  source: string;
  url: string;
  title: string;
  type: 'movie' | 'series' | string;
  imdb_id?: string | null;
  tmdb_id?: number | null;
  release_date?: string | null;
  release_year?: string | null;
  runtime_minutes?: number | null;
  duration?: string | null;
  quality?: string | null;
  qualities?: string[];
  rating?: string | number | null;
  user_score_percent?: number | null;
  vote_count?: number | null;
  popularity?: number | null;
  age_rating?: string | null;
  content_rating?: string | null;
  tagline?: string | null;
  synopsis?: string | null;
  poster?: string | null;
  backdrop?: string | null;
  trailer_url?: string | null;
  genres?: string[];
  languages?: string[];
  industry?: { id?: number; slug: string; name: string } | null;
  status?: string | null;
  cast?: HDPlay4uCastMember[];
  directors?: string[];
  keywords?: string[];
}

export interface HDPlay4uStreamSource {
  server: string;
  language?: string;
  languages?: string[];
  quality?: string;
  qualities?: string[];
  link: string;
  type: string;
  is_bypassed?: boolean;
}

export interface HDPlay4uStreamsResponse {
  source: string;
  url: string;
  title: string;
  thumbnail_image?: string | null;
  embed_url?: string | null;
  embed_player?: {
    url?: string;
    iframe?: string;
  };
  metadata?: HDPlay4uDetailsResponse;
  subtitles?: any[];
  streams?: HDPlay4uStreamSource[];
}

export interface HDPlay4uCatalogParams {
  cat?: string;
  type?: 'movie' | 'series' | string;
  industry?: string;
  genre?: string;
  lang?: string;
  page?: number;
}

const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL = 5 * 60 * 1000;

export const getHDPlayCacheStats = () => {
  let bytes = 0;
  cache.forEach((v, k) => {
    bytes += k.length * 2 + JSON.stringify(v.data ?? '').length * 2;
  });
  return { count: cache.size, bytes };
};

export const clearHDPlayCache = () => {
  cache.clear();
};

function buildQueryUrl(base: string, path: string, params: Record<string, string | number | undefined> = {}): string {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  );
  if (entries.length === 0) {
    return `${base}${path}`;
  }
  const qs = entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `${base}${path}?${qs}`;
}

async function fetchHDPlayJson<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const cacheKey = buildQueryUrl(HDPLAY4U_API_BASE, path, params);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() < cached.expiry) {
    return cached.data as T;
  }

  const res = await fetch(cacheKey, {
    headers: { Accept: 'application/json' },
  });

  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`HDPlay4u invalid JSON response (HTTP ${res.status})`);
  }

  if (!res.ok) {
    throw new Error(data?.error || `HDPlay4u API error (${res.status})`);
  }

  cache.set(cacheKey, { data, expiry: Date.now() + CACHE_TTL });
  return data as T;
}

export const fetchHDPlayHome = (params: HDPlay4uCatalogParams = {}) =>
  fetchHDPlayJson<HDPlay4uCatalogResponse>('/home', params as Record<string, string | number | undefined>);

export const fetchHDPlayLatest = (params: Omit<HDPlay4uCatalogParams, 'cat'> = {}) =>
  fetchHDPlayJson<HDPlay4uCatalogResponse>('/latest', params as Record<string, string | number | undefined>);

export const fetchHDPlayMovies = (params: Omit<HDPlay4uCatalogParams, 'type'> = {}) =>
  fetchHDPlayJson<HDPlay4uCatalogResponse>('/movies', params as Record<string, string | number | undefined>);

export const fetchHDPlaySeries = (params: Omit<HDPlay4uCatalogParams, 'type'> = {}) =>
  fetchHDPlayJson<HDPlay4uCatalogResponse>('/series', params as Record<string, string | number | undefined>);

export const fetchHDPlayFilters = () =>
  fetchHDPlayJson<Pick<HDPlay4uCatalogResponse, 'categories' | 'industries' | 'languages' | 'genres'>>('/filters');

export const searchHDPlay = (q: string, params: Omit<HDPlay4uCatalogParams, 'cat'> = {}) =>
  fetchHDPlayJson<HDPlay4uSearchResponse>('/search', { q, ...params } as Record<string, string | number | undefined>);

export const fetchHDPlayDetails = (url: string) =>
  fetchHDPlayJson<HDPlay4uDetailsResponse>('/details', { url });

export const fetchHDPlayStreams = (url: string) =>
  fetchHDPlayJson<HDPlay4uStreamsResponse>('/streams', { url });

export const buildHDPlayUrl = (imdbId: string): string => {
  return `https://hdplay4u.tv/watch/${imdbId}`;
};

export async function resolveHDPlayStreams(options: {
  hdplay4uUrl?: string | null;
  imdbId?: string | null;
  tmdbId?: number | null;
  title?: string | null;
  mediaType?: string | null;
}): Promise<HDPlay4uStreamsResponse | null> {
  const candidateUrls: string[] = [];

  if (options.hdplay4uUrl) {
    candidateUrls.push(options.hdplay4uUrl);
  }
  if (options.imdbId) {
    const primaryUrl = buildHDPlayUrl(options.imdbId);
    if (!candidateUrls.includes(primaryUrl)) {
      candidateUrls.push(primaryUrl);
    }
  }

  for (const url of candidateUrls) {
    try {
      const streamData = await fetchHDPlayStreams(url);
      if (streamData?.embed_url || streamData?.embed_player?.url || streamData?.streams?.length) {
        return streamData;
      }
    } catch {
      // Fall through to next candidate or title search
    }
  }

  if (options.title) {
    try {
      const searchRes = await searchHDPlay(options.title);
      const results = (searchRes?.results || []).filter(
        (r) => r.type !== 'series' && !r.link?.includes('/series/')
      );
      const match =
        results.find((r) => options.imdbId && r.imdb_id === options.imdbId) ||
        results.find((r) => options.tmdbId && Number(r.tmdb_id) === Number(options.tmdbId)) ||
        results.find((r) => r.title.toLowerCase().includes(options.title!.toLowerCase())) ||
        results[0];

      if (match?.link) {
        const streamData = await fetchHDPlayStreams(match.link);
        if (streamData?.embed_url || streamData?.embed_player?.url || streamData?.streams?.length) {
          return streamData;
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export const hdplayItemToNavMovie = (item: HDPlay4uItem) => {
  const rawRating = item.rating ? parseFloat(String(item.rating)) : 0;
  const starRating = rawRating > 5 ? (rawRating / 2).toFixed(1) : rawRating > 0 ? rawRating.toFixed(1) : 'N/A';

  return {
    id: item.tmdb_id || item.id || Math.abs(hashString(item.link || item.title)),
    title: item.title,
    year: item.release_year || 'N/A',
    duration: item.runtime || (item.runtime_minutes ? `${item.runtime_minutes}m` : 'N/A'),
    rating: starRating,
    genre: item.genres?.[0] || 'Movie',
    type: 'Movie',
    mediaType: 'movie' as const,
    imdbId: item.imdb_id || undefined,
    hdplay4uUrl: item.link,
    badge: item.quality || undefined,
    synopsis: item.overview || undefined,
    posterPath: item.image || null,
    backdropPath: item.backdrop || item.image || null,
  };
};

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash || 1;
}
