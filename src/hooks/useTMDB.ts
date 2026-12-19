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

function useFetch<T>(fetcher: (lang: string) => Promise<T>, deps: any[] = []) {
  const { language } = useLanguage();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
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
  }, [language, ...deps]);

  useEffect(() => {
    load();
  }, [load]);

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
    if (!query.trim()) {
      setData(null);
      setHdplayData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const timer = setTimeout(async () => {
      try {
        const [tmdbResult, hdResult] = await Promise.all([
          searchMulti(query.trim(), 1, language).catch(() => null),
          searchHDPlay(query.trim()).catch(() => null),
        ]);
        const filteredTmdb = tmdbResult
          ? {
              ...tmdbResult,
              results: (tmdbResult.results || []).filter(
                (r: any) => r.media_type !== 'tv'
              ),
            }
          : null;
        const filteredHd = hdResult
          ? {
              ...hdResult,
              results: (hdResult.results || []).filter(
                (r) => r.type !== 'series' && !r.link?.includes('/series/')
              ),
            }
          : null;
        setData(filteredTmdb);
        setHdplayData(filteredHd);
      } catch (e: any) {
        setError(e.message ?? 'Search failed');
      } finally {
        setLoading(false);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [query, debounceMs, language]);

  return { data, hdplayData, loading, error };
};

// ─── Combined home hook (parallel fetch) ─────────────────────────────────────
export const useHomeData = () => {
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
    loading,
    error,
    refresh,
  };
};
