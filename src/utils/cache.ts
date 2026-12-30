import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTmdbCacheStats, clearTmdbCache } from '../services/tmdb';
import { getHDPlayCacheStats, clearHDPlayCache } from '../services/hdplay4u';
import { getOmdbCacheStats, clearOmdbCache } from '../services/omdb';
import { getImdbCacheStats, clearImdbCache } from '../services/imdb';

export interface AppCacheStats {
  totalBytes: number;
  itemCount: number;
  formattedSize: string;
}

const PROTECTED_KEYS = new Set([
  'nexus_watchlist',
  'nexus_history',
  'nexus_watched_ids',
  'ava_dark_mode',
  'ava_data_saver',
  'ava_autoplay',
  'ava_hide_dns_prompt',
  'ava_streak',
  'ava_last_visit',
  'ava_user_profile',
  'ava_language',
]);

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export async function getRealTimeCacheStats(): Promise<AppCacheStats> {
  const tmdb = getTmdbCacheStats();
  const hd = getHDPlayCacheStats();
  const omdb = getOmdbCacheStats();
  const imdb = getImdbCacheStats();

  let storageBytes = 0;
  let storageCount = 0;

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => !PROTECTED_KEYS.has(k));
    if (cacheKeys.length > 0) {
      const pairs = await AsyncStorage.multiGet(cacheKeys);
      for (const [k, v] of pairs) {
        if (v !== null) {
          storageBytes += k.length * 2 + v.length * 2;
          storageCount += 1;
        }
      }
    }
  } catch {
    // Ignore storage read error
  }

  const totalBytes = tmdb.bytes + hd.bytes + omdb.bytes + imdb.bytes + storageBytes;
  const itemCount = tmdb.count + hd.count + omdb.count + imdb.count + storageCount;

  return {
    totalBytes,
    itemCount,
    formattedSize: formatBytes(totalBytes),
  };
}

export async function clearAllAppCache(): Promise<{
  freedBytes: number;
  freedFormatted: string;
  clearedItems: number;
  newStats: AppCacheStats;
}> {
  const before = await getRealTimeCacheStats();

  clearTmdbCache();
  clearHDPlayCache();
  clearOmdbCache();
  clearImdbCache();

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => !PROTECTED_KEYS.has(k));
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch {
    // Ignore storage removal error
  }

  const newStats = await getRealTimeCacheStats();
  const freedBytes = Math.max(0, before.totalBytes - newStats.totalBytes);

  return {
    freedBytes,
    freedFormatted: formatBytes(freedBytes),
    clearedItems: before.itemCount,
    newStats,
  };
}
