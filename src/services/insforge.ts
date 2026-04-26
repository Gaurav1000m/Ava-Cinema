// Polyfill for window.location — must run BEFORE SDK is imported
if (typeof global !== 'undefined') {
  const g = global as any;
  if (!g.window) {
    g.window = {};
  }
  if (!g.window.location) {
    g.window.location = { search: '', hash: '', href: '', pathname: '/' };
  }
  if (!g.window.localStorage) {
    g.window.localStorage = {
      _data: {} as Record<string, string>,
      getItem(key: string) { return this._data[key] ?? null; },
      setItem(key: string, value: string) { this._data[key] = value; },
      removeItem(key: string) { delete this._data[key]; },
      clear() { this._data = {}; },
    };
  }
}

import { createClient } from '@insforge/sdk';

const INSFORGE_URL = 'https://tq26mtbc.ap-southeast.insforge.app';
const INSFORGE_ANON_KEY = 'ik_4713c0dc965877f8a685854a6cc38a8e';

/**
 * AUTH CONFIGURATION NOTE:
 * For Google and Github OAuth to work in the APK and Expo Go, you MUST whitelist these 
 * redirect URLs in your InsForge Dashboard -> Auth Settings -> Allowed Redirect URLs:
 * 
 * 1. For APK: ava-app:///auth/callback
 * 2. For Expo Go: exp://192.168.x.x:8081/--/auth/callback (Replace with your local IP)
 *    Tip: Use Linking.createURL('/auth/callback') in the app to see the exact URL.
 */


export const insforge = createClient({
  baseUrl: INSFORGE_URL,
  anonKey: INSFORGE_ANON_KEY,
});
