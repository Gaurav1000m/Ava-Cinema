import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Movie {
  id: number;
  title: string;
  poster_path: string;
  posterPath?: string | null;
  backdrop_path?: string | null;
  backdropPath?: string | null;
  vote_average: number;
  rating?: string;
  release_date?: string;
  year?: string;
  overview?: string;
  synopsis?: string;
  media_type?: string;
  mediaType?: string;
  imdbId?: string;
  hdplay4uUrl?: string;
  watchedAt?: string;
}

const STORAGE_KEYS = {
  WATCHLIST: 'nexus_watchlist',
  HISTORY: 'nexus_history',
  WATCHED: 'nexus_watched_ids',
};

const isSeriesItem = (item: any): boolean =>
  item?.mediaType === 'tv' ||
  item?.mediaType === 'series' ||
  item?.media_type === 'tv' ||
  item?.type === 'Series' ||
  Boolean(item?.hdplay4uUrl?.includes('/series/'));

const normalizeMovie = (raw: any): Movie => {
  const numericRating =
    typeof raw?.vote_average === 'number'
      ? raw.vote_average
      : raw?.rating && !isNaN(parseFloat(String(raw.rating)))
        ? parseFloat(String(raw.rating)) <= 5
          ? parseFloat(String(raw.rating)) * 2
          : parseFloat(String(raw.rating))
        : 0;

  return {
    id: Number(raw?.id ?? 0),
    title: raw?.title || raw?.name || 'Untitled Movie',
    poster_path: raw?.poster_path || raw?.posterPath || raw?.image || raw?.poster || '',
    backdrop_path: raw?.backdrop_path || raw?.backdropPath || '',
    vote_average: numericRating,
    release_date: raw?.release_date || raw?.year || '',
    overview: raw?.overview || raw?.synopsis || '',
    media_type: 'movie',
    mediaType: 'movie',
    imdbId: raw?.imdbId || raw?.imdb_id,
    hdplay4uUrl: raw?.hdplay4uUrl,
    watchedAt: raw?.watchedAt,
  };
};

interface WatchlistContextType {
  watchlist: Movie[];
  history: Movie[];
  watchedIds: number[];
  addToWatchlist: (movie: Movie) => void;
  removeFromWatchlist: (movieId: number) => void;
  isInWatchlist: (movieId: number) => boolean;
  addToHistory: (movie: Movie) => void;
  removeFromHistory: (movieId: number) => void;
  clearHistory: () => void;
  toggleWatched: (movie: Movie) => void;
  isWatched: (movieId: number) => boolean;
  refreshLibrary: () => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [history, setHistory] = useState<Movie[]>([]);
  const [watchedIds, setWatchedIds] = useState<number[]>([]);

  const saveData = async (key: string, data: any) => {
    const safeData =
      key === STORAGE_KEYS.HISTORY && Array.isArray(data)
        ? data.slice(0, 30)
        : data;
    try {
      await AsyncStorage.setItem(key, JSON.stringify(safeData));
    } catch (error: any) {
      const msg = String(error?.message || error || '');
      if (/SQLITE_FULL|database or disk is full/i.test(msg)) {
        try {
          // Free bulky Live TV disk caches and retry once with compact payload
          await AsyncStorage.multiRemove([
            'ava_live_remote_cache_v1',
            'ava_live_remote_cache_v2',
            'ava_live_remote_cache_v3',
            'ava_live_remote_cache_v4',
          ]);
          const trimmed =
            Array.isArray(safeData) && key === STORAGE_KEYS.HISTORY
              ? safeData.slice(0, 15)
              : safeData;
          await AsyncStorage.setItem(key, JSON.stringify(trimmed));
          return;
        } catch {
          // Still full — fail silently instead of throwing red-box errors
          return;
        }
      }
      console.error(`Failed to save ${key}:`, error);
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [storedWatchlist, storedHistory, storedWatched] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.WATCHLIST),
        AsyncStorage.getItem(STORAGE_KEYS.HISTORY),
        AsyncStorage.getItem(STORAGE_KEYS.WATCHED),
      ]);

      if (storedWatchlist) {
        const parsed = JSON.parse(storedWatchlist);
        if (Array.isArray(parsed)) {
          const clean = parsed.filter((m) => m && !isSeriesItem(m)).map(normalizeMovie);
          setWatchlist(clean);
        }
      }
      if (storedHistory) {
        const parsed = JSON.parse(storedHistory);
        if (Array.isArray(parsed)) {
          const clean = parsed.filter((m) => m && !isSeriesItem(m)).map(normalizeMovie);
          setHistory(clean);
        }
      }
      if (storedWatched) {
        const parsed = JSON.parse(storedWatched);
        if (Array.isArray(parsed)) {
          setWatchedIds(parsed.map((id) => Number(id)));
        }
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addToWatchlist = useCallback((movie: Movie) => {
    const normalized = normalizeMovie(movie);
    if (!normalized.id) return;
    setWatchlist((prev) => {
      if (prev.some((m) => Number(m.id) === normalized.id)) return prev;
      const newList = [normalized, ...prev];
      saveData(STORAGE_KEYS.WATCHLIST, newList);
      return newList;
    });
  }, []);

  const removeFromWatchlist = useCallback((movieId: number) => {
    const targetId = Number(movieId);
    setWatchlist((prev) => {
      const newList = prev.filter((m) => Number(m.id) !== targetId);
      saveData(STORAGE_KEYS.WATCHLIST, newList);
      return newList;
    });
  }, []);

  const isInWatchlist = useCallback(
    (movieId: number) => watchlist.some((m) => Number(m.id) === Number(movieId)),
    [watchlist]
  );

  const addToHistory = useCallback((movie: Movie) => {
    const normalized = normalizeMovie(movie);
    if (!normalized.id) return;
    setHistory((prev) => {
      const filtered = prev.filter((m) => Number(m.id) !== normalized.id);
      const newList = [{ ...normalized, watchedAt: new Date().toISOString() }, ...filtered].slice(0, 50);
      saveData(STORAGE_KEYS.HISTORY, newList);
      return newList;
    });
  }, []);

  const removeFromHistory = useCallback((movieId: number) => {
    const targetId = Number(movieId);
    setHistory((prev) => {
      const newList = prev.filter((m) => Number(m.id) !== targetId);
      saveData(STORAGE_KEYS.HISTORY, newList);
      return newList;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveData(STORAGE_KEYS.HISTORY, []);
  }, []);

  const toggleWatched = useCallback((movie: Movie) => {
    const targetId = Number(movie?.id ?? 0);
    if (!targetId) return;
    setWatchedIds((prev) => {
      const exists = prev.includes(targetId);
      const newList = exists ? prev.filter((id) => id !== targetId) : [...prev, targetId];
      saveData(STORAGE_KEYS.WATCHED, newList);
      return newList;
    });
  }, []);

  const isWatched = useCallback(
    (movieId: number) => watchedIds.includes(Number(movieId)),
    [watchedIds]
  );

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        history,
        watchedIds,
        addToWatchlist,
        removeFromWatchlist,
        isInWatchlist,
        addToHistory,
        removeFromHistory,
        clearHistory,
        toggleWatched,
        isWatched,
        refreshLibrary: loadData,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
};

export const useWatchlist = () => {
  const context = useContext(WatchlistContext);
  if (context === undefined) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
};
