import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  TMDBMovie,
  TMDBMovieDetail,
  TMDBCredits,
  TMDBVideo,
  TMDBPagedResponse,
} from '../types/tmdb';
import {
  fetchTrending,
  fetchPopular,
  fetchTopRated,
  fetchUpcoming,
  fetchNowPlaying,
  fetchMovieDetail,
  fetchMovieExternalIds,
  fetchTvDetail,
  fetchTvExternalIds,
  fetchTvCredits,
  fetchTvVideos,
  fetchTvImages,
  fetchTvSimilar,
  fetchCredits,
  fetchVideos,
  fetchSimilar,
  fetchByGenre,
  searchMulti,
  fetchGenres,
  fetchPopularPeople,
  fetchImages,
  fetchPersonDetail,
  fetchPersonMovies,
  fetchPersonImages,
  fetchBollywood,
  fetchTrendingTV,
  fetchPopularTV,
  fetchIndianTV,
  fetchAnimeTV,
  fetchAnimeMovies,
  fetchTVByGenre,
  fetchAnimeByGenre,
  fetchPopularTv,
} from '../services/tmdb';
import {
  fetchHDPlayLatest,
  fetchHDPlayMovies,
  fetchHDPlayFilters,
  fetchHDPlayHome,
  searchHDPlay,
  HDPlay4uCatalogParams,
  HDPlay4uCatalogResponse,
  HDPlay4uSearchResponse,
} from '../services/hdplay4u';

function useFetch<T>(fetcher: (lang: string) => Promise<T>, deps: any[] = [], enabled = true) {
  const { language } = useLanguage();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher(language);
      setData(result);
    } catch (e: any) {
      setError(e.message ?? 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [language, enabled, ...deps]);

  useEffect(() => {
    if (enabled && data === null) {
      load();
    } else if (!enabled) {
      setLoading(false);
    }
  }, [enabled, load]);

  return { data, loading, error, refetch: load };
}

export const useTrending = (page = 1) =>
  useFetch((lang) => fetchTrending(page, lang), [page]);

export const usePopular = (page = 1) =>
  useFetch((lang) => fetchPopular(page, lang), [page]);

export const useTopRated = (page = 1) =>
  useFetch((lang) => fetchTopRated(page, lang), [page]);

export const useUpcoming = (page = 1) =>
  useFetch((lang) => fetchUpcoming(page, lang), [page]);

export const useNowPlaying = (page = 1) =>
  useFetch((lang) => fetchNowPlaying(page, lang), [page]);

export const usePopularTv = (page = 1) =>
  useFetch((lang) => fetchPopularTv(page, lang), [page]);

export const useMovieDetail = (id: number, mediaType: string = 'movie') =>
  useFetch(
    (lang) =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvDetail(id, lang)
        : fetchMovieDetail(id, lang),
    [id, mediaType]
  );

export const useExternalIds = (id: number, mediaType: string = 'movie') =>
  useFetch(
    () =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvExternalIds(id)
        : fetchMovieExternalIds(id),
    [id, mediaType]
  );

export const useCredits = (id: number, mediaType: string = 'movie') =>
  useFetch(
    (lang) =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvCredits(id, lang)
        : fetchCredits(id, lang),
    [id, mediaType]
  );

export const useVideos = (id: number, mediaType: string = 'movie') =>
  useFetch(
    (lang) =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvVideos(id, lang)
        : fetchVideos(id, lang),
    [id, mediaType]
  );

export const useSimilar = (id: number, page = 1, mediaType: string = 'movie') =>
  useFetch(
    (lang) =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvSimilar(id, page, lang)
        : fetchSimilar(id, page, lang),
    [id, page, mediaType]
  );

export const useByGenre = (genreId: number, page = 1) =>
  useFetch((lang) => fetchByGenre(genreId, page, lang), [genreId, page]);

export const useGenres = () =>
  useFetch((lang) => fetchGenres(lang), []);

export const usePopularPeople = (page = 1) =>
  useFetch((lang) => fetchPopularPeople(page, lang), [page]);

export const useMovieImages = (id: number, mediaType: string = 'movie') =>
  useFetch(
    () =>
      mediaType === 'tv' || mediaType === 'series'
        ? fetchTvImages(id)
        : fetchImages(id),
    [id, mediaType]
  );

export const usePersonDetail = (id: number) =>
  useFetch((lang) => fetchPersonDetail(id, lang), [id]);

export const usePersonMovies = (id: number) =>
  useFetch((lang) => fetchPersonMovies(id, lang), [id]);

export const usePersonImages = (id: number) =>
  useFetch(() => fetchPersonImages(id), [id]);

export const useBollywood = (page = 1) =>
  useFetch((lang) => fetchBollywood(page, lang), [page]);

export const useAction = (page = 1) =>
  useFetch((lang) => fetchByGenre(28, page, lang), [page]);

export const useComedy = (page = 1) =>
  useFetch((lang) => fetchByGenre(35, page, lang), [page]);

export const useDrama = (page = 1) =>
  useFetch((lang) => fetchByGenre(18, page, lang), [page]);

export const useHorror = (page = 1) =>
  useFetch((lang) => fetchByGenre(27, page, lang), [page]);

// ─── HDPlay4u Hooks ──────────────────────────────────────────────────────────
export const useHDPlayLatest = (params: Omit<HDPlay4uCatalogParams, 'cat'> = {}) =>
  useFetch<HDPlay4uCatalogResponse>(() => fetchHDPlayLatest(params), [JSON.stringify(params)]);

export const useHDPlayMovies = (params: Omit<HDPlay4uCatalogParams, 'type'> = {}) =>
  useFetch<HDPlay4uCatalogResponse>(() => fetchHDPlayMovies(params), [JSON.stringify(params)]);

export const useHDPlayHome = (params: HDPlay4uCatalogParams = {}) =>
  useFetch<HDPlay4uCatalogResponse>(() => fetchHDPlayHome(params), [JSON.stringify(params)]);

export const useHDPlayFilters = () =>
  useFetch(() => fetchHDPlayFilters(), []);

// ─── Combined Search Hook (TMDB + HDPlay4u) ───────────────────────────────────
export const useSearch = (query: string, debounceMs = 400) => {
  const { language } = useLanguage();
  const [data, setData] = useState<TMDBPagedResponse<TMDBMovie> | null>(null);
  const [hdplayData, setHdplayData] = useState<HDPlay4uSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clean = query.trim();
    if (!clean) {
      setData(null);
      setHdplayData(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    const timer = setTimeout(async () => {
      try {
        const [tmdbResult, hdResult] = await Promise.all([
          searchMulti(clean, 1, language).catch(() => null),
          searchHDPlay(clean).catch(() => null),
        ]);
        if (!active) return;

        const qLower = clean.toLowerCase();
        const relevanceScore = (title: string): number => {
          const t = (title || '').toLowerCase().trim();
          if (t === qLower) return 100;
          if (t.startsWith(qLower)) return 60;
          if (t.includes(qLower)) return 30;
          return 0;
        };

        const filteredTmdb = tmdbResult
          ? {
              ...tmdbResult,
              results: (tmdbResult.results || [])
                .map((r: any) => ({
                  ...r,
                  title: r.title || r.name || 'Untitled',
                  release_date: r.release_date || r.first_air_date || '',
                }))
                .sort((a: any, b: any) => {
                  const sDiff = relevanceScore(b.title) - relevanceScore(a.title);
                  if (sDiff !== 0) return sDiff;
                  return (b.popularity || 0) - (a.popularity || 0);
                }),
            }
          : null;

        // Keep BOTH movies and TV series so the TV Shows tab works accurately
        const filteredHd = hdResult
          ? {
              ...hdResult,
              results: (hdResult.results || []).sort((a, b) => {
                return relevanceScore(b.title) - relevanceScore(a.title);
              }),
            }
          : null;

        setData(filteredTmdb);
        setHdplayData(filteredHd);
      } catch (e: any) {
        if (active) setError(e.message ?? 'Search failed');
      } finally {
        if (active) setLoading(false);
      }
    }, debounceMs);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, debounceMs, language]);

  return { data, hdplayData, loading, error };
};

// ─── Combined home hook (instant active section + background prefetch cache) ─
export const useHomeData = (activeSection: 'movies' | 'tv' | 'anime' = 'movies') => {
  const [loadedTv, setLoadedTv] = useState(activeSection === 'tv');
  const [loadedAnime, setLoadedAnime] = useState(activeSection === 'anime');

  useEffect(() => {
    if (activeSection === 'tv') setLoadedTv(true);
    if (activeSection === 'anime') setLoadedAnime(true);
  }, [activeSection]);

  // Background-warm TV Shows and Anime caches right after initial render
  // so switching sections is instantaneous with zero loading delay.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadedTv(true);
      setLoadedAnime(true);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  const trending = useTrending();
  const popular = usePopular();
  const upcoming = useUpcoming();
  const nowPlaying = useNowPlaying();
  const topRated = useTopRated();
  const bollywood = useBollywood();
  const action = useAction();
  const comedy = useComedy();
  const drama = useDrama();
  const horror = useHorror();
  const hdplayLatest = useHDPlayLatest();
  const hdplayMovies = useHDPlayMovies();
  const hdplayFilters = useHDPlayFilters();
  const tvTrending = useFetch((lang) => fetchTrendingTV(1, lang), [], loadedTv);
  const tvPopular = useFetch((lang) => fetchPopularTV(1, lang), [], loadedTv);
  const tvIndian = useFetch((lang) => fetchIndianTV(1, lang), [], loadedTv);
  const tvAction = useFetch((lang) => fetchTVByGenre(10759, 1, lang), [], loadedTv);
  const tvSciFi = useFetch((lang) => fetchTVByGenre(10765, 1, lang), [], loadedTv);
  const tvDrama = useFetch((lang) => fetchTVByGenre(18, 1, lang), [], loadedTv);
  const tvComedy = useFetch((lang) => fetchTVByGenre(35, 1, lang), [], loadedTv);
  const tvCrime = useFetch((lang) => fetchTVByGenre(80, 1, lang), [], loadedTv);
  const tvMystery = useFetch((lang) => fetchTVByGenre(9648, 1, lang), [], loadedTv);
  const tvFamily = useFetch((lang) => fetchTVByGenre(10751, 1, lang), [], loadedTv);
  const tvDocumentary = useFetch((lang) => fetchTVByGenre(99, 1, lang), [], loadedTv);
  const animeTV = useFetch((lang) => fetchAnimeTV(1, lang), [], loadedAnime);
  const animeMovies = useFetch((lang) => fetchAnimeMovies(1, lang), [], loadedAnime);
  const animeAction = useFetch((lang) => fetchAnimeByGenre(10759, 1, lang), [], loadedAnime);
  const animeFantasy = useFetch((lang) => fetchAnimeByGenre(10765, 1, lang), [], loadedAnime);
  const animeComedy = useFetch((lang) => fetchAnimeByGenre(35, 1, lang), [], loadedAnime);

  const loading = trending.loading || popular.loading || bollywood.loading;
  const error = trending.error || popular.error;

  const refresh = async () => {
    await Promise.all([
      trending.refetch(),
      popular.refetch(),
      upcoming.refetch(),
      nowPlaying.refetch(),
      topRated.refetch(),
      bollywood.refetch(),
      action.refetch(),
      comedy.refetch(),
      drama.refetch(),
      horror.refetch(),
      hdplayLatest.refetch(),
      hdplayMovies.refetch(),
      tvTrending.refetch(),
      tvPopular.refetch(),
      tvIndian.refetch(),
      tvAction.refetch(),
      tvSciFi.refetch(),
      tvDrama.refetch(),
      tvComedy.refetch(),
      tvCrime.refetch(),
      tvMystery.refetch(),
      tvFamily.refetch(),
      tvDocumentary.refetch(),
      animeTV.refetch(),
      animeMovies.refetch(),
      animeAction.refetch(),
      animeFantasy.refetch(),
      animeComedy.refetch(),
    ]);
  };

  return {
    trending,
    popular,
    upcoming,
    nowPlaying,
    topRated,
    bollywood,
    action,
    comedy,
    drama,
    horror,
    hdplayLatest,
    hdplayMovies,
    hdplayFilters,
    tvTrending,
    tvPopular,
    tvIndian,
    tvAction,
    tvSciFi,
    tvDrama,
    tvComedy,
    tvCrime,
    tvMystery,
    tvFamily,
    tvDocumentary,
    animeTV,
    animeMovies,
    animeAction,
    animeFantasy,
    animeComedy,
    loading,
    error,
    refresh,
  };
};
