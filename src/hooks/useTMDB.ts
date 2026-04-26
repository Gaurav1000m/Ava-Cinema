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
  fetchCredits,
  fetchVideos,
  fetchSimilar,
  fetchByGenre,
  searchMovies,
  searchMulti,
  fetchGenres,
  fetchPopularPeople,
  fetchImages,
  fetchPersonDetail,
  fetchPersonMovies,
  fetchPersonImages,
  fetchBollywood,
} from '../services/tmdb';

// ─── Generic fetcher hook ─────────────────────────────────────────────────────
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

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, refetch: load };
}

// ─── Public hooks ─────────────────────────────────────────────────────────────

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

export const useMovieDetail = (id: number) =>
  useFetch((lang) => fetchMovieDetail(id, lang), [id]);

export const useCredits = (id: number) =>
  useFetch((lang) => fetchCredits(id, lang), [id]);

export const useVideos = (id: number) =>
  useFetch((lang) => fetchVideos(id, lang), [id]);

export const useSimilar = (id: number, page = 1) =>
  useFetch((lang) => fetchSimilar(id, page, lang), [id, page]);

export const useByGenre = (genreId: number, page = 1) =>
  useFetch((lang) => fetchByGenre(genreId, page, lang), [genreId, page]);

export const useGenres = () =>
  useFetch((lang) => fetchGenres(lang), []);

export const usePopularPeople = (page = 1) =>
  useFetch((lang) => fetchPopularPeople(page, lang), [page]);

export const useMovieImages = (id: number) =>
  useFetch(() => fetchImages(id), [id]);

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

// ─── Search hook (debounced) ──────────────────────────────────────────────────
export const useSearch = (query: string, debounceMs = 400) => {
  const { language } = useLanguage();
  const [data, setData] = useState<TMDBPagedResponse<TMDBMovie> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchMulti(query.trim(), 1, language);
        setData(result);
      } catch (e: any) {
        setError(e.message ?? 'Search failed');
      } finally {
        setLoading(false);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [query, debounceMs, language]);

  return { data, loading, error };
};

// ─── Combined home hook (parallel fetch) ─────────────────────────────────────
export const useHomeData = () => {
  const trending   = useTrending();
  const popular    = usePopular();
  const upcoming   = useUpcoming();
  const nowPlaying = useNowPlaying();
  const topRated   = useTopRated();
  const bollywood  = useBollywood();
  const action     = useAction();
  const comedy     = useComedy();
  const drama      = useDrama();
  const horror     = useHorror();

  const loading = trending.loading || popular.loading || bollywood.loading;
  const error   = trending.error   || popular.error;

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
      horror.refetch()
    ]);
  };

  return { 
    trending, popular, upcoming, nowPlaying, topRated, 
    bollywood, action, comedy, drama, horror,
    loading, error, refresh
  };
};
