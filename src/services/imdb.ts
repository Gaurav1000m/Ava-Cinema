import { Platform } from 'react-native';
import { fetchOMDbByImdbId, fetchOMDbByTitle, OMDbMovie, searchOMDb } from './omdb';

export interface TVMazeShowInfo {
  id: number;
  name: string;
  network?: string;
  status?: string;
  schedule?: { time: string; days: string[] };
  rating?: number | null;
  officialSite?: string | null;
}

export interface IMDbEnrichedData {
  imdbId: string;
  imdbUrl: string;
  title?: string;
  imdbRating?: string;
  imdbVotes?: string;
  rottenTomatoes?: string;
  metascore?: string;
  rated?: string;
  awards?: string;
  boxOffice?: string;
  director?: string;
  writer?: string;
  actors?: string;
  country?: string;
  released?: string;
  totalSeasons?: string;
  omdb?: OMDbMovie | null;
  tvmaze?: TVMazeShowInfo | null;
}

export interface IMDbSuggestionItem {
  id: string;
  title: string;
  year?: string;
  type?: string;
  stars?: string;
  poster?: string | null;
}

const tvmazeCache = new Map<string, TVMazeShowInfo | null>();

export const getImdbCacheStats = () => ({
  count: tvmazeCache.size,
  bytes: tvmazeCache.size * 256,
});

export const clearImdbCache = () => {
  tvmazeCache.clear();
};

export async function fetchTVMazeByImdbId(imdbId: string): Promise<TVMazeShowInfo | null> {
  if (!imdbId) return null;
  if (tvmazeCache.has(imdbId)) {
    return tvmazeCache.get(imdbId) ?? null;
  }

  try {
    const res = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`);
    if (!res.ok) {
      tvmazeCache.set(imdbId, null);
      return null;
    }
    const data = await res.json();
    const info: TVMazeShowInfo = {
      id: data.id,
      name: data.name,
      network: data.network?.name || data.webChannel?.name,
      status: data.status,
      schedule: data.schedule,
      rating: data.rating?.average ?? null,
      officialSite: data.officialSite ?? null,
    };
    tvmazeCache.set(imdbId, info);
    return info;
  } catch {
    tvmazeCache.set(imdbId, null);
    return null;
  }
}

export async function fetchIMDbEnrichedData(options: {
  imdbId?: string | null;
  title?: string | null;
  year?: string | null;
  mediaType?: 'movie' | 'tv' | 'series' | string;
}): Promise<IMDbEnrichedData | null> {
  const isSeries = options.mediaType === 'tv' || options.mediaType === 'series';

  let omdb: OMDbMovie | null = null;
  if (options.imdbId) {
    omdb = await fetchOMDbByImdbId(options.imdbId);
  }
  if (!omdb && options.title) {
    omdb = await fetchOMDbByTitle(
      options.title,
      options.year || undefined,
      isSeries ? 'series' : 'movie'
    );
  }

  const resolvedImdbId = options.imdbId || omdb?.imdbID || '';
  if (!resolvedImdbId && !omdb) {
    return null;
  }

  const tvmaze = isSeries && resolvedImdbId ? await fetchTVMazeByImdbId(resolvedImdbId) : null;
  const rtRating = omdb?.Ratings?.find((r) => r.Source === 'Rotten Tomatoes')?.Value;

  const cleanValue = (val?: string) => (val && val !== 'N/A' ? val : undefined);

  return {
    imdbId: resolvedImdbId,
    imdbUrl: resolvedImdbId ? `https://www.imdb.com/title/${resolvedImdbId}/` : 'https://www.imdb.com',
    title: omdb?.Title,
    imdbRating: cleanValue(omdb?.imdbRating),
    imdbVotes: cleanValue(omdb?.imdbVotes),
    rottenTomatoes: cleanValue(rtRating),
    metascore: cleanValue(omdb?.Metascore),
    rated: cleanValue(omdb?.Rated),
    awards: cleanValue(omdb?.Awards),
    boxOffice: cleanValue(omdb?.BoxOffice),
    director: cleanValue(omdb?.Director),
    writer: cleanValue(omdb?.Writer),
    actors: cleanValue(omdb?.Actors),
    country: cleanValue(omdb?.Country),
    released: cleanValue(omdb?.Released),
    totalSeasons: cleanValue(omdb?.totalSeasons),
    omdb,
    tvmaze,
  };
}

export async function searchIMDbSuggestions(query: string): Promise<IMDbSuggestionItem[]> {
  const clean = query.trim();
  if (!clean) return [];

  // Native clients can query IMDb's public suggestion JSON directly; web uses OMDb (CORS-enabled)
  if (Platform.OS !== 'web') {
    try {
      const firstChar = encodeURIComponent(clean[0].toLowerCase());
      const res = await fetch(
        `https://v3.sg.media-imdb.com/suggestion/${firstChar}/${encodeURIComponent(clean)}.json`
      );
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data?.d) ? data.d : [];
        if (list.length > 0) {
          return list
            .filter((item: any) => item.id?.startsWith('tt'))
            .slice(0, 12)
            .map((item: any) => ({
              id: item.id,
              title: item.l,
              year: item.y ? String(item.y) : undefined,
              type: item.qid || item.q,
              stars: item.s,
              poster: item.i?.imageUrl || null,
            }));
        }
      }
    } catch {
      // Fallback to OMDb search below
    }
  }

  const omdbItems = await searchOMDb(clean);
  return omdbItems.map((item) => ({
    id: item.imdbID,
    title: item.Title,
    year: item.Year,
    type: item.Type,
    poster: item.Poster && item.Poster !== 'N/A' ? item.Poster : null,
  }));
}
