const OMDB_API_KEY = process.env.EXPO_PUBLIC_OMDB_API || 'trilogy';
const OMDB_BASE_URL = 'https://www.omdbapi.com';

export interface OMDbRating {
  Source: string;
  Value: string;
}

export interface OMDbMovie {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings?: OMDbRating[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  imdbID: string;
  Type: string;
  BoxOffice?: string;
  totalSeasons?: string;
  Response: string;
  Error?: string;
}

export interface OMDbSearchItem {
  Title: string;
  Year: string;
  imdbID: string;
  Type: string;
  Poster: string;
}

const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL = 10 * 60 * 1000;

export const getOmdbCacheStats = () => {
  let bytes = 0;
  cache.forEach((v, k) => {
    bytes += k.length * 2 + JSON.stringify(v.data ?? '').length * 2;
  });
  return { count: cache.size, bytes };
};

export const clearOmdbCache = () => {
  cache.clear();
};

async function fetchOMDb<T>(params: Record<string, string | number | undefined>): Promise<T | null> {
  const allParams: Record<string, string | number | undefined> = {
    apikey: OMDB_API_KEY,
    ...params,
  };
  const qs = Object.entries(allParams)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');

  const key = `${OMDB_BASE_URL}/?${qs}`;
  const cached = cache.get(key);
  if (cached && Date.now() < cached.expiry) {
    return cached.data as T;
  }

  try {
    const res = await fetch(key, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.Response === 'False') return null;
    cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
    return data as T;
  } catch {
    return null;
  }
}

export const fetchOMDbByImdbId = (imdbId: string): Promise<OMDbMovie | null> => {
  if (!imdbId) return Promise.resolve(null);
  return fetchOMDb<OMDbMovie>({ i: imdbId, plot: 'full' });
};

export const fetchOMDbByTitle = (
  title: string,
  year?: string,
  type?: 'movie' | 'series'
): Promise<OMDbMovie | null> => {
  if (!title) return Promise.resolve(null);
  return fetchOMDb<OMDbMovie>({
    t: title,
    y: year && year !== 'N/A' ? year : undefined,
    type,
    plot: 'full',
  });
};

export const searchOMDb = async (query: string, page = 1): Promise<OMDbSearchItem[]> => {
  if (!query.trim()) return [];
  const res = await fetchOMDb<{ Search?: OMDbSearchItem[]; Response: string }>({
    s: query.trim(),
    page,
  });
  return res?.Search || [];
};
