import AsyncStorage from '@react-native-async-storage/async-storage';
import { safeStorageSet } from '../utils/safeStorage';

const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co';
const JIKAN_BASE_URL = 'https://api.jikan.moe/v4';
const ANIME_BUNDLE_CACHE_KEY = 'ava_anime_home_bundle_v1';
const ANIME_BUNDLE_TTL = 15 * 60 * 1000;
let memoryBundleCache: { ts: number; data: any } | null = null;
let inflightBundlePromise: Promise<any> | null = null;

export interface ResolvedAnimeIds {
  anilistId: number | null;
  malId: number | null;
  format: string | null;
  episodes: number | null;
  title: string;
}

export interface AnimeCatalogItem {
  id: string;
  anilistId?: number | null;
  malId?: number | null;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
  media_type: 'anime';
  isAniListOnly: boolean;
  episodes?: number | null;
  format?: string | null;
  genres?: Array<{ id: number; name: string }>;
}

const ANILIST_MEDIA_FIELDS = `
  id
  idMal
  format
  status
  episodes
  duration
  seasonYear
  averageScore
  genres
  description(asHtml: false)
  bannerImage
  coverImage {
    extraLarge
    large
  }
  title {
    english
    romaji
    native
  }
`;

const resolveCache = new Map<string, ResolvedAnimeIds>();

function normalizeAniListMedia(media: any): AnimeCatalogItem | null {
  if (!media) return null;
  const title =
    media.title?.english || media.title?.romaji || media.title?.native || 'Untitled Anime';
  return {
    id: `al-${media.id}`,
    anilistId: media.id,
    malId: media.idMal || null,
    title,
    overview: String(media.description || '').replace(/<[^>]+>/g, ''),
    poster_path: media.coverImage?.extraLarge || media.coverImage?.large || null,
    backdrop_path: media.bannerImage || media.coverImage?.extraLarge || null,
    vote_average: media.averageScore ? Number((media.averageScore / 10).toFixed(1)) : 0,
    release_date: media.seasonYear ? `${media.seasonYear}-01-01` : '',
    media_type: 'anime',
    isAniListOnly: true,
    episodes: media.episodes || null,
    format: media.format || 'TV',
    genres: (media.genres || []).map((name: string, idx: number) => ({ id: idx + 1, name })),
  };
}

async function fetchAniList(query: string, variables: Record<string, any> = {}): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches Trending, Top Rated, Romance, Mystery, and Supernatural anime
 * in a single batched AniList GraphQL request (avoids 429 rate-limiting),
 * and enriches Top Rated with Jikan MyAnimeList when available.
 */
export async function getAnimeHomeBundle(): Promise<{
  trendingAniList: { results: AnimeCatalogItem[] };
  topMal: { results: AnimeCatalogItem[] };
  romance: { results: AnimeCatalogItem[] };
  mystery: { results: AnimeCatalogItem[] };
  supernatural: { results: AnimeCatalogItem[] };
}> {
  const now = Date.now();
  if (memoryBundleCache && now - memoryBundleCache.ts < ANIME_BUNDLE_TTL) {
    return memoryBundleCache.data;
  }
  if (inflightBundlePromise) {
    return inflightBundlePromise;
  }

  const fetchFreshBundle = async () => {
    const batchQuery = `
      query {
        trending: Page(page: 1, perPage: 16) {
          media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${ANILIST_MEDIA_FIELDS} }
        }
        topScore: Page(page: 1, perPage: 16) {
          media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${ANILIST_MEDIA_FIELDS} }
        }
        romance: Page(page: 1, perPage: 16) {
          media(type: ANIME, genre: "Romance", sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_MEDIA_FIELDS} }
        }
        mystery: Page(page: 1, perPage: 16) {
          media(type: ANIME, genre: "Mystery", sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_MEDIA_FIELDS} }
        }
        supernatural: Page(page: 1, perPage: 16) {
          media(type: ANIME, genre: "Supernatural", sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_MEDIA_FIELDS} }
        }
      }
    `;

    const [batchData, jikanTop] = await Promise.all([
      fetchAniList(batchQuery),
      getTopMyAnimeList(16).catch(() => ({ results: [] })),
    ]);

    const mapList = (pageData: any): AnimeCatalogItem[] =>
      (pageData?.media || [])
        .map(normalizeAniListMedia)
        .filter((x: AnimeCatalogItem | null): x is AnimeCatalogItem => Boolean(x));

    const aniListTopScore = mapList(batchData?.topScore);

    const bundle = {
      trendingAniList: { results: mapList(batchData?.trending) },
      topMal: {
        results: jikanTop.results.length > 0 ? jikanTop.results : aniListTopScore,
      },
      romance: { results: mapList(batchData?.romance) },
      mystery: { results: mapList(batchData?.mystery) },
      supernatural: { results: mapList(batchData?.supernatural) },
    };

    if (bundle.trendingAniList.results.length > 0) {
      memoryBundleCache = { ts: Date.now(), data: bundle };
      safeStorageSet(ANIME_BUNDLE_CACHE_KEY, JSON.stringify(memoryBundleCache), {
        isCache: true,
        maxChars: 220_000,
      }).catch(() => {});
    }
    return bundle;
  };

  inflightBundlePromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(ANIME_BUNDLE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data?.trendingAniList?.results?.length > 0) {
          memoryBundleCache = parsed;
          if (Date.now() - (parsed.ts || 0) >= ANIME_BUNDLE_TTL) {
            fetchFreshBundle().catch(() => {});
          }
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage read error
    }
    return fetchFreshBundle();
  })().finally(() => {
    inflightBundlePromise = null;
  });

  return inflightBundlePromise;
}

export async function searchAnime(query: string, perPage = 12): Promise<AnimeCatalogItem[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const qLower = clean.toLowerCase();

  const scoreTitle = (title: string): number => {
    const t = (title || '').toLowerCase().trim();
    if (t === qLower) return 100;
    if (t.startsWith(qLower)) return 60;
    if (t.includes(qLower)) return 30;
    return 0;
  };

  const sortByRelevance = (items: AnimeCatalogItem[]) =>
    items.sort((a, b) => {
      const diff = scoreTitle(b.title) - scoreTitle(a.title);
      if (diff !== 0) return diff;
      return (b.vote_average || 0) - (a.vote_average || 0);
    });

  // Primary: AniList GraphQL
  try {
    const gql = `
      query ($search: String, $perPage: Int) {
        Page(page: 1, perPage: $perPage) {
          media(search: $search, type: ANIME, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) {
            ${ANILIST_MEDIA_FIELDS}
          }
        }
      }
    `;
    const res = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables: { search: clean, perPage } }),
    });
    if (res.ok) {
      const json = await res.json();
      const list = json?.data?.Page?.media;
      if (Array.isArray(list) && list.length > 0) {
        const normalized = list
          .map(normalizeAniListMedia)
          .filter((x: AnimeCatalogItem | null): x is AnimeCatalogItem => Boolean(x));
        if (normalized.length > 0) return sortByRelevance(normalized);
      }
    }
  } catch {
    // Fall through to Jikan (MyAnimeList) fallback
  }

  // Fallback: Jikan (MyAnimeList) API
  try {
    const jRes = await fetch(
      `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(clean)}&limit=${perPage}&sfw=true`
    );
    if (!jRes.ok) return [];
    const jJson = await jRes.json();
    const data = Array.isArray(jJson?.data) ? jJson.data : [];
    const mapped: AnimeCatalogItem[] = data
      .filter((a: any) => a?.mal_id && (a?.title_english || a?.title))
      .map((a: any) => ({
        id: `mal-${a.mal_id}`,
        anilistId: null,
        malId: a.mal_id,
        title: String(a.title_english || a.title).trim(),
        overview: String(a.synopsis || '').trim(),
        poster_path: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null,
        backdrop_path: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null,
        vote_average: typeof a.score === 'number' ? a.score : 0,
        release_date: a.year ? `${a.year}-01-01` : '',
        media_type: 'anime' as const,
        isAniListOnly: true,
        episodes: typeof a.episodes === 'number' ? a.episodes : null,
        format: a.type ? String(a.type).toUpperCase() : null,
        genres: Array.isArray(a.genres)
          ? a.genres.map((g: any) => ({ id: g.mal_id || 0, name: String(g.name || '') }))
          : [],
      }));
    return sortByRelevance(mapped);
  } catch {
    return [];
  }
}

export async function getTrendingAniList(page = 1, perPage = 16): Promise<{ results: AnimeCatalogItem[] }> {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${ANILIST_MEDIA_FIELDS}
        }
      }
    }
  `;
  const data = await fetchAniList(query, { page, perPage });
  const results = (data?.Page?.media || [])
    .map(normalizeAniListMedia)
    .filter((x: AnimeCatalogItem | null): x is AnimeCatalogItem => Boolean(x));
  return { results };
}

export async function getAniListByGenre(
  genre: string,
  page = 1,
  perPage = 16
): Promise<{ results: AnimeCatalogItem[] }> {
  const query = `
    query ($page: Int, $perPage: Int, $genre: String) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, genre: $genre, sort: POPULARITY_DESC, isAdult: false) {
          ${ANILIST_MEDIA_FIELDS}
        }
      }
    }
  `;
  const data = await fetchAniList(query, { page, perPage, genre });
  const results = (data?.Page?.media || [])
    .map(normalizeAniListMedia)
    .filter((x: AnimeCatalogItem | null): x is AnimeCatalogItem => Boolean(x));
  return { results };
}

export async function getTopMyAnimeList(limit = 16): Promise<{ results: AnimeCatalogItem[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${JIKAN_BASE_URL}/top/anime?limit=${limit}&sfw=true`, {
      signal: controller.signal,
    });
    if (!res.ok) return { results: [] };
    const json = await res.json();
    const list: any[] = json?.data || [];

    const results: AnimeCatalogItem[] = list.map((item) => ({
      id: `mal-${item.mal_id}`,
      anilistId: null,
      malId: item.mal_id,
      title: item.title_english || item.title || 'Untitled Anime',
      overview: item.synopsis || '',
      poster_path: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || null,
      backdrop_path: item.images?.jpg?.large_image_url || null,
      vote_average: item.score ? Number(item.score) : 0,
      release_date: item.year ? `${item.year}-01-01` : '',
      media_type: 'anime',
      isAniListOnly: true,
      episodes: item.episodes || null,
      format: item.type || 'TV',
      genres: (item.genres || []).map((g: any) => ({ id: g.mal_id, name: g.name })),
    }));
    return { results };
  } catch {
    return { results: [] };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAniListById(id: string | number): Promise<AnimeCatalogItem | null> {
  const raw = String(id).trim();
  const isMal = /^mal-/i.test(raw);
  const numericId = Number(raw.replace(/^(al-|mal-)/i, ''));
  if (!Number.isFinite(numericId) || numericId <= 0) return null;

  const query = isMal
    ? `query ($idMal: Int) { Media(idMal: $idMal, type: ANIME) { ${ANILIST_MEDIA_FIELDS} } }`
    : `query ($id: Int) { Media(id: $id, type: ANIME) { ${ANILIST_MEDIA_FIELDS} } }`;

  const data = await fetchAniList(query, isMal ? { idMal: numericId } : { id: numericId });
  return normalizeAniListMedia(data?.Media);
}

export async function getAniListRecommendations(id: string | number): Promise<AnimeCatalogItem[]> {
  const raw = String(id).trim();
  const isMal = /^mal-/i.test(raw);
  const numericId = Number(raw.replace(/^(al-|mal-)/i, ''));
  if (!Number.isFinite(numericId) || numericId <= 0) return [];

  const query = isMal
    ? `query ($idMal: Int) {
        Media(idMal: $idMal, type: ANIME) {
          recommendations(sort: RATING_DESC, perPage: 30) {
            nodes { mediaRecommendation { ${ANILIST_MEDIA_FIELDS} } }
          }
        }
      }`
    : `query ($id: Int) {
        Media(id: $id, type: ANIME) {
          recommendations(sort: RATING_DESC, perPage: 30) {
            nodes { mediaRecommendation { ${ANILIST_MEDIA_FIELDS} } }
          }
        }
      }`;

  const data = await fetchAniList(query, isMal ? { idMal: numericId } : { id: numericId });
  const nodes: any[] = data?.Media?.recommendations?.nodes || [];
  return nodes
    .map((n) => normalizeAniListMedia(n?.mediaRecommendation))
    .filter((x: AnimeCatalogItem | null): x is AnimeCatalogItem => Boolean(x));
}

async function searchAniListId(title: string, year?: string | number) {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 8) {
        media(type: ANIME, search: $search, sort: SEARCH_MATCH, isAdult: false) {
          id
          idMal
          format
          episodes
          seasonYear
          title {
            english
            romaji
            native
          }
        }
      }
    }
  `;
  const data = await fetchAniList(query, { search: title });
  const list: any[] = data?.Page?.media || [];
  if (list.length === 0) return null;

  const targetYear = year ? Number(String(year).slice(0, 4)) : null;
  const match =
    (targetYear ? list.find((m) => Number(m.seasonYear) === targetYear) : null) || list[0];

  return {
    anilistId: match?.id || null,
    malId: match?.idMal || null,
    format: match?.format || null,
    episodes: match?.episodes || null,
    title: match?.title?.english || match?.title?.romaji || title,
  };
}

async function searchJikanMalId(title: string, year?: string | number): Promise<number | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(title)}&limit=5&sfw=true`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const list: any[] = json?.data || [];
    if (list.length === 0) return null;

    const targetYear = year ? Number(String(year).slice(0, 4)) : null;
    const match =
      (targetYear ? list.find((m) => Number(m.year) === targetYear) : null) || list[0];
    return match?.mal_id || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveAnimeIds(
  title: string,
  year?: string | number
): Promise<ResolvedAnimeIds> {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return { anilistId: null, malId: null, format: null, episodes: null, title: '' };
  }

  const cacheKey = `${cleanTitle.toLowerCase()}::${year || ''}`;
  const cached = resolveCache.get(cacheKey);
  if (cached) return cached;

  const al = await searchAniListId(cleanTitle, year);
  let malId = al?.malId || null;

  if (!malId) {
    malId = await searchJikanMalId(cleanTitle, year);
  }

  const result: ResolvedAnimeIds = {
    anilistId: al?.anilistId || null,
    malId,
    format: al?.format || null,
    episodes: al?.episodes || null,
    title: al?.title || cleanTitle,
  };
  resolveCache.set(cacheKey, result);
  return result;
}
