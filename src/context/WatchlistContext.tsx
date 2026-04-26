import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  media_type?: string;
  watchedAt?: string;
}

interface WatchlistContextType {
  watchlist: Movie[];
  history: Movie[];
  watchedIds: number[];
  addToWatchlist: (movie: Movie) => void;
  removeFromWatchlist: (movieId: number) => void;
  isInWatchlist: (movieId: number) => boolean;
  addToHistory: (movie: Movie) => void;
  clearHistory: () => void;
  toggleWatched: (movie: Movie) => void;
  isWatched: (movieId: number) => boolean;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [history, setHistory] = useState<Movie[]>([]);
  const [watchedIds, setWatchedIds] = useState<number[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [storedWatchlist, storedHistory, storedWatched] = await Promise.all([
        AsyncStorage.getItem('nexus_watchlist'),
        AsyncStorage.getItem('nexus_history'),
        AsyncStorage.getItem('nexus_watched_ids')
      ]);

      if (storedWatchlist) setWatchlist(JSON.parse(storedWatchlist));
      if (storedHistory) setHistory(JSON.parse(storedHistory));
      if (storedWatched) setWatchedIds(JSON.parse(storedWatched));
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  };

  const saveData = async (key: string, data: any) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`Failed to save ${key}:`, error);
    }
  };

  const addToWatchlist = (movie: Movie) => {
    setWatchlist((prev) => {
      if (prev.some(m => m.id === movie.id)) return prev;
      const newList = [movie, ...prev];
      saveData('nexus_watchlist', newList);
      return newList;
    });
  };

  const removeFromWatchlist = (movieId: number) => {
    setWatchlist((prev) => {
      const newList = prev.filter((m) => m.id !== movieId);
      saveData('nexus_watchlist', newList);
      return newList;
    });
  };

  const isInWatchlist = (movieId: number) => {
    return watchlist.some((m) => m.id === movieId);
  };

  const addToHistory = (movie: Movie) => {
    setHistory((prev) => {
      // Remove if already exists to move to top
      const filtered = prev.filter(m => m.id !== movie.id);
      const newList = [{ ...movie, watchedAt: new Date().toISOString() }, ...filtered].slice(0, 50);
      saveData('nexus_history', newList);
      return newList;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    saveData('nexus_history', []);
  };

  const toggleWatched = (movie: Movie) => {
    setWatchedIds((prev) => {
      const exists = prev.includes(movie.id);
      let newList;
      if (exists) {
        newList = prev.filter(id => id !== movie.id);
      } else {
        newList = [...prev, movie.id];
      }
      saveData('nexus_watched_ids', newList);
      return newList;
    });
  };

  const isWatched = (movieId: number) => {
    return watchedIds.includes(movieId);
  };

  return (
    <WatchlistContext.Provider value={{ 
      watchlist, 
      history, 
      watchedIds,
      addToWatchlist, 
      removeFromWatchlist, 
      isInWatchlist,
      addToHistory,
      clearHistory,
      toggleWatched,
      isWatched
    }}>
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
