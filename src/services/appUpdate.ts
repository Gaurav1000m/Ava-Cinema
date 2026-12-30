import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

export const APP_VERSION =
  Constants.expoConfig?.version ||
  (Constants.manifest2 as any)?.extra?.expoClient?.version ||
  '1.1.2';
const GITHUB_LATEST_RELEASE_API = 'https://api.github.com/repos/Gaurav1000m/Ava-Cinema/releases/latest';
const GITHUB_RAW_APP_JSON = 'https://raw.githubusercontent.com/Gaurav1000m/Ava-Cinema/main/app.json';
const FALLBACK_RELEASES_URL = 'https://github.com/Gaurav1000m/Ava-Cinema/releases';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  updateType: 'ota' | 'release' | 'none';
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string;
  downloadUrl?: string;
}

/**
 * Compare two semantic version strings (e.g. "1.0.1" > "1.0.0").
 */
export const isNewerVersion = (latest: string, current: string): boolean => {
  const cleanLatest = latest.replace(/^v/i, '').split('-')[0].split('.').map(Number);
  const cleanCurrent = current.replace(/^v/i, '').split('-')[0].split('.').map(Number);
  const len = Math.max(cleanLatest.length, cleanCurrent.length);

  for (let i = 0; i < len; i++) {
    const a = cleanLatest[i] || 0;
    const b = cleanCurrent[i] || 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
};

const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 8000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Checks EAS OTA updates (with a short timeout) and both GitHub Releases and
 * raw app.json on main so every user is notified even if GitHub API is rate-limited
 * or a release tag hasn't been published yet.
 */
export const checkAppUpdates = async (): Promise<AppUpdateInfo> => {
  const currentVersion = APP_VERSION;

  // 1. Check Expo OTA Update (only active in non-dev native builds, capped at 4s)
  if (Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled) {
    try {
      const ota = await Promise.race([
        Updates.checkForUpdateAsync(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
      ]);
      if (ota && ota.isAvailable) {
        return {
          hasUpdate: true,
          updateType: 'ota',
          currentVersion,
          latestVersion: `${currentVersion} (New Patch)`,
          releaseNotes: 'A new over-the-air update is ready to install with the latest servers and improvements.',
        };
      }
    } catch {
      // Ignore OTA errors in Expo Go / offline and fall through to release check
    }
  }

  // 2. Check GitHub Releases AND raw app.json on main in parallel
  const [releaseRes, rawRes] = await Promise.allSettled([
    fetchWithTimeout(GITHUB_LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
    }),
    fetchWithTimeout(`${GITHUB_RAW_APP_JSON}?t=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache' },
    }),
  ]);

  let bestUpdate: AppUpdateInfo | null = null;

  if (releaseRes.status === 'fulfilled' && releaseRes.value.ok) {
    try {
      const data: any = await releaseRes.value.json();
      const tagName = String(data?.tag_name || '').trim();
      if (tagName && isNewerVersion(tagName, currentVersion)) {
        const cleanVersion = tagName.replace(/^v/i, '');
        const apkAsset = Array.isArray(data?.assets)
          ? data.assets.find((a: any) => String(a?.name || '').toLowerCase().endsWith('.apk'))
          : null;

        bestUpdate = {
          hasUpdate: true,
          updateType: 'release',
          currentVersion,
          latestVersion: cleanVersion,
          releaseNotes: data?.body || 'New version available with updated streaming servers and performance fixes.',
          downloadUrl: apkAsset?.browser_download_url || data?.html_url || FALLBACK_RELEASES_URL,
        };
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  if (rawRes.status === 'fulfilled' && rawRes.value.ok) {
    try {
      const rawData: any = await rawRes.value.json();
      const remoteVersion = String(rawData?.expo?.version || '').trim();
      if (
        remoteVersion &&
        isNewerVersion(remoteVersion, currentVersion) &&
        (!bestUpdate || isNewerVersion(remoteVersion, bestUpdate.latestVersion))
      ) {
        bestUpdate = {
          hasUpdate: true,
          updateType: 'release',
          currentVersion,
          latestVersion: remoteVersion.replace(/^v/i, ''),
          releaseNotes: 'A new version of AVA Cinema is available with the latest fixes and improvements.',
          downloadUrl: FALLBACK_RELEASES_URL,
        };
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  if (bestUpdate) {
    return bestUpdate;
  }

  return {
    hasUpdate: false,
    updateType: 'none',
    currentVersion,
    latestVersion: currentVersion,
  };
};

/**
 * Applies an OTA update immediately and reloads the app.
 */
export const applyOtaUpdate = async (): Promise<boolean> => {
  try {
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
    return true;
  } catch {
    return false;
  }
};
