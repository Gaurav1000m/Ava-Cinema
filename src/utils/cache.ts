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
  'nexus_search_history',
  'ava_dark_mode',
  'ava_data_saver',
  'ava_autoplay',
  'ava_hide_dns_prompt',
  'ava_streak',
  'ava_last_visit',
  'ava_user_profile',
  'ava_user_name',
  'ava_user_avatar',
  'ava_language',
  'ava_fav_live_channels',
  'ava_custom_sources_v1',
  'ava_expired_portals_v1',
  'ava_custom_cleared_v1',
]);

const KNOWN_DISPOSABLE_KEYS = [
  'ava_live_remote_cache_v1',
  'ava_live_remote_cache_v2',
  'ava_live_remote_cache_v3',
  'ava_live_remote_cache_v4',
  'ava_live_remote_cache_v5',
  'ava_live_remote_cache_v6',
  'ava_live_remote_cache_v7',
  'ava_live_remote_cache_v8',
  'ava_anime_home_bundle_v1',
];

export function isSqliteFullError(error: unknown): boolean {
  const msg = String((error as any)?.message || error || '');
  return /SQLITE_FULL|database or disk is full|QuotaExceededError|code 13/i.test(msg);
}

export async function evictDisposableCaches(includeCustomChannelCache = false): Promise<number> {
  let removed = 0;
  try {
    const keysToRemove = new Set<string>(KNOWN_DISPOSABLE_KEYS);
    if (includeCustomChannelCache) {
      keysToRemove.add('ava_custom_live_channels');
    }
    const allKeys = await AsyncStorage.getAllKeys();
    for (const k of allKeys) {
      if (
        !PROTECTED_KEYS.has(k) &&
        (k.startsWith('ava_tmdb_v1_') ||
          k.startsWith('ava_live_remote_cache_') ||
          k.startsWith('ava_anime_'))
      ) {
        keysToRemove.add(k);
      }
    }
    const list = Array.from(keysToRemove);
    if (list.length > 0) {
      await AsyncStorage.multiRemove(list);
      removed = list.length;
    }
  } catch {
    // Ignore cleanup errors
  }
  return removed;
}

/**
 * Safe AsyncStorage writer that protects Android's 6MB SQLite limit:
 * - Skips oversized disposable cache writes (> maxChars).
 * - Automatically evicts disposable caches & retries once on SQLITE_FULL.
 */
export async function safeStorageSet(
  key: string,
  value: string,
  options?: { isCache?: boolean; maxChars?: number }
): Promise<boolean> {
  const isCache = options?.isCache ?? false;
  const maxChars = options?.maxChars ?? (isCache ? 250_000 : 1_000_000);
  if (value.length > maxChars) {
    if (isCache) {
      await AsyncStorage.removeItem(key).catch(() => {});
      return false;
    }
  }
  try {
    await AsyncStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (!isSqliteFullError(err)) {
      return false;
    }
    // First pass: remove disposable TMDB/LiveTV/Anime caches
    await evictDisposableCaches(false);
    try {
      await AsyncStorage.setItem(key, value);
      return true;
    } catch (retryErr) {
      if (!isCache && isSqliteFullError(retryErr)) {
        // Emergency pass for critical user data: also clear re-fetchable custom channel snapshot
        await evictDisposableCaches(true);
        try {
          await AsyncStorage.setItem(key, value);
          return true;
        } catch {
          return false;
        }
      }
      return false;
    }
  }
}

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
