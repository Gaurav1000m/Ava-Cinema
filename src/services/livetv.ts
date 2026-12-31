import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  JIOTV_CHANNELS,
  JIOTV_DEFAULT_COOKIE,
  JIOTV_DEFAULT_USER_AGENT,
} from '../data/jiotvChannels';

export interface LiveChannelDrm {
  keyId: string;
  key: string;
}

export interface StreamVariant {
  url: string;
  source: string;
  sourceName: string;
  isMpd?: boolean;
  drm?: LiveChannelDrm;
  clearKeys?: Record<string, string>;
  cookie?: string;
  userAgent?: string;
  headers?: Record<string, string>;
}

export interface LiveChannel {
  id: string;
  name: string;
  logo: string;
  category: string;
  country: string;
  languages: string[];
  source: string;
  sourceName: string;
  url: string;
  urls: string[];
  streams?: StreamVariant[];
  streamCount: number;
  isMpd?: boolean;
  drm?: LiveChannelDrm;
  clearKeys?: Record<string, string>;
  cookie?: string;
  userAgent?: string;
  headers?: Record<string, string>;
  isCustom?: boolean;
}

export interface StreamerBrand {
  id: string;
  name: string;
  shortName: string;
  color: string;
  bgColor: string;
  logo?: string;
  badgeText?: string;
}

export const LIVE_CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'movies', name: 'Movies' },
  { id: 'sports', name: 'Sports' },
  { id: 'news', name: 'News' },
  { id: 'music', name: 'Music' },
  { id: 'kids', name: 'Kids' },
  { id: 'infotainment', name: 'Infotainment' },
  { id: 'devotional', name: 'Devotional' },
  { id: 'documentary', name: 'Documentary' },
];

export const LIVE_REGIONS = [
  { code: 'all', name: 'All Regions' },
  { code: 'in', name: 'India' },
  { code: 'us', name: 'United States' },
  { code: 'gb', name: 'United Kingdom' },
  { code: 'ca', name: 'Canada' },
  { code: 'au', name: 'Australia' },
  { code: 'ae', name: 'Middle East' },
  { code: 'int', name: 'International' },
];

export const LIVE_LANGUAGES = [
  { code: 'all', name: 'All Languages' },
  { code: 'hin', name: 'Hindi' },
  { code: 'eng', name: 'English' },
  { code: 'tam', name: 'Tamil' },
  { code: 'tel', name: 'Telugu' },
  { code: 'mal', name: 'Malayalam' },
  { code: 'kan', name: 'Kannada' },
  { code: 'ben', name: 'Bengali' },
  { code: 'mar', name: 'Marathi' },
  { code: 'pan', name: 'Punjabi' },
  { code: 'guj', name: 'Gujarati' },
  { code: 'ori', name: 'Odia' },
  { code: 'bho', name: 'Bhojpuri' },
  { code: 'urd', name: 'Urdu' },
  { code: 'asm', name: 'Assamese' },
];

export const STREAMERS: StreamerBrand[] = [
  {
    id: 'jiotv',
    name: 'Jio TV',
    shortName: 'JioTV',
    color: '#FFFFFF',
    bgColor: '#D91C2A',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6d/b0/a5/6db0a571-f744-1441-d279-c951625aa32f/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg',
    badgeText: 'JioTV',
  },
  {
    id: 'sonyliv',
    name: 'Sony LIV',
    shortName: 'Sony LIV',
    color: '#FFFFFF',
    bgColor: '#1E293B',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/11/1d/5d/111d5d32-39bb-6b44-2037-a0b2cc34c076/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg',
    badgeText: 'LIV',
  },
  {
    id: 'yupptvfast',
    name: 'Yupp TV',
    shortName: 'YuppTV',
    color: '#FFFFFF',
    bgColor: '#E11D48',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2b/75/86/2b7586a8-74d0-c6a9-111d-046902598b27/AppIcon-0-0-1x_U007emarketing-0-8-0-sRGB-85-220.png/512x512bb.jpg',
    badgeText: 'YUPP',
  },
  {
    id: 'zee5',
    name: 'Zee5 India',
    shortName: 'ZEE5',
    color: '#FFFFFF',
    bgColor: '#7E22CE',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5b/ac/8e/5bac8eb7-7003-ce10-6a88-be3edca1bd9d/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/512x512bb.jpg',
    badgeText: 'ZEE5',
  },
  {
    id: 'dangalplay',
    name: 'Dangal Play',
    shortName: 'Dangal',
    color: '#FFFFFF',
    bgColor: '#EA580C',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/02/9a/72/029a7295-3949-e128-786c-6edb729f10c7/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg',
    badgeText: 'DP',
  },
  {
    id: 'india',
    name: 'Indian TV',
    shortName: 'India TV',
    color: '#FFFFFF',
    bgColor: '#0284C7',
    logo: 'https://ui-avatars.com/api/?name=IN+TV&background=0284C7&color=FFFFFF&size=256&bold=true&font-size=0.36',
    badgeText: 'IN TV',
  },
  {
    id: 'distro',
    name: 'Distro TV',
    shortName: 'DistroTV',
    color: '#FFFFFF',
    bgColor: '#0F766E',
    logo: 'https://ui-avatars.com/api/?name=DISTRO&background=0F766E&color=FFFFFF&size=256&bold=true&font-size=0.28',
    badgeText: 'DISTRO',
  },
  {
    id: 'strx',
    name: 'STRX Live',
    shortName: 'STRX',
    color: '#FFFFFF',
    bgColor: '#4338CA',
    logo: 'https://ui-avatars.com/api/?name=STRX&background=4338CA&color=FFFFFF&size=256&bold=true&font-size=0.34',
    badgeText: 'STRX',
  },
  {
    id: 'aynaott',
    name: 'AynaOTT',
    shortName: 'Ayna',
    color: '#FFFFFF',
    bgColor: '#0EA5E9',
    logo: 'https://cloudtv.akamaized.net/anyott/images/CMS_BD/e669d5a1-5d1b-4583-9832-aff70bdfd893_180x180_e18f5d1e-879c-44e1-b50f-863b724b665d.png',
    badgeText: 'AYNA',
  },
  {
    id: 'freetv',
    name: 'Free-TV',
    shortName: 'Free-TV',
    color: '#FFFFFF',
    bgColor: '#15803D',
    logo: 'https://ui-avatars.com/api/?name=FREE+TV&background=15803D&color=FFFFFF&size=256&bold=true&font-size=0.3',
    badgeText: 'FREE',
  },
  {
    id: 'global',
    name: 'IPTV-Org',
    shortName: 'IPTV',
    color: '#FFFFFF',
    bgColor: '#334155',
    logo: 'https://ui-avatars.com/api/?name=IPTV&background=334155&color=FFFFFF&size=256&bold=true&font-size=0.34',
    badgeText: 'IPTV',
  },
];

// User-provided resources
export const JIOTV_PLAYLIST_URL = 'https://premiumplugx.net/playlist.m3u';
export const ZEE5_API_URL = 'https://zee5api.broshoeb58.workers.dev/';
export const SONYLIV_API_URL = 'https://sonylifetime.streamxlivenow.workers.dev/';
export const AYNAOTT_API_URL =
  'https://raw.githubusercontent.com/byte-capsule/AynaOTT-Hls-Fetcher/main/AynaOTT_Hls_links_Static.Json';

// Verified public M3U sources (IPTV-Org index, Free-TV, YuppTV, Dangal Play, STRX, Distro)
const M3U_SOURCES = [
  { id: 'india', name: 'Indian TV', url: 'https://iptv-org.github.io/iptv/countries/in.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
  { id: 'yupptvfast', name: 'Yupp TV', url: 'https://raw.githubusercontent.com/incognitobrothers/YuppTV-Hls-Fetcher/main/yupptvfast.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
  { id: 'dangalplay', name: 'Dangal Play', url: 'https://raw.githubusercontent.com/kunwarxshashank/rogplay_addons/main/livetv/data/dangalplay.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
  { id: 'strx', name: 'STRX Live', url: 'https://raw.githubusercontent.com/pocket-tamil/m3u_source/main/strx.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
  { id: 'sports', name: 'Sports', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u', defaultCountry: 'int', defaultCategory: 'Sports' },
  { id: 'news', name: 'News', url: 'https://iptv-org.github.io/iptv/categories/news.m3u', defaultCountry: 'int', defaultCategory: 'News' },
  { id: 'movies', name: 'Movies', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u', defaultCountry: 'int', defaultCategory: 'Movies' },
  { id: 'music', name: 'Music', url: 'https://iptv-org.github.io/iptv/categories/music.m3u', defaultCountry: 'int', defaultCategory: 'Music' },
  { id: 'kids', name: 'Kids', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u', defaultCountry: 'int', defaultCategory: 'Kids' },
  { id: 'documentary', name: 'Documentary', url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u', defaultCountry: 'int', defaultCategory: 'Documentary' },
  { id: 'distro', name: 'Distro TV', url: 'https://www.apsattv.com/distro.m3u', defaultCountry: 'us', defaultCategory: 'Entertainment' },
  { id: 'freetv', name: 'Free-TV', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8', defaultCountry: 'int', defaultCategory: 'Entertainment' },
  { id: 'global', name: 'IPTV-Org', url: 'https://iptv-org.github.io/iptv/index.m3u', defaultCountry: 'int', defaultCategory: 'Entertainment', maxItems: 600 },
];

const FAV_STORAGE_KEY = 'ava_fav_live_channels';
const CUSTOM_STORAGE_KEY = 'ava_custom_live_channels';
const REMOTE_CACHE_KEY = 'ava_live_remote_cache_v2';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours cache TTL

let bundledJioCache: LiveChannel[] | null = null;
let cachedChannels: LiveChannel[] | null = null;
let lastFetchedAt = 0;
let inFlightFetch: Promise<{ channels: LiveChannel[]; sourceCounts: Record<string, number> }> | null = null;

export function fallbackAvatarUrl(name: string): string {
  const safe = (name || 'TV').trim().slice(0, 24);
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(safe)}&background=1C1C1E&color=FFFFFF&size=256&bold=true&font-size=0.35`;
}

export function normalizeChannelKey(name: string, fallbackId?: string): string {
  const cleaned = (name || '')
    .toLowerCase()
    .replace(/\(\s*\d+p\s*\)/g, '')
    .replace(/\[\s*[^\]]*geo[^\]]*\]/gi, '')
    .replace(/\b(hd|fhd|uhd|sd|4k|live|backup|alt|gb|in)\b/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
  return cleaned || (fallbackId || '').toLowerCase().trim();
}

export function withAuthTokenUrl(url: string, cookie?: string): string {
  if (!url || !cookie) return url;
  if (url.includes('__hdnea__=')) return url;
  const match = String(cookie).match(/__hdnea__=([^;\s]+)/);
  if (!match) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}__hdnea__=${match[1]}`;
}

export function buildStreamHeaders(ch: Pick<LiveChannel, 'userAgent' | 'cookie' | 'headers'>): Record<string, string> {
  const out: Record<string, string> = { ...(ch.headers || {}) };
  if (ch.userAgent && !out['User-Agent']) out['User-Agent'] = ch.userAgent;
  if (ch.cookie && !out['Cookie']) out['Cookie'] = ch.cookie;
  return out;
}

function fastAlphaCompare(a: string, b: string): number {
  const la = (a || '').toLowerCase();
  const lb = (b || '').toLowerCase();
  return la < lb ? -1 : la > lb ? 1 : 0;
}

export function getBundledJioTvChannels(): LiveChannel[] {
  if (bundledJioCache) return bundledJioCache;

  bundledJioCache = JIOTV_CHANNELS.map((item) => {
    const cookie = item.ck || JIOTV_DEFAULT_COOKIE;
    const userAgent = item.ua || JIOTV_DEFAULT_USER_AGENT;
    const headers: Record<string, string> = {};
    if (userAgent) headers['User-Agent'] = userAgent;
    if (cookie) headers['Cookie'] = cookie;

    const authedUrl = withAuthTokenUrl(item.u, cookie);
    const firstPair = item.k ? Object.entries(item.k)[0] : undefined;

    return {
      id: `jiotv-${item.id}`,
      name: item.n,
      logo: item.l || fallbackAvatarUrl(item.n),
      category: item.g || 'Entertainment',
      country: 'in',
      languages: [item.lg || 'hin'],
      source: 'jiotv',
      sourceName: 'Jio TV',
      url: authedUrl,
      urls: [authedUrl],
      streamCount: 1,
      isMpd: Boolean(item.m || /\.mpd(\?|$)/i.test(item.u)),
      clearKeys: item.k,
      drm: firstPair ? { keyId: firstPair[0], key: firstPair[1] } : undefined,
      cookie,
      userAgent,
      headers,
    };
  }).sort((a, b) => fastAlphaCompare(a.name, b.name));

  return bundledJioCache;
}

export function getBundledDangalPlayChannels(): LiveChannel[] {
  const items = [
    {
      id: 'dangalplay-dangal',
      name: 'Dangal',
      logo: 'https://dangaplay-json.s3.ap-south-1.amazonaws.com/Dangal_16x9.jpg',
      category: 'Entertainment',
      languages: ['hin'],
      url: 'https://live-dangal.akamaized.net/liveabr/playlist.m3u8',
    },
    {
      id: 'dangalplay-dangal2',
      name: 'Dangal 2',
      logo: 'https://dangaplay-json.s3.ap-south-1.amazonaws.com/Dangal2_16x9.jpg',
      category: 'Entertainment',
      languages: ['hin'],
      url: 'https://live-dangal2.akamaized.net/liveabr/playlist.m3u8',
    },
    {
      id: 'dangalplay-enterr10bangla',
      name: 'Enterr10 Bangla',
      logo: 'https://dangaplay-json.s3.ap-south-1.amazonaws.com/entree10_16x9.jpg',
      category: 'Entertainment',
      languages: ['ben'],
      url: 'https://live-bangla.akamaized.net/liveabr/playlist.m3u8',
    },
    {
      id: 'dangalplay-bhojpuricinema',
      name: 'Bhojpuri Cinema',
      logo: 'https://dangaplay-json.s3.ap-south-1.amazonaws.com/BhojpuriCinema_16x9.jpg',
      category: 'Movies',
      languages: ['bho'],
      url: 'https://live-bhojpuri.akamaized.net/liveabr/playlist.m3u8',
    },
  ];
  return items.map((it) => ({
    id: it.id,
    name: it.name,
    logo: it.logo,
    category: it.category,
    country: 'in',
    languages: it.languages,
    source: 'dangalplay',
    sourceName: 'Dangal Play',
    url: it.url,
    urls: [it.url],
    streamCount: 1,
    isMpd: false,
  }));
}

export function getCachedChannelCounts(channels: LiveChannel[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const c of channels) {
    if (Array.isArray(c.streams) && c.streams.length > 0) {
      const seen = new Set<string>();
      for (const s of c.streams) {
        if (s.source && !seen.has(s.source)) {
          seen.add(s.source);
          counts[s.source] = (counts[s.source] || 0) + 1;
        }
      }
    } else if (c.source) {
      counts[c.source] = (counts[c.source] || 0) + 1;
    }
  }
  return counts;
}

export async function getPersistentLiveCache(): Promise<{
  channels: LiveChannel[];
  sourceCounts: Record<string, number>;
  isStale: boolean;
} | null> {
  try {
    const raw = await AsyncStorage.getItem(REMOTE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.remote) || typeof parsed?.savedAt !== 'number') return null;

    const jio = getBundledJioTvChannels();
    const merged = [...jio, ...parsed.remote].sort((a, b) =>
      fastAlphaCompare(a.name, b.name)
    );
    cachedChannels = merged;
    lastFetchedAt = parsed.savedAt;
    return {
      channels: merged,
      sourceCounts: getCachedChannelCounts(merged),
      isStale: Date.now() - parsed.savedAt > CACHE_TTL_MS,
    };
  } catch {
    return null;
  }
}

async function savePersistentRemoteCache(remoteChannels: LiveChannel[]): Promise<void> {
  try {
    // Store up to 1,800 merged remote channels so AsyncStorage stays fast & compact
    const payload = {
      savedAt: Date.now(),
      remote: remoteChannels.slice(0, 1800),
    };
    await AsyncStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Do NOT pass forbidden browser headers like User-Agent so fetch works cleanly on Web & Mobile
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: '*/*',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export function parseM3uText(
  text: string,
  meta: {
    sourceId: string;
    sourceName: string;
    defaultCountry?: string;
    defaultCategory?: string;
    isCustom?: boolean;
  }
): LiveChannel[] {
  if (!text || typeof text !== 'string') return [];
  const lines = text.split(/\r?\n/);
  const list: LiveChannel[] = [];
  let attrs: Record<string, string> = {};
  let name = '';
  let manifestType = '';
  let clearKeys: Record<string, string> = {};
  let userAgent = '';
  let cookie = '';
  let extraHeaders: Record<string, string> = {};

  const resetItemMeta = () => {
    attrs = {};
    name = '';
    manifestType = '';
    clearKeys = {};
    userAgent = '';
    cookie = '';
    extraHeaders = {};
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      resetItemMeta();
      const parts = line.match(/([a-zA-Z0-9_-]+)="([^"]*)"/g);
      if (parts) {
        for (const p of parts) {
          const idx = p.indexOf('=');
          if (idx !== -1) {
            attrs[p.slice(0, idx).toLowerCase()] = p.slice(idx + 1).replace(/^"|"$/g, '');
          }
        }
      }
      const comma = line.lastIndexOf(',');
      name = comma !== -1 ? line.slice(comma + 1).trim() : 'Channel';
    } else if (line.startsWith('#KODIPROP:')) {
      const prop = line.slice('#KODIPROP:'.length);
      if (prop.startsWith('inputstream.adaptive.manifest_type=')) {
        manifestType = prop.split('=').slice(1).join('=').trim().toLowerCase();
      } else if (prop.startsWith('inputstream.adaptive.license_key=')) {
        const val = prop.slice('inputstream.adaptive.license_key='.length).trim();
        // Support multi-key ClearKey format: kid1:key1,kid2:key2
        for (const pair of val.split(',')) {
          const [kid, key] = pair.split(':').map((s) => (s || '').trim());
          if (kid && key && /^[a-f0-9]{16,}$/i.test(kid) && /^[a-f0-9]{16,}$/i.test(key)) {
            clearKeys[kid.toLowerCase()] = key.toLowerCase();
          }
        }
      }
    } else if (line.startsWith('#EXTVLCOPT:')) {
      const opt = line.slice('#EXTVLCOPT:'.length);
      if (opt.toLowerCase().startsWith('http-user-agent=')) {
        userAgent = opt.slice('http-user-agent='.length).trim();
      } else if (opt.toLowerCase().startsWith('http-referrer=')) {
        extraHeaders['Referer'] = opt.slice('http-referrer='.length).trim();
      } else if (opt.toLowerCase().startsWith('http-origin=')) {
        extraHeaders['Origin'] = opt.slice('http-origin='.length).trim();
      }
    } else if (line.startsWith('#EXTHTTP:')) {
      try {
        const obj = JSON.parse(line.slice('#EXTHTTP:'.length).trim());
        if (obj && typeof obj === 'object') {
          if (typeof obj.cookie === 'string') cookie = obj.cookie;
          for (const [k, v] of Object.entries(obj)) {
            if (typeof v === 'string' && k.toLowerCase() !== 'cookie') {
              extraHeaders[k] = v;
            }
          }
        }
      } catch {
        // ignore invalid json
      }
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
      const cleanName = (name || attrs['tvg-name'] || `Channel ${list.length + 1}`).trim();
      const rawLang = (attrs['tvg-language'] || '').toLowerCase();
      const languages = rawLang
        ? rawLang
            .split(/[;,/]/)
            .map((l) => l.trim())
            .filter(Boolean)
        : inferLanguages(cleanName);
      const logo = attrs['tvg-logo']?.trim() || fallbackAvatarUrl(cleanName);
      const category = attrs['group-title']?.trim() || meta.defaultCategory || 'Entertainment';
      const country = (attrs['tvg-country'] || meta.defaultCountry || 'int').toLowerCase();
      const hasClearKeys = Object.keys(clearKeys).length > 0;
      const firstPair = hasClearKeys ? Object.entries(clearKeys)[0] : undefined;
      const headers: Record<string, string> = { ...extraHeaders };
      if (userAgent) headers['User-Agent'] = userAgent;
      if (cookie) headers['Cookie'] = cookie;

      list.push({
        id: attrs['tvg-id'] || `${meta.sourceId}-${list.length}-${normalizeChannelKey(cleanName)}`,
        name: cleanName,
        logo,
        category,
        country,
        languages,
        source: meta.sourceId,
        sourceName: meta.sourceName,
        url: line,
        urls: [line],
        streamCount: 1,
        isMpd: manifestType === 'mpd' || /\.mpd(\?|$)/i.test(line),
        clearKeys: hasClearKeys ? { ...clearKeys } : undefined,
        drm: firstPair ? { keyId: firstPair[0], key: firstPair[1] } : undefined,
        cookie: cookie || undefined,
        userAgent: userAgent || undefined,
        headers: Object.keys(headers).length > 0 ? headers : undefined,
        isCustom: meta.isCustom,
      });

      resetItemMeta();
    }
  }

  return list;
}

function inferCategory(name: string, group?: string): string {
  const hay = `${name} ${group || ''}`.toLowerCase();
  if (/news|aaj tak|ndtv|india today|zee news|business|hindustan|republic|tv9|cnn|bbc/.test(hay)) return 'News';
  if (/sport|cricket|football|ten |sony ten|star sports|espn|fox sport|euro/.test(hay)) return 'Sports';
  if (/movie|cinema|pictures|bollywood|max|plex|talkies|flix|hbo|action/.test(hay)) return 'Movies';
  if (/music|mtv|zing|9xm|b4u music|mastiii|hits|beats/.test(hay)) return 'Music';
  if (/kids|cartoon|nick|pogo|disney|hungama|discovery kids|anim/.test(hay)) return 'Kids';
  if (/devotional|aasth|sanskar|bhakti|satsang|peace|god/.test(hay)) return 'Devotional';
  if (/discovery|history|nat geo|animal|science|tlc|doc|infotainment/.test(hay)) return 'Infotainment';
  return group || 'Entertainment';
}

function inferLanguages(name: string): string[] {
  const n = name.toLowerCase();
  const langs: string[] = [];
  if (/tamil|sun tv|vijay|zee tamil/.test(n)) langs.push('tam');
  if (/telugu|gemini|maa|zee telugu|etv telugu/.test(n)) langs.push('tel');
  if (/marathi|zee marathi|sony marathi|star pravah/.test(n)) langs.push('mar');
  if (/bangla|bengali|zee bangla|star jalsha/.test(n)) langs.push('ben');
  if (/kannada|zee kannada|udaya|colors kannada/.test(n)) langs.push('kan');
  if (/malayalam|asianet|mazhavil|surya/.test(n)) langs.push('mal');
  if (/punjabi|ptc|mh1/.test(n)) langs.push('pan');
  if (/gujarati|sandesh|tv9 guj|abp asmita/.test(n)) langs.push('guj');
  if (/odia|oriya|tarang|otv/.test(n)) langs.push('ori');
  if (/bhojpuri/.test(n)) langs.push('bho');
  if (/urdu/.test(n)) langs.push('urd');
  if (/assamese|prag/.test(n)) langs.push('asm');
  if (/english|cnn|bbc|hbo|discovery|tlc|shorts|korean/.test(n)) langs.push('eng');
  if (langs.length === 0) langs.push('hin');
  return langs;
}

export const OFFICIAL_SONYLIV_LOGO =
  'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/11/1d/5d/111d5d32-39bb-6b44-2037-a0b2cc34c076/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg';

export function shouldUseWebProxy(): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  const host = window.location.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  ) {
    return false; // Expo Metro dev server does not expose /api/proxy
  }
  return true;
}

export function getWebStreamUrl(url: string): string {
  if (!url) return url;
  if (shouldUseWebProxy() && !/\.mpd(\?|$)/i.test(url)) {
    return `/api/proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

async function fetchSonyLivChannels(): Promise<LiveChannel[]> {
  try {
    const res = await fetchWithTimeout(SONYLIV_API_URL, 9000);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.channels) ? data.channels : [];
    return list
      .filter((ch: any) => ch?.stream_url)
      .map((ch: any) => {
        const name = String(ch.name || ch.slug || 'Sony LIV').trim();
        return {
          id: `sonyliv-${ch.id || ch.slug || normalizeChannelKey(name)}`,
          name,
          logo: ch.logo || OFFICIAL_SONYLIV_LOGO,
          category: inferCategory(name, ch.group),
          country: 'in',
          languages: inferLanguages(name),
          source: 'sonyliv',
          sourceName: 'Sony LIV',
          url: ch.stream_url,
          urls: [ch.stream_url],
          streamCount: 1,
          isMpd: /\.mpd(\?|$)/i.test(ch.stream_url),
        } as LiveChannel;
      });
  } catch {
    return [];
  }
}

async function fetchZee5Channels(): Promise<LiveChannel[]> {
  try {
    const res = await fetchWithTimeout(ZEE5_API_URL, 9000);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.results) ? data.results : [];
    return list
      .filter((ch: any) => ch?.m3u8 || ch?.id)
      .map((ch: any, idx: number) => {
        const name = String(ch.name || `ZEE5 Channel ${idx + 1}`).trim();
        const streamUrl = String(ch.m3u8 || ch.id).trim();
        const isMpd = /\.mpd(\?|$)/i.test(streamUrl);
        const hasKeys =
          isMpd && ch.id1 && ch.id2 && /^[a-f0-9]{16,}$/i.test(ch.id1) && /^[a-f0-9]{16,}$/i.test(ch.id2);
        const clearKeys = hasKeys ? { [ch.id1.toLowerCase()]: ch.id2.toLowerCase() } : undefined;
        return {
          id: `zee5-${idx}-${normalizeChannelKey(name)}`,
          name,
          logo: ch.logo || fallbackAvatarUrl(name),
          category: inferCategory(name, 'Zee5 India'),
          country: 'in',
          languages: inferLanguages(name),
          source: 'zee5',
          sourceName: 'Zee5 India',
          url: streamUrl,
          urls: [streamUrl],
          streamCount: 1,
          isMpd,
          clearKeys,
          drm: hasKeys ? { keyId: ch.id1, key: ch.id2 } : undefined,
        } as LiveChannel;
      });
  } catch {
    return [];
  }
}

async function fetchAynaOttChannels(): Promise<LiveChannel[]> {
  try {
    const res = await fetchWithTimeout(AYNAOTT_API_URL, 9000);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.channels) ? data.channels : [];
    return list
      .filter((ch: any) => ch?.link && /^https?:\/\//i.test(ch.link))
      .map((ch: any, idx: number) => {
        const name = String(ch.name || `AynaOTT ${idx + 1}`).trim();
        const referer = ch?.headers?.referer || ch?.headers?.Referer || 'https://watch.aynaott.com/';
        return {
          id: `aynaott-${ch.id ?? idx}-${normalizeChannelKey(name)}`,
          name,
          logo: ch.logo || fallbackAvatarUrl(name),
          category: inferCategory(name, ch.category_name === 'AynaoOTT' ? 'Entertainment' : ch.category_name),
          country: 'bd',
          languages: inferLanguages(name),
          source: 'aynaott',
          sourceName: 'AynaOTT',
          url: ch.link,
          urls: [ch.link],
          streamCount: 1,
          isMpd: false,
          headers: { Referer: referer },
        } as LiveChannel;
      });
  } catch {
    return [];
  }
}

async function fetchM3uSource(src: (typeof M3U_SOURCES)[number]): Promise<LiveChannel[]> {
  try {
    const res = await fetchWithTimeout(src.url, 8500);
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.includes('#EXTM3U') && !text.includes('#EXTINF')) return [];
    const parsed = parseM3uText(text, {
      sourceId: src.id,
      sourceName: src.name,
      defaultCountry: src.defaultCountry,
      defaultCategory: src.defaultCategory,
    });
    const maxItems = (src as any).maxItems;
    return typeof maxItems === 'number' ? parsed.slice(0, maxItems) : parsed;
  } catch {
    return [];
  }
}

export async function fetchAllLiveChannels(forceRefresh = false): Promise<{
  channels: LiveChannel[];
  sourceCounts: Record<string, number>;
}> {
  // Tier 1: instant in-memory cache
  if (!forceRefresh && cachedChannels && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
    return { channels: cachedChannels, sourceCounts: getCachedChannelCounts(cachedChannels) };
  }

  // Deduplicate concurrent cold-start refreshes
  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    // Tier 2: persistent AsyncStorage cache check when not forcing refresh
    if (!forceRefresh) {
      const disk = await getPersistentLiveCache();
      if (disk && !disk.isStale) {
        return { channels: disk.channels, sourceCounts: disk.sourceCounts };
      }
    }

    const jioChannels = getBundledJioTvChannels();

    const [sonyRes, zeeRes, aynaRes, ...m3uResults] = await Promise.allSettled([
      fetchSonyLivChannels(),
      fetchZee5Channels(),
      fetchAynaOttChannels(),
      ...M3U_SOURCES.map((src) => fetchM3uSource(src)),
    ]);

    const rawRemote: LiveChannel[] = [...getBundledDangalPlayChannels()];
    if (sonyRes.status === 'fulfilled') rawRemote.push(...sonyRes.value);
    if (zeeRes.status === 'fulfilled') rawRemote.push(...zeeRes.value);
    if (aynaRes.status === 'fulfilled') rawRemote.push(...aynaRes.value);
    for (const r of m3uResults) {
      if (r.status === 'fulfilled') rawRemote.push(...r.value);
    }

    // Merge ALL channels with the same normalized name (including JioTV + Sony LIV + Zee5 + M3U!)
    // so every duplicate name's alternate URL becomes a real fallback stream with its own DRM/headers.
    const mergedMap = new Map<string, LiveChannel>();
    const allIncoming = [...jioChannels, ...rawRemote];

    const toVariant = (ch: LiveChannel): StreamVariant => ({
      url: ch.url,
      source: ch.source,
      sourceName: ch.sourceName,
      isMpd: ch.isMpd,
      drm: ch.drm,
      clearKeys: ch.clearKeys,
      cookie: ch.cookie,
      userAgent: ch.userAgent,
      headers: ch.headers,
    });

    for (const ch of allIncoming) {
      if (!ch.url) continue;
      const key = normalizeChannelKey(ch.name, ch.id);
      if (!key) continue;

      if (!mergedMap.has(key)) {
        const variant = toVariant(ch);
        mergedMap.set(key, {
          ...ch,
          urls: [ch.url],
          streams: [variant],
          streamCount: 1,
        });
      } else {
        const existing = mergedMap.get(key)!;
        const existingStreams = existing.streams || [toVariant(existing)];
        if (!existing.urls.includes(ch.url)) {
          const variant = toVariant(ch);
          // Prefer playable HLS (.m3u8) ahead of DASH (.mpd) for faster autoplay & broader compatibility
          if (existing.isMpd && !ch.isMpd) {
            existing.urls.unshift(ch.url);
            existingStreams.unshift(variant);
            existing.url = ch.url;
            existing.isMpd = false;
            existing.drm = ch.drm;
            existing.clearKeys = ch.clearKeys;
            existing.cookie = ch.cookie;
            existing.userAgent = ch.userAgent;
            existing.headers = ch.headers;
          } else {
            existing.urls.push(ch.url);
            existingStreams.push(variant);
          }
          existing.streams = existingStreams;
          existing.streamCount = existing.urls.length;
        }
        if (existing.logo.includes('ui-avatars') && ch.logo && !ch.logo.includes('ui-avatars')) {
          existing.logo = ch.logo;
        }
        if (!existing.clearKeys && ch.clearKeys) {
          existing.clearKeys = ch.clearKeys;
        }
        if (!existing.drm && ch.drm) {
          existing.drm = ch.drm;
        }
      }
    }

    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      fastAlphaCompare(a.name, b.name)
    );
    const remoteFinal = merged.filter((c) => c.source !== 'jiotv');
    if (remoteFinal.length > 0) {
      savePersistentRemoteCache(remoteFinal).catch(() => {});
    }

    const finalCounts = getCachedChannelCounts(merged);
    cachedChannels = merged;
    lastFetchedAt = Date.now();

    return { channels: merged, sourceCounts: finalCounts };
  })().finally(() => {
    inFlightFetch = null;
  });

  return inFlightFetch;
}

export async function loadCustomPlaylistFromUrl(inputUrl: string): Promise<LiveChannel[]> {
  const cleanUrl = inputUrl.trim().replace(/^h\s+ttp/i, 'http');
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Please enter a valid http:// or https:// URL.');
  }

  // Direct stream URL (.m3u8 / .mpd / .mp4 / .ts / .mkv / .webm)
  if (/\.(m3u8|mpd|mp4|ts|mkv|webm|flv)(\?|$)/i.test(cleanUrl)) {
    const fileName = cleanUrl.split('/').pop()?.split('?')[0] || 'Custom Stream';
    const name =
      decodeURIComponent(fileName.replace(/\.(m3u8|mpd|mp4|ts|mkv|webm|flv)$/i, '')).replace(/[-_]+/g, ' ') ||
      'Custom Stream';
    return [
      {
        id: `custom-direct-${Date.now()}`,
        name,
        logo: fallbackAvatarUrl(name),
        category: 'Custom',
        country: 'ext',
        languages: ['eng'],
        source: 'custom',
        sourceName: 'Custom Stream',
        url: cleanUrl,
        urls: [cleanUrl],
        streamCount: 1,
        isMpd: /\.mpd(\?|$)/i.test(cleanUrl),
        isCustom: true,
      },
    ];
  }

  // Fetch as M3U playlist or JSON API
  const res = await fetchWithTimeout(cleanUrl, 12000);
  if (!res.ok) {
    throw new Error(`Server returned HTTP ${res.status}. The playlist may be offline or blocked.`);
  }
  const text = await res.text();
  if (text.includes('#EXTM3U') || text.includes('#EXTINF')) {
    const parsed = parseM3uText(text, {
      sourceId: 'custom',
      sourceName: 'Custom Playlist',
      defaultCountry: 'ext',
      defaultCategory: 'Custom',
      isCustom: true,
    });
    if (parsed.length === 0) {
      throw new Error('Playlist parsed, but no playable streams were found.');
    }
    return parsed;
  }

  // Support JSON playlist format (like Sony LIV / Zee5 workers)
  try {
    const json = JSON.parse(text);
    const items = Array.isArray(json?.channels)
      ? json.channels
      : Array.isArray(json?.results)
      ? json.results
      : Array.isArray(json)
      ? json
      : [];
    const parsed: LiveChannel[] = items
      .filter((it: any) => it?.stream_url || it?.url || it?.m3u8 || it?.id?.startsWith?.('http'))
      .map((it: any, i: number) => {
        const streamUrl = String(it.stream_url || it.url || it.m3u8 || it.id).trim();
        const name = String(it.name || `Custom Channel ${i + 1}`).trim();
        const hasKeys =
          it.id1 && it.id2 && /^[a-f0-9]{16,}$/i.test(it.id1) && /^[a-f0-9]{16,}$/i.test(it.id2);
        return {
          id: `custom-json-${i}-${Date.now()}`,
          name,
          logo: it.logo || fallbackAvatarUrl(name),
          category: it.group || it.category || 'Custom',
          country: 'ext',
          languages: inferLanguages(name),
          source: 'custom',
          sourceName: 'Custom Playlist',
          url: streamUrl,
          urls: [streamUrl],
          streamCount: 1,
          isMpd: /\.mpd(\?|$)/i.test(streamUrl),
          clearKeys: hasKeys ? { [it.id1.toLowerCase()]: it.id2.toLowerCase() } : undefined,
          drm: hasKeys ? { keyId: it.id1, key: it.id2 } : undefined,
          isCustom: true,
        };
      });
    if (parsed.length > 0) return parsed;
  } catch {
    // not JSON
  }

  throw new Error('No playable M3U or JSON streams found at that URL.');
}

export async function getSavedFavorites(): Promise<LiveChannel[]> {
  try {
    const raw = await AsyncStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(list: LiveChannel[]): Promise<void> {
  try {
    await AsyncStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}

export async function getSavedCustomChannels(): Promise<LiveChannel[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCustomChannels(list: LiveChannel[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {
    // ignore storage errors
  }
}

export function buildXtreamUrl(host: string, username: string, password: string): string {
  const cleanHost = host.trim().replace(/^h\s+ttp/i, 'http').replace(/\/+$/, '');
  return `${cleanHost}/get.php?username=${encodeURIComponent(username.trim())}&password=${encodeURIComponent(password.trim())}&type=m3u_plus`;
}
