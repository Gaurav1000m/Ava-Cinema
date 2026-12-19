import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

export const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
const GITHUB_LATEST_RELEASE_API = 'https://api.github.com/repos/Gaurav1000m/Ava-Cinema/releases/latest';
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

/**
 * Checks both EAS OTA updates (in standalone/preview builds) and GitHub Releases
 * so every user is notified when a new app version is published.
 */
export const checkAppUpdates = async (): Promise<AppUpdateInfo> => {
  const currentVersion = APP_VERSION;

  // 1. Check Expo OTA Update (only active in non-dev native builds)
  if (Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled) {
    try {
      const ota = await Updates.checkForUpdateAsync();
      if (ota.isAvailable) {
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

  // 2. Check GitHub Releases for new APK/app version
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data: any = await res.json();
      const tagName = String(data?.tag_name || '').trim();
      if (tagName && isNewerVersion(tagName, currentVersion)) {
        const apkAsset = Array.isArray(data?.assets)
          ? data.assets.find((a: any) => String(a?.name || '').toLowerCase().endsWith('.apk'))
          : null;

        return {
          hasUpdate: true,
          updateType: 'release',
          currentVersion,
          latestVersion: tagName.replace(/^v/i, ''),
          releaseNotes: data?.body || 'New version available with updated streaming servers and performance fixes.',
          downloadUrl: apkAsset?.browser_download_url || data?.html_url || FALLBACK_RELEASES_URL,
        };
      }
    }
  } catch {
    // Network unreachable or rate-limited; skip silently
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
