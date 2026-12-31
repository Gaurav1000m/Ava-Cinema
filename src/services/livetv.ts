import AsyncStorage from '@react-native-async-storage/async-storage';
import { safeStorageSet } from '../utils/safeStorage';
import { Platform } from 'react-native';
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
  metadataUrl?: string;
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
  metadataUrl?: string;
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
  localLogo?: any;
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
    localLogo: require('../../assets/streamers/indian_tv.jpg'),
    badgeText: 'IN TV',
  },
  {
    id: 'distro',
    name: 'Distro TV',
    shortName: 'DistroTV',
    color: '#FFFFFF',
    bgColor: '#0F766E',
    localLogo: require('../../assets/streamers/distro_tv.jpg'),
    badgeText: 'DISTRO',
  },
  {
    id: 'strx',
    name: 'STRX Live',
    shortName: 'STRX',
    color: '#FFFFFF',
    bgColor: '#4338CA',
    localLogo: require('../../assets/streamers/strx_live.jpg'),
    badgeText: 'STRX',
  },
  {
    id: 'freetv',
    name: 'Free-TV',
    shortName: 'Free-TV',
    color: '#FFFFFF',
    bgColor: '#15803D',
    logo: 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a1/c2/93/a1c293ff-c7c3-6642-108d-04c82f6400d5/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg',
    badgeText: 'FREE',
  },
  {
    id: 'global',
    name: 'IPTV-Org',
    shortName: 'IPTV',
    color: '#FFFFFF',
    bgColor: '#334155',
    localLogo: require('../../assets/streamers/iptv_org.jpg'),
    badgeText: 'IPTV',
  },
];

// User-provided resources
export const JIOTV_PLAYLIST_URL = 'https://premiumplugx.net/playlist.m3u';
export const ZEE5_API_URL = 'https://zee5api.broshoeb58.workers.dev/';
export const SONYLIV_API_URL = 'https://sonylifetime.streamxlivenow.workers.dev/';

// Verified public M3U sources (IPTV-Org, Samsung TV Plus IN, Free-TV, YuppTV, Dangal Play, STRX, Distro/FAST)
const M3U_SOURCES = [
  { id: 'india', name: 'Indian TV', url: 'https://iptv-org.github.io/iptv/countries/in.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
  { id: 'india', name: 'Indian TV', url: 'https://raw.githubusercontent.com/BuddyChewChew/app-m3u-generator/main/playlists/samsungtvplus_in.m3u', defaultCountry: 'in', defaultCategory: 'Entertainment' },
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
  { id: 'distro', name: 'Distro TV', url: 'https://www.apsattv.com/xumo.m3u', defaultCountry: 'us', defaultCategory: 'Entertainment', maxItems: 200 },
  { id: 'freetv', name: 'Free-TV', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8', defaultCountry: 'int', defaultCategory: 'Entertainment', maxItems: 220, prioritizeGroups: /India|USA|UK|International|News|Sports|Movies|Music/i },
  { id: 'global', name: 'IPTV-Org', url: 'https://iptv-org.github.io/iptv/countries/us.m3u', defaultCountry: 'us', defaultCategory: 'Entertainment', maxItems: 300 },
  { id: 'global', name: 'IPTV-Org', url: 'https://iptv-org.github.io/iptv/index.m3u', defaultCountry: 'int', defaultCategory: 'Entertainment', maxItems: 300, timeoutMs: 16000 },
];

const FAV_STORAGE_KEY = 'ava_fav_live_channels';
const CUSTOM_STORAGE_KEY = 'ava_custom_live_channels';
const CUSTOM_SOURCES_KEY = 'ava_custom_sources_v1';
const EXPIRED_PORTALS_KEY = 'ava_expired_portals_v1';
const CUSTOM_CLEARED_KEY = 'ava_custom_cleared_v1';
const OTT_USER_AGENT = 'OTT Navigator/1.7 (Linux;Android 13)';

export const STALKER_USER_AGENT =
  'Mozilla/5.0 (QtEmbedded; U; Linux; C) AppleWebKit/533.3 (KHTML, like Gecko) MAG200 stbapp ver: 2 rev: 250 Safari/533.3';

const MONTHS: Record<string, number> = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2,
  april: 3, apr: 3, may: 4, june: 5, jun: 5, july: 6, jul: 6,
  august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

export function parseExpiryMs(raw?: string | number | null): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    if (raw <= 0) return undefined;
    return raw < 1e12 ? raw * 1000 : raw;
  }
  const str = String(raw).trim();
  if (!str) return undefined;
  if (/^\d+$/.test(str)) {
    const n = parseInt(str, 10);
    return n > 0 ? (n < 1e12 ? n * 1000 : n) : undefined;
  }
  // Parse Stalker date/time e.g. "August 28, 2027, 8:31 pm" or "May 4, 2027, 1:28 pm"
  const m = str.match(
    /([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?:\s*(am|pm))?)?/i
  );
  if (m) {
    const mon = MONTHS[m[1].toLowerCase()];
    if (mon !== undefined) {
      const day = parseInt(m[2], 10);
      const year = parseInt(m[3], 10);
      let hr = m[4] ? parseInt(m[4], 10) : 23;
      const min = m[5] ? parseInt(m[5], 10) : 59;
      const ap = (m[6] || '').toLowerCase();
      if (ap === 'pm' && hr < 12) hr += 12;
      if (ap === 'am' && hr === 12) hr = 0;
      return new Date(year, mon, day, hr, min, 0).getTime();
    }
  }
  const parsed = Date.parse(str);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function formatExpiryDateTime(raw?: number | string | null): string | undefined {
  const ms = parseExpiryMs(raw);
  if (!ms) return undefined;
  try {
    return new Date(ms).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function formatExpiryRemaining(ms?: number): string {
  if (!ms) return '';
  const diff = ms - Date.now();
  if (diff <= 0) return 'Expired';
  const days = Math.floor(diff / 86400000);
  if (days >= 1) return `${days}d left`;
  const hrs = Math.max(1, Math.floor(diff / 3600000));
  return `${hrs}h left`;
}

export function isPortalExpired(expTimestamp?: number, status?: string): boolean {
  if (status && /expired|disabled|banned|blocked|suspended/i.test(status)) {
    return true;
  }
  if (typeof expTimestamp === 'number' && expTimestamp > 0 && expTimestamp <= Date.now()) {
    return true;
  }
  return false;
}

export interface CustomPlaylistSource {
  id: string;
  type: 'xtream' | 'stalker' | 'm3u' | 'direct';
  label: string;
  host?: string;
  username?: string;
  password?: string;
  mac?: string;
  url?: string;
  addedAt: number;
  channelCount?: number;
  status?: string;
  expDate?: string;
  expTimestamp?: number;
  maxConnections?: string;
  activeCons?: string;
}

export const VERIFIED_VIP_PORTALS: CustomPlaylistSource[] = [
  {
    id: 'vip-falcon-xtream',
    type: 'xtream',
    label: 'Falcon IPTV (15.8K)',
    host: 'http://falcon-sa.xyz:80',
    username: '2232112327',
    password: '997B99D9',
    addedAt: 1,
    channelCount: 15822,
    status: 'Active',
    expTimestamp: 1802293920 * 1000,
    expDate: formatExpiryDateTime(1802293920 * 1000),
    maxConnections: '1',
  },
  {
    id: 'vip-vegas-mac',
    type: 'stalker',
    label: 'VegasBaby MAC (16.2K)',
    host: 'http://btc.mining-vegasbaby.com/c',
    mac: '00:1A:79:73:7A:68',
    addedAt: 2,
    channelCount: 16202,
    status: 'Active',
    expTimestamp: parseExpiryMs('August 28, 2027, 8:31 pm'),
    expDate: formatExpiryDateTime('August 28, 2027, 8:31 pm') || 'August 28, 2027, 8:31 pm',
  },
  {
    id: 'vip-xp1-mac',
    type: 'stalker',
    label: 'XP1 TV MAC (4.6K)',
    host: 'http://xp1.tv/c',
    mac: '00:1A:79:01:37:5A',
    addedAt: 3,
    channelCount: 4667,
    status: 'Active',
    expTimestamp: parseExpiryMs('April 12, 2027, 8:34 pm'),
    expDate: formatExpiryDateTime('April 12, 2027, 8:34 pm') || 'April 12, 2027, 8:34 pm',
  },
  {
    id: 'vip-jinbox-mac',
    type: 'stalker',
    label: 'Jinbox MAC (4.6K)',
    host: 'http://iptv.jinbox.nl/c',
    mac: '00:1A:79:7F:20:9A',
    addedAt: 4,
    channelCount: 4667,
    status: 'Active',
    expTimestamp: parseExpiryMs('February 18, 2027, 11:27 am'),
    expDate: formatExpiryDateTime('February 18, 2027, 11:27 am') || 'February 18, 2027, 11:27 am',
  },
];

export interface XtreamAccountMeta {
  host: string;
  status: string;
  expDate?: string;
  expTimestamp?: number;
  maxConnections?: string;
  activeCons?: string;
  totalChannels: number;
}
const REMOTE_CACHE_KEY = 'ava_live_remote_cache_v8';
const OLD_CACHE_KEYS = [
  'ava_live_remote_cache_v1',
  'ava_live_remote_cache_v2',
  'ava_live_remote_cache_v3',
  'ava_live_remote_cache_v4',
  'ava_live_remote_cache_v5',
  'ava_live_remote_cache_v6',
  'ava_live_remote_cache_v7',
];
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

function extractTokenExp(url?: string): number {
  if (!url) return 0;
  const m = url.match(/exp=(\d{9,12})/);
  return m ? parseInt(m[1], 10) : 0;
}

function channelToVariants(ch: LiveChannel): StreamVariant[] {
  if (Array.isArray(ch.streams) && ch.streams.length > 0) {
    return ch.streams;
  }
  const list = Array.isArray(ch.urls) && ch.urls.length > 0 ? ch.urls : [ch.url];
  const unique = Array.from(new Set(list.filter(Boolean)));
  return unique.map((u) => ({
    url: u,
    source: ch.source,
    sourceName: ch.sourceName,
    metadataUrl: ch.metadataUrl,
    isMpd: ch.isMpd ?? /\.mpd(\?|$)/i.test(u),
    drm: ch.drm,
    clearKeys: ch.clearKeys,
    cookie: ch.cookie,
    userAgent: ch.userAgent,
    headers: ch.headers,
  }));
}

export function mergeLiveChannels(incoming: LiveChannel[]): LiveChannel[] {
  const mergedMap = new Map<string, LiveChannel>();

  for (const ch of incoming) {
    if (!ch.url) continue;
    const key = normalizeChannelKey(ch.name, ch.id);
    if (!key) continue;
    const incomingVariants = channelToVariants(ch);
    if (incomingVariants.length === 0) continue;

    if (!mergedMap.has(key)) {
      const primary = incomingVariants[0];
      mergedMap.set(key, {
        ...ch,
        source: primary.source || ch.source,
        sourceName: primary.sourceName || ch.sourceName,
        metadataUrl: primary.metadataUrl ?? ch.metadataUrl,
        url: primary.url,
        urls: incomingVariants.map((v) => v.url),
        streams: [...incomingVariants],
        streamCount: incomingVariants.length,
        isMpd: primary.isMpd,
        drm: primary.drm,
        clearKeys: primary.clearKeys,
        cookie: primary.cookie,
        userAgent: primary.userAgent,
        headers: primary.headers,
      });
    } else {
      const existing = mergedMap.get(key)!;
      const existingStreams = existing.streams || channelToVariants(existing);
      for (const variant of incomingVariants) {
        if (existing.urls.includes(variant.url)) continue;

        const shouldPromoteHls = Boolean(existing.isMpd && !variant.isMpd);
        const shouldPreferHttps = Boolean(
          !existing.isMpd &&
            !variant.isMpd &&
            /^http:\/\//i.test(existing.url) &&
            /^https:\/\//i.test(variant.url)
        );
        const sameFormat = Boolean(existing.isMpd) === Boolean(variant.isMpd);
        const existingExp = extractTokenExp(existing.url);
        const variantExp = extractTokenExp(variant.url);
        const hasNewerToken = Boolean(sameFormat && variantExp > existingExp && variantExp > 0);

        if (shouldPromoteHls || shouldPreferHttps || hasNewerToken) {
          existing.urls.unshift(variant.url);
          existingStreams.unshift(variant);
          existing.url = variant.url;
          existing.source = variant.source || existing.source;
          existing.sourceName = variant.sourceName || existing.sourceName;
          existing.metadataUrl = variant.metadataUrl ?? existing.metadataUrl;
          existing.isMpd = variant.isMpd;
          existing.drm = variant.drm;
          existing.clearKeys = variant.clearKeys;
          existing.cookie = variant.cookie;
          existing.userAgent = variant.userAgent;
          existing.headers = variant.headers;
        } else {
          existing.urls.push(variant.url);
          existingStreams.push(variant);
        }
      }
      existing.streams = existingStreams;
      existing.streamCount = existing.urls.length;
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

  return Array.from(mergedMap.values()).sort((a, b) =>
    fastAlphaCompare(a.name, b.name)
  );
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
    const merged = mergeLiveChannels([...jio, ...parsed.remote]);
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

export async function clearBloatedLiveCaches(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([...OLD_CACHE_KEYS, REMOTE_CACHE_KEY]);
  } catch {
    // ignore
  }
}

const PRIORITY_CACHE_SOURCES = new Set(['sonyliv', 'zee5', 'dangalplay', 'yupptvfast']);

async function savePersistentRemoteCache(remoteChannels: LiveChannel[]): Promise<void> {
  try {
    // Evict legacy bloated caches first to free Android SQLite space
    await AsyncStorage.multiRemove(OLD_CACHE_KEYS).catch(() => {});

    // Always retain priority OTT providers (Sony LIV, ZEE5, Dangal Play, Yupp TV) instead of slicing alphabetically at index 300
    const priority: LiveChannel[] = [];
    const others: LiveChannel[] = [];
    for (const c of remoteChannels) {
      if (PRIORITY_CACHE_SOURCES.has(c.source)) {
        priority.push(c);
      } else {
        others.push(c);
      }
    }
    let limit = Math.max(0, 200 - priority.length);
    let payload = '';
    while (limit >= 0) {
      const selected = [...priority, ...others.slice(0, limit)];
      const compact = selected.map((c) => ({
        id: c.id,
        name: c.name,
        logo: c.logo,
        category: c.category,
        country: c.country,
        languages: c.languages,
        source: c.source,
        sourceName: c.sourceName,
        url: c.url,
        urls: (c.urls || [c.url]).slice(0, 3),
        streamCount: Math.min(c.streamCount || 1, 3),
        metadataUrl: c.metadataUrl || undefined,
        isMpd: c.isMpd || undefined,
        drm: c.drm || undefined,
        clearKeys: c.clearKeys || undefined,
      }));
      payload = JSON.stringify({ savedAt: Date.now(), remote: compact });
      if (payload.length <= 280_000 || limit === 0) break;
      limit = Math.max(0, limit - 40);
    }
    const ok = await safeStorageSet(REMOTE_CACHE_KEY, payload, {
      isCache: true,
      maxChars: 300_000,
    });
    if (!ok) {
      await AsyncStorage.removeItem(REMOTE_CACHE_KEY).catch(() => {});
    }
  } catch {
    // If SQLite is still tight, remove cache so app features (history/watchlist) keep working
    await AsyncStorage.removeItem(REMOTE_CACHE_KEY).catch(() => {});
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

const LANG_NAME_MAP: Record<string, string> = {
  hindi: 'hin',
  english: 'eng',
  tamil: 'tam',
  telugu: 'tel',
  malayalam: 'mal',
  kannada: 'kan',
  bengali: 'ben',
  bangla: 'ben',
  marathi: 'mar',
  punjabi: 'pan',
  gujarati: 'guj',
  odia: 'ori',
  oriya: 'ori',
  bhojpuri: 'bho',
  urdu: 'urd',
  assamese: 'asm',
};

function isDeadPublicStreamUrl(url: string): boolean {
  if (!url) return true;
  if (/d35j504z0x2vu2\.cloudfront\.net/i.test(url)) return true;
  if (/d3s7x6kmqcnb6b\.cloudfront\.net/i.test(url)) return true;
  if (/d1g8wgjurz8via\.cloudfront\.net/i.test(url)) return true;
  if (/stream\.ottlive\.co\.in/i.test(url)) return true;
  if (/tvsen6\.aynaott\.com/i.test(url)) return true;
  if (/d1rc86nwwc9fag\.cloudfront\.net\/vglive-sk-791258/i.test(url)) return true;
  if (/sonylifetime\.streamxlivenow\.workers\.dev\/.+\.m3u8$/i.test(url)) return true;
  return false;
}

function shouldSkipPublicChannel(name: string, url: string): boolean {
  if (isDeadPublicStreamUrl(url)) return true;
  if (/\[geo-blocked\]|\[not 24\/7\]|[ⓈⒼ]/i.test(name)) return true;
  if (/^TEST\d*\b/i.test(name.trim())) return true;
  return false;
}

function parseUrlAndPipeHeaders(rawUrl: string): { url: string; pipeHeaders: Record<string, string> } {
  const pipeIdx = rawUrl.indexOf('|');
  if (pipeIdx === -1) return { url: rawUrl, pipeHeaders: {} };
  const cleanUrl = rawUrl.slice(0, pipeIdx).trim();
  const pipePart = rawUrl.slice(pipeIdx + 1);
  const pipeHeaders: Record<string, string> = {};
  for (const pair of pipePart.split('&')) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const key = pair.slice(0, eq).trim().toLowerCase();
    const val = decodeURIComponent(pair.slice(eq + 1).trim());
    if (key === 'user-agent') pipeHeaders['User-Agent'] = val;
    else if (key === 'referer' || key === 'referrer') pipeHeaders['Referer'] = val;
    else if (key === 'origin') pipeHeaders['Origin'] = val;
    else if (key === 'cookie') pipeHeaders['Cookie'] = val;
  }
  return { url: cleanUrl, pipeHeaders };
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
      const { url: cleanStreamUrl, pipeHeaders } = parseUrlAndPipeHeaders(line);
      const cleanName = (name || attrs['tvg-name'] || `Channel ${list.length + 1}`).trim();
      if (!meta.isCustom && shouldSkipPublicChannel(cleanName, cleanStreamUrl)) {
        resetItemMeta();
        continue;
      }
      const rawLang = (attrs['tvg-language'] || '').toLowerCase();
      const languages = rawLang
        ? rawLang
            .split(/[;,/]/)
            .map((l) => {
              const t = l.trim();
              return LANG_NAME_MAP[t] || t;
            })
            .filter(Boolean)
        : inferLanguages(cleanName);
      const logo = attrs['tvg-logo']?.trim() || fallbackAvatarUrl(cleanName);
      const category = attrs['group-title']?.trim() || meta.defaultCategory || 'Entertainment';
      const country = (attrs['tvg-country'] || meta.defaultCountry || 'int').toLowerCase();
      const hasClearKeys = Object.keys(clearKeys).length > 0;
      const firstPair = hasClearKeys ? Object.entries(clearKeys)[0] : undefined;
      const headers: Record<string, string> = { ...extraHeaders, ...pipeHeaders };
      if (userAgent && !headers['User-Agent']) headers['User-Agent'] = userAgent;
      if (cookie && !headers['Cookie']) headers['Cookie'] = cookie;

      list.push({
        id: attrs['tvg-id'] || `${meta.sourceId}-${list.length}-${normalizeChannelKey(cleanName)}`,
        name: cleanName,
        logo,
        category,
        country,
        languages,
        source: meta.sourceId,
        sourceName: meta.sourceName,
        url: cleanStreamUrl,
        urls: [cleanStreamUrl],
        streamCount: 1,
        isMpd: manifestType === 'mpd' || /\.mpd(\?|$)/i.test(cleanStreamUrl),
        clearKeys: hasClearKeys ? { ...clearKeys } : undefined,
        drm: firstPair ? { keyId: firstPair[0], key: firstPair[1] } : undefined,
        cookie: cookie || pipeHeaders['Cookie'] || undefined,
        userAgent: userAgent || pipeHeaders['User-Agent'] || undefined,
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

const SONY_EXTRA_HLS: Record<string, string[]> = {
  sonyaath: ['https://drk6xq0vhn.gpcdn.net/hls/sony_c1kn7tv9qm3lx5w_720/index.m3u8'],
  sonymax: ['https://drk6xq0vhn.gpcdn.net/hls/set_max_m4fb8dz2wp6kr9s_720/index.m3u8'],
};

async function fetchSonyMetadataWithRetry(metadataUrl: string): Promise<{ url: string; logo: string }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const mr = await fetchWithTimeout(metadataUrl, attempt === 0 ? 7500 : 9500);
      if (mr.ok) {
        const meta = await mr.json();
        const url =
          meta?.channel_url && /^https?:\/\//i.test(meta.channel_url)
            ? String(meta.channel_url).trim()
            : '';
        const logo =
          meta?.channel_logo && /^https?:\/\//i.test(meta.channel_logo)
            ? String(meta.channel_logo).trim()
            : '';
        if (url) return { url, logo };
      }
    } catch {
      // retry once
    }
  }
  return { url: '', logo: '' };
}

async function fetchSonyLivChannels(): Promise<LiveChannel[]> {
  try {
    const res = await fetchWithTimeout(SONYLIV_API_URL, 10000);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.channels) ? data.channels : [];
    const valid = list.filter((ch: any) => ch?.stream_url || ch?.metadata_url);

    // Resolve each channel's metadata_url to its direct dishmt.slivcdn.com master.m3u8
    // (the worker's .m3u8 endpoint returns 404 for relative `hdntl=...` sub-playlists!).
    const resolved = await Promise.allSettled(
      valid.map(async (ch: any) => {
        const name = String(ch.name || ch.slug || 'Sony LIV').trim();
        let directUrl = '';
        let logo = ch.logo || '';
        if (ch.metadata_url) {
          const meta = await fetchSonyMetadataWithRetry(ch.metadata_url);
          directUrl = meta.url;
          if (!logo && meta.logo) logo = meta.logo;
        }
        const key = normalizeChannelKey(name, ch.slug);
        const backups = SONY_EXTRA_HLS[key] || [];
        const urls = Array.from(new Set([directUrl, ...backups].filter(Boolean)));
        // Never drop a Sony LIV channel on flaky mobile data: keep metadataUrl for lazy resolution on tap
        const primaryUrl = urls[0] || String(ch.metadata_url || '');
        if (!primaryUrl) return null;

        return {
          id: `sonyliv-${ch.id || ch.slug || key}`,
          name,
          logo: logo || OFFICIAL_SONYLIV_LOGO,
          category: inferCategory(name, ch.group),
          country: 'in',
          languages: inferLanguages(name),
          source: 'sonyliv',
          sourceName: 'Sony LIV',
          url: primaryUrl,
          urls: urls.length > 0 ? urls : [primaryUrl],
          metadataUrl: ch.metadata_url || undefined,
          streamCount: Math.max(1, urls.length),
          isMpd: /\.mpd(\?|$)/i.test(primaryUrl),
        } as LiveChannel;
      })
    );

    return resolved
      .filter((r): r is PromiseFulfilledResult<LiveChannel | null> => r.status === 'fulfilled')
      .map((r) => r.value)
      .filter((c): c is LiveChannel => Boolean(c));
  } catch {
    return [];
  }
}

export const OFFICIAL_ZEE5_LOGO =
  'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5b/ac/8e/5bac8eb7-7003-ce10-6a88-be3edca1bd9d/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/512x512bb.jpg';

// Dead/expired hosts previously returned by the Zee5 worker (NXDOMAIN / 403)
function isDeadZee5Url(url: string): boolean {
  if (!url) return true;
  if (/d1g8wgjurz8via\.cloudfront\.net/i.test(url)) return true;
  if (/a201aivottlinear-a\.akamaihd\.net\/OTTB\/lhr-nitro\/clients\/dash\/enc\/f60kqesunw/i.test(url)) return true;
  return false;
}

// Verified live HLS (200/200 master + sub-playlist/segment) ZEE5 / Zee network channels
const ZEE5_VERIFIED_HLS_CHANNELS: Array<{
  id: string;
  name: string;
  logo: string;
  category: string;
  languages: string[];
  urls: string[];
}> = [
  {
    id: 'zee5-zee-news',
    name: 'Zee News',
    logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuqgsvfVCC5WZxPxIp7vXTQ11WpCqTd8BZeg&s',
    category: 'News',
    languages: ['hin'],
    urls: [
      'https://dknttpxmr0dwf.cloudfront.net/index_57.m3u8',
      'https://dt3lrqnyx3dks.cloudfront.net/index.m3u8',
      'https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeenews/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/8744f9fb-d696-4204-9795-5215ad930c39/main.m3u8',
    ],
  },
  {
    id: 'zee5-zee-cinema-hd',
    name: 'Zee Cinema HD',
    logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSLCn2KAuMTDKTbK2uQI-jj48q4X9FlRG_OKg&s',
    category: 'Movies',
    languages: ['hin'],
    urls: ['https://j6nfugukcl.gpcdn.net/tile_5/master.m3u8'],
  },
  {
    id: 'zee5-zee-cine-classic',
    name: 'Zee Cine Classic',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Movies',
    languages: ['hin'],
    urls: ['https://amg00862-amg00862c8-amgplt0173.playout.now3.amagi.tv/playlist/amg00862-amg00862c8-amgplt0173/playlist.m3u8'],
  },
  {
    id: 'zee5-zee-comedy-nation',
    name: 'Zee Comedy Nation',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Entertainment',
    languages: ['hin'],
    urls: ['https://amg00862-amg00862c5-amgplt0173.playout.now3.amagi.tv/playlist/amg00862-amg00862c5-amgplt0173/playlist.m3u8'],
  },
  {
    id: 'zee5-zee-dil-se',
    name: 'Zee Dil Se',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Entertainment',
    languages: ['hin'],
    urls: ['https://amg00862-amg00862c6-amgplt0173.playout.now3.amagi.tv/playlist/amg00862-amg00862c6-amgplt0173/playlist.m3u8'],
  },
  {
    id: 'zee5-zee-horror-nights',
    name: 'Zee Horror Nights',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Movies',
    languages: ['hin'],
    urls: ['https://amg00862-amg00862c7-amgplt0173.playout.now3.amagi.tv/playlist/amg00862-amg00862c7-amgplt0173/playlist.m3u8'],
  },
  {
    id: 'zee5-zee-action',
    name: 'Zee Action',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Movies',
    languages: ['hin'],
    urls: ['http://103.175.73.12:8080/live/270/270_0.m3u8'],
  },
  {
    id: 'zee5-zee-bangla-hd',
    name: 'Zee Bangla HD',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/9XHWylqs.png',
    category: 'Entertainment',
    languages: ['ben'],
    urls: ['https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/YuppTV/ZeeBanglaHD.m3u8'],
  },
  {
    id: 'zee5-zee-kannada-hd',
    name: 'Zee Kannada HD',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/1PrOGXAh.png',
    category: 'Entertainment',
    languages: ['kan'],
    urls: ['https://yuppnimresmum.akamaized.net/28072023/smil:zeekannadahd.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b'],
  },
  {
    id: 'zee5-zee-business',
    name: 'Zee Business',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/vExrDK9r.png',
    category: 'News',
    languages: ['hin'],
    urls: [
      'https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zee_business/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/af1b3fa3-f56d-4741-9c63-78409a798988/main.m3u8',
      'https://dwby15d04agvq.cloudfront.net/index_5.m3u8',
    ],
  },
  {
    id: 'zee5-zee-bharat',
    name: 'Zee Bharat',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/TknReKLD.png',
    category: 'News',
    languages: ['hin'],
    urls: ['https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeehindustan/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/96bbab12-582e-4540-af70-510ab6824581/main.m3u8'],
  },
  {
    id: 'zee5-zee-bihar-jharkhand',
    name: 'Zee Bihar Jharkhand',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/5zkMvEbF.png',
    category: 'News',
    languages: ['hin'],
    urls: ['https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeebiharjharkhand/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/28077955-07d7-4ae2-8b11-9f318cd69420/main.m3u8'],
  },
  {
    id: 'zee5-zee-delhi-ncr-haryana',
    name: 'Zee Delhi NCR Haryana',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['hin'],
    urls: ['https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeedelhincr/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/cc483a15-1b39-4642-872d-5d08d362ed01/main.m3u8'],
  },
  {
    id: 'zee5-zee-mp-cg',
    name: 'Zee MP Chhattisgarh',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['hin'],
    urls: ['https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeemadhyachhattisgarh/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/2ab17056-6187-4f0e-a34d-f436ac479d6c/main.m3u8'],
  },
  {
    id: 'zee5-zee-24-ghanta',
    name: 'Zee 24 Ghanta',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['ben'],
    urls: ['https://d2dsoyvkr33m05.cloudfront.net/index_4.m3u8'],
  },
  {
    id: 'zee5-zee-24-taas',
    name: 'Zee 24 Taas',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['mar'],
    urls: ['https://dgrvlduwztkd4.cloudfront.net/index_5.m3u8'],
  },
  {
    id: 'zee5-zee-kannada-news',
    name: 'Zee Kannada News',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['kan'],
    urls: ['https://d3vzwoqcbpfm8p.cloudfront.net/index_4.m3u8'],
  },
  {
    id: 'zee5-salaam-tv',
    name: 'Salaam TV',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['urd'],
    urls: ['https://d2o3r1shda7xvv.cloudfront.net/index_5.m3u8'],
  },
  {
    id: 'zee5-wion',
    name: 'WION',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'News',
    languages: ['eng'],
    urls: ['https://d7x8z4yuq42qn.cloudfront.net/index_7.m3u8'],
  },
  {
    id: 'zee5-ndtv-india',
    name: 'NDTV India',
    logo: 'https://d388d59m61mm0v.cloudfront.net/optimized/content/common/logos/channel/logos/iqfloc.png',
    category: 'News',
    languages: ['hin'],
    urls: ['https://backupndtvindiaelemarchana.akamaized.net/hls/live/2004134/ndtvindia/master_1.m3u8'],
  },
  {
    id: 'zee5-discovery-channel',
    name: 'Discovery Channel',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/UyI5ljKM.png',
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: ['http://45.251.32.131:8096/DISCOVERY_CHANNEL/index.m3u8'],
  },
  {
    id: 'zee5-discovery-channel-hd',
    name: 'Discovery Channel HD',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/UyI5ljKM.png',
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: ['http://45.251.32.131:8096/DISCOVERY_HD/index.m3u8'],
  },
  {
    id: 'zee5-discovery-turbo',
    name: 'Discovery Turbo',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/6eCv1iuk.png',
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: ['http://45.251.32.131:8096/DISCOVERY_TURBO/index.m3u8'],
  },
  {
    id: 'zee5-discovery-science',
    name: 'Discovery Science',
    logo: OFFICIAL_ZEE5_LOGO,
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: ['http://45.251.32.131:8096/DISCOVERY_SCIENCE/index.m3u8'],
  },
  {
    id: 'zee5-investigation-discovery',
    name: 'Investigation Discovery',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/mHhlDCiL.png',
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: [
      'http://45.251.32.131:8096/INVESTIGATION_DISCOVERY/index.m3u8',
      'http://45.251.32.131:8096/INVESTIGATION_DISCOVERY_HD/index.m3u8',
    ],
  },
  {
    id: 'zee5-discovery-kids',
    name: 'Discovery Kids',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/RzedYhFG.png',
    category: 'Kids',
    languages: ['hin'],
    urls: ['http://45.251.32.131:8096/DISCOVERY_KIDS/index.m3u8'],
  },
  {
    id: 'zee5-tlc',
    name: 'TLC',
    logo: 'https://imagesdishtvd2h.whatsonindia.com/dasimages/channel/landscape/360x270/FOvFsIgt.png',
    category: 'Infotainment',
    languages: ['hin', 'eng'],
    urls: [
      'http://45.251.32.131:8096/TLC/index.m3u8',
      'http://45.251.32.131:8096/TLC_HD/index.m3u8',
    ],
  },
];

async function fetchZee5Channels(): Promise<LiveChannel[]> {
  const byKey = new Map<string, LiveChannel>();

  for (const item of ZEE5_VERIFIED_HLS_CHANNELS) {
    const key = normalizeChannelKey(item.name, item.id);
    byKey.set(key, {
      id: item.id,
      name: item.name,
      logo: item.logo || OFFICIAL_ZEE5_LOGO,
      category: item.category,
      country: 'in',
      languages: item.languages,
      source: 'zee5',
      sourceName: 'Zee5 India',
      url: item.urls[0],
      urls: [...item.urls],
      streamCount: item.urls.length,
      isMpd: false,
    });
  }

  try {
    const res = await fetchWithTimeout(ZEE5_API_URL, 9000);
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data?.results) ? data.results : [];
      list.forEach((ch: any, idx: number) => {
        const name = String(ch?.name || `ZEE5 Channel ${idx + 1}`).trim();
        const streamUrl = String(ch?.m3u8 || ch?.id || '').trim();
        const key = normalizeChannelKey(name, `zee5-${idx}`);

        // Borrow official logo from worker even if the worker stream host is dead
        const existing = byKey.get(key);
        if (existing && ch?.logo && existing.logo === OFFICIAL_ZEE5_LOGO) {
          existing.logo = ch.logo;
        }

        // Skip dead NXDOMAIN CloudFront & 403 Akamai URLs returned by the worker
        if (!streamUrl || !/^https?:\/\//i.test(streamUrl) || isDeadZee5Url(streamUrl)) {
          return;
        }

        const isMpd = /\.mpd(\?|$)/i.test(streamUrl);
        const hasKeys =
          isMpd && ch.id1 && ch.id2 && /^[a-f0-9]{16,}$/i.test(ch.id1) && /^[a-f0-9]{16,}$/i.test(ch.id2);
        const clearKeys = hasKeys ? { [ch.id1.toLowerCase()]: ch.id2.toLowerCase() } : undefined;

        if (existing) {
          if (!existing.urls.includes(streamUrl)) {
            existing.urls.push(streamUrl);
            existing.streamCount = existing.urls.length;
          }
          if (!existing.clearKeys && clearKeys) existing.clearKeys = clearKeys;
          if (!existing.drm && hasKeys) existing.drm = { keyId: ch.id1, key: ch.id2 };
        } else {
          byKey.set(key, {
            id: `zee5-worker-${idx}-${key}`,
            name,
            logo: ch.logo || OFFICIAL_ZEE5_LOGO,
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
          });
        }
      });
    }
  } catch {
    // Keep verified live ZEE5 HLS channels if worker is unreachable
  }

  return Array.from(byKey.values());
}

async function fetchM3uSource(src: (typeof M3U_SOURCES)[number]): Promise<LiveChannel[]> {
  try {
    const timeoutMs = (src as any).timeoutMs || 9500;
    const res = await fetchWithTimeout(src.url, timeoutMs);
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.includes('#EXTM3U') && !text.includes('#EXTINF')) return [];
    let parsed = parseM3uText(text, {
      sourceId: src.id,
      sourceName: src.name,
      defaultCountry: src.defaultCountry,
      defaultCategory: src.defaultCategory,
    });
    const prioritizeGroups: RegExp | undefined = (src as any).prioritizeGroups;
    if (prioritizeGroups && parsed.length > 0) {
      const top: LiveChannel[] = [];
      const rest: LiveChannel[] = [];
      for (const ch of parsed) {
        if (prioritizeGroups.test(ch.category) && /^https:\/\//i.test(ch.url)) {
          top.push(ch);
        } else {
          rest.push(ch);
        }
      }
      parsed = [...top, ...rest];
    }
    const maxItems = (src as any).maxItems;
    return typeof maxItems === 'number' ? parsed.slice(0, maxItems) : parsed;
  } catch {
    return [];
  }
}

export function normalizeMacAddress(input: string): string {
  const hex = (input || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  if (hex.length !== 12) return input.trim().toUpperCase();
  return hex.match(/.{2}/g)!.join(':');
}

export function extractStalkerFromText(input: string): {
  portalUrl?: string;
  mac?: string;
} {
  const text = input || '';
  const urlMatch = text.match(/https?:\/\/[^\s"'<>]+/i);
  const macMatch = text.match(/([0-9a-f]{2}[:\-]){5}[0-9a-f]{2}/i);
  return {
    portalUrl: urlMatch ? urlMatch[0].trim() : undefined,
    mac: macMatch ? normalizeMacAddress(macMatch[0]) : undefined,
  };
}

function buildStalkerHeaders(baseRoot: string, mac: string, token?: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/json, text/javascript, */*; q=0.01',
    Referer: `${baseRoot}/c/`,
  };
  if (Platform.OS !== 'web') {
    h['User-Agent'] = STALKER_USER_AGENT;
    h['X-User-Agent'] = 'Model: MAG250; Link: WiFi';
    h['Cookie'] = `mac=${mac}; stb_lang=en; timezone=Europe/Amsterdam;`;
  }
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export async function resolveStalkerMetadataUrl(stalkerUri: string): Promise<string | null> {
  try {
    const raw = stalkerUri.replace(/^stalker:\/\//i, '');
    const payload = JSON.parse(decodeURIComponent(raw));
    const api: string = payload?.api;
    const baseRoot: string = payload?.baseRoot;
    const mac: string = payload?.mac;
    const cmd: string = payload?.cmd;
    if (!api || !baseRoot || !mac || !cmd) return null;

    const headers = buildStalkerHeaders(baseRoot, mac);
    const hc = new AbortController();
    const ht = setTimeout(() => hc.abort(), 7000);
    const hr = await fetch(
      `${api}?type=stb&action=handshake&token=&JsHttpRequest=1-xml`,
      { signal: hc.signal, headers }
    )
      .catch(() => null)
      .finally(() => clearTimeout(ht));
    const token = hr && hr.ok ? (await hr.json().catch(() => null))?.js?.token : '';
    const authHeaders = buildStalkerHeaders(baseRoot, mac, token || undefined);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(
        `${api}?type=itv&action=create_link&cmd=${encodeURIComponent(cmd)}&series=&forced_storage=0&disable_ad=0&download=0&force_ch_link_check=0&JsHttpRequest=1-xml`,
        { signal: controller.signal, headers: authHeaders }
      );
      if (res.ok) {
        const ld = await res.json().catch(() => null);
        const playUrl = String(ld?.js?.cmd || '').replace(/^ffrt\d*\s+|^ffmpeg\s+/i, '').trim();
        if (playUrl && /^https?:\/\//i.test(playUrl)) {
          return playUrl;
        }
      }
    } finally {
      clearTimeout(timer);
    }
    return null;
  } catch {
    return null;
  }
}

export async function resolveFreshStreamUrl(metadataUrl?: string): Promise<string | null> {
  if (!metadataUrl) return null;
  if (/^stalker:\/\//i.test(metadataUrl)) {
    return resolveStalkerMetadataUrl(metadataUrl);
  }
  if (!/^https?:\/\//i.test(metadataUrl)) return null;
  try {
    const res = await fetchWithTimeout(metadataUrl, 6000);
    if (!res.ok) return null;
    const meta = await res.json();
    if (meta?.channel_url && /^https?:\/\//i.test(meta.channel_url)) {
      return String(meta.channel_url).trim();
    }
    return null;
  } catch {
    return null;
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

    const [sonyRes, zeeRes, ...m3uResults] = await Promise.allSettled([
      fetchSonyLivChannels(),
      fetchZee5Channels(),
      ...M3U_SOURCES.map((src) => fetchM3uSource(src)),
    ]);

    const rawRemote: LiveChannel[] = [...getBundledDangalPlayChannels()];
    if (sonyRes.status === 'fulfilled') rawRemote.push(...sonyRes.value);
    if (zeeRes.status === 'fulfilled') rawRemote.push(...zeeRes.value);
    for (const r of m3uResults) {
      if (r.status === 'fulfilled') rawRemote.push(...r.value);
    }

    // Merge ALL channels with the same normalized name (JioTV + Sony LIV + ZEE5 + M3U)
    // so every duplicate name's alternate URL becomes a real fallback stream with its own DRM/headers.
    const merged = mergeLiveChannels([...jioChannels, ...rawRemote]);
    if (rawRemote.length > 0) {
      savePersistentRemoteCache(rawRemote).catch(() => {});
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

export function normalizeServerUrl(input: string): string {
  const cleaned = input.trim().replace(/^h\s+ttp/i, 'http').replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `http://${cleaned}`;
}

export function extractXtreamFromUrl(inputUrl: string): {
  host: string;
  username: string;
  password: string;
} | null {
  try {
    const normalized = normalizeServerUrl(inputUrl);
    if (!/(get\.php|player_api\.php|xmltv\.php)/i.test(normalized)) return null;
    const u = new URL(normalized);
    const username = (u.searchParams.get('username') || '').trim();
    const password = (u.searchParams.get('password') || '').trim();
    if (!username || !password) return null;
    return {
      host: `${u.protocol}//${u.host}`,
      username,
      password,
    };
  } catch {
    return null;
  }
}

async function fetchXtreamJson(url: string, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { Accept: 'application/json, */*' };
    if (Platform.OS !== 'web') {
      headers['User-Agent'] = OTT_USER_AGENT;
    }
    return await fetch(url, { signal: controller.signal, headers });
  } finally {
    clearTimeout(timer);
  }
}

export async function loadCustomPlaylistFromUrl(
  inputUrl: string,
  skipXtreamAutoDetect = false
): Promise<LiveChannel[]> {
  const cleanUrl = normalizeServerUrl(inputUrl);
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Please enter a valid http:// or https:// URL.');
  }

  // OTT Navigator behavior: auto-detect Xtream get.php/player_api.php links and use fast JSON API first
  if (!skipXtreamAutoDetect) {
    const xtreamCreds = extractXtreamFromUrl(cleanUrl);
    if (xtreamCreds) {
      return loadXtreamChannels(xtreamCreds.host, xtreamCreds.username, xtreamCreds.password);
    }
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

  // Fetch as M3U playlist or JSON API (25s timeout for large panel M3Us)
  const res = await fetchWithTimeout(cleanUrl, 25000);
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
    const compact = list.slice(0, 100).map((c) => ({
      id: c.id,
      name: c.name,
      logo: c.logo,
      category: c.category,
      country: c.country,
      languages: c.languages,
      source: c.source,
      sourceName: c.sourceName,
      url: c.url,
      urls: (c.urls || [c.url]).slice(0, 2),
      streamCount: Math.min(c.streamCount || 1, 2),
      userAgent: c.userAgent || undefined,
      headers: c.headers || undefined,
      isMpd: c.isMpd || undefined,
      isCustom: true,
    }));
    await safeStorageSet(CUSTOM_STORAGE_KEY, JSON.stringify(compact), {
      isCache: true,
      maxChars: 150_000,
    });
  } catch {
    // ignore storage errors
  }
}

export async function getExpiredPortalIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(EXPIRED_PORTALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function markPortalExpired(id: string): Promise<string[]> {
  const current = await getExpiredPortalIds();
  if (!id || current.includes(id)) return current;
  const next = [...current, id].slice(-50);
  await AsyncStorage.setItem(EXPIRED_PORTALS_KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function getActiveVipPortals(): Promise<CustomPlaylistSource[]> {
  const expiredIds = new Set(await getExpiredPortalIds());
  return VERIFIED_VIP_PORTALS.filter(
    (p) => !expiredIds.has(p.id) && !isPortalExpired(p.expTimestamp, p.status)
  );
}

export async function isCustomCleared(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CUSTOM_CLEARED_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function setCustomCleared(cleared: boolean): Promise<void> {
  try {
    if (cleared) await AsyncStorage.setItem(CUSTOM_CLEARED_KEY, '1');
    else await AsyncStorage.removeItem(CUSTOM_CLEARED_KEY);
  } catch {
    // ignore
  }
}

export async function getSavedCustomSources(): Promise<CustomPlaylistSource[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_SOURCES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const expiredIds = new Set(await getExpiredPortalIds());
    // Auto-prune locally expired sources immediately
    const active = parsed.filter(
      (s: CustomPlaylistSource) =>
        s && !expiredIds.has(s.id) && !isPortalExpired(s.expTimestamp, s.status)
    );
    if (active.length !== parsed.length) {
      await AsyncStorage.setItem(CUSTOM_SOURCES_KEY, JSON.stringify(active)).catch(() => {});
    }
    return active;
  } catch {
    return [];
  }
}

export async function saveCustomSources(list: CustomPlaylistSource[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CUSTOM_SOURCES_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    // ignore
  }
}

export function buildXtreamUrl(host: string, username: string, password: string): string {
  const cleanHost = normalizeServerUrl(host).replace(/\/+$/, '');
  return `${cleanHost}/get.php?username=${encodeURIComponent(username.trim())}&password=${encodeURIComponent(password.trim())}&type=m3u_plus`;
}

export async function loadXtreamWithMeta(
  hostInput: string,
  usernameInput: string,
  passwordInput: string
): Promise<{ channels: LiveChannel[]; meta: XtreamAccountMeta }> {
  // Support pasting full get.php URL directly in host box too
  const extracted = extractXtreamFromUrl(hostInput);
  let cleanHost = extracted
    ? extracted.host
    : normalizeServerUrl(hostInput).replace(/\/(get\.php|player_api\.php|xmltv\.php).*$/i, '').replace(/\/+$/, '');
  const u = (usernameInput.trim() || extracted?.username || '').replace(/\s+/g, '');
  const p = (passwordInput.trim() || extracted?.password || '').replace(/\s+/g, '');

  if (!/^https?:\/\//i.test(cleanHost)) {
    throw new Error('Server URL must be a valid host (e.g. http://host:port)');
  }
  if (!u || !p) {
    throw new Error('Enter both Xtream username and password.');
  }

  const base = `${cleanHost}/player_api.php?username=${encodeURIComponent(u)}&password=${encodeURIComponent(p)}`;
  let accountMeta: XtreamAccountMeta = {
    host: cleanHost,
    status: 'Active',
    totalChannels: 0,
  };

  // 1. Validate account status via player_api.php first for instant accurate errors
  try {
    const authRes = await fetchXtreamJson(base, 12000);
    if (authRes.ok) {
      const authData = await authRes.json();
      const userInfo = authData?.user_info;
      if (userInfo) {
        if (String(userInfo.auth) === '0') {
          throw new Error('Invalid Xtream username or password.');
        }
        const status = String(userInfo.status || '').trim();
        const expTimestamp = parseExpiryMs(userInfo.exp_date);
        const expLabel = formatExpiryDateTime(expTimestamp);
        if (isPortalExpired(expTimestamp, status) || (status && status.toLowerCase() !== 'active')) {
          throw new Error(
            `Xtream account is ${status || 'Expired'}${expLabel ? ` (exp ${expLabel})` : ''}. Removed from active list.`
          );
        }
        accountMeta = {
          host: cleanHost,
          status: status || 'Active',
          expDate: expLabel,
          expTimestamp,
          maxConnections: userInfo.max_connections ? String(userInfo.max_connections) : undefined,
          activeCons: userInfo.active_cons !== undefined ? String(userInfo.active_cons) : undefined,
          totalChannels: 0,
        };
      }

      const allowedFormats: string[] = Array.isArray(authData?.user_info?.allowed_output_formats)
        ? authData.user_info.allowed_output_formats.map((f: any) => String(f).toLowerCase())
        : ['m3u8', 'ts'];
      const preferTsFirst = !allowedFormats.includes('m3u8') && allowedFormats.includes('ts');

      // 2. Fetch ALL categories + live streams via JSON API (fast even for 15,000+ channels!)
      const [catRes, streamRes] = await Promise.allSettled([
        fetchXtreamJson(`${base}&action=get_live_categories`, 15000),
        fetchXtreamJson(`${base}&action=get_live_streams`, 25000),
      ]);

      const catMap = new Map<string, string>();
      if (catRes.status === 'fulfilled' && catRes.value.ok) {
        const cats = await catRes.value.json().catch(() => []);
        if (Array.isArray(cats)) {
          for (const c of cats) {
            if (c?.category_id && c?.category_name) {
              catMap.set(String(c.category_id), String(c.category_name).trim());
            }
          }
        }
      }

      if (streamRes.status === 'fulfilled' && streamRes.value.ok) {
        const streams = await streamRes.value.json().catch(() => []);
        if (Array.isArray(streams) && streams.length > 0) {
          const parsedHostLabel = (() => {
            try {
              return new URL(cleanHost).hostname;
            } catch {
              return 'Xtream IPTV';
            }
          })();
          const mapped: LiveChannel[] = streams
            .filter((s: any) => s?.stream_id)
            .slice(0, 25000)
            .map((s: any) => {
              const name = String(s.name || `Channel ${s.stream_id}`).trim();
              const hlsUrl = `${cleanHost}/live/${encodeURIComponent(u)}/${encodeURIComponent(p)}/${s.stream_id}.m3u8`;
              const tsUrl = `${cleanHost}/live/${encodeURIComponent(u)}/${encodeURIComponent(p)}/${s.stream_id}.ts`;
              const urls = preferTsFirst ? [tsUrl, hlsUrl] : [hlsUrl, tsUrl];
              const cat = (s.category_id && catMap.get(String(s.category_id))) || 'All Channels';
              return {
                id: `xtream-${parsedHostLabel}-${s.stream_id}`,
                name,
                logo: s.stream_icon && /^https?:\/\//i.test(s.stream_icon) ? s.stream_icon : fallbackAvatarUrl(name),
                category: cat,
                country: 'ext',
                languages: inferLanguages(name),
                source: 'custom',
                sourceName: parsedHostLabel,
                url: urls[0],
                urls,
                streamCount: urls.length,
                userAgent: OTT_USER_AGENT,
                headers: { 'User-Agent': OTT_USER_AGENT },
                isMpd: false,
                isCustom: true,
              } as LiveChannel;
            });
          accountMeta.totalChannels = mapped.length;
          return { channels: mapped, meta: accountMeta };
        }
      }
    }
  } catch (err: any) {
    if (/Invalid Xtream|status is|must be a valid|Enter both/i.test(err?.message || '')) {
      throw err;
    }
  }

  // 3. Fallback to standard M3U get.php endpoint (only when JSON player_api fails)
  const fallbackChannels = await loadCustomPlaylistFromUrl(buildXtreamUrl(cleanHost, u, p), true);
  accountMeta.totalChannels = fallbackChannels.length;
  return { channels: fallbackChannels, meta: accountMeta };
}

export async function loadXtreamChannels(
  host: string,
  username: string,
  password: string
): Promise<LiveChannel[]> {
  const res = await loadXtreamWithMeta(host, username, password);
  return res.channels;
}

export async function loadStalkerWithMeta(
  portalUrlInput: string,
  macInput: string
): Promise<{ channels: LiveChannel[]; meta: XtreamAccountMeta }> {
  const cleanPortal = normalizeServerUrl(portalUrlInput)
    .replace(/\/portal\.php.*$/i, '')
    .replace(/\/server\/load\.php.*$/i, '')
    .replace(/\/c\/?$/i, '')
    .replace(/\/+$/, '');
  const mac = normalizeMacAddress(macInput);
  if (!/^https?:\/\//i.test(cleanPortal)) {
    throw new Error('Portal URL must start with http:// or https://');
  }
  if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) {
    throw new Error('Enter a valid MAC address (e.g. 00:1A:79:XX:XX:XX).');
  }

  let workingApi = '';
  let token = '';
  for (const ep of ['/portal.php', '/server/load.php']) {
    const api = `${cleanPortal}${ep}`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const hr = await fetch(`${api}?type=stb&action=handshake&token=&JsHttpRequest=1-xml`, {
        signal: controller.signal,
        headers: buildStalkerHeaders(cleanPortal, mac),
      }).finally(() => clearTimeout(timer));
      if (!hr.ok) continue;
      const hd = await hr.json().catch(() => null);
      if (hd?.js?.token) {
        workingApi = api;
        token = String(hd.js.token);
        break;
      }
    } catch {
      // try next portal endpoint
    }
  }

  if (!workingApi || !token) {
    throw new Error('Could not authenticate with Stalker portal using this MAC.');
  }

  const authHeaders = buildStalkerHeaders(cleanPortal, mac, token);
  const portalFetch = async (qs: string, timeoutMs = 15000) => {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), timeoutMs);
    try {
      return await fetch(`${workingApi}${qs}`, { signal: c.signal, headers: authHeaders });
    } finally {
      clearTimeout(t);
    }
  };

  const [profRes, accRes, genreRes, chRes] = await Promise.allSettled([
    portalFetch(
      '?type=stb&action=get_profile&hd=1&ver=ImageDescription:%200.2.18-r14-pub-250;&num_banks=2&sn=0000000000000&stb_type=MAG250&client_type=STB&image_version=218&video_out=hdmi&device_id=&device_id2=&signature=&auth_second_step=1&hw_version=1.7-BD-00&not_valid_token=0&metrics=&JsHttpRequest=1-xml',
      9000
    ),
    portalFetch('?type=account_info&action=get_main_info&JsHttpRequest=1-xml', 8000),
    portalFetch('?type=itv&action=get_genres&JsHttpRequest=1-xml', 10000),
    portalFetch('?type=itv&action=get_all_channels&force_ch_link_check=&JsHttpRequest=1-xml', 22000),
  ]);

  let expDate: string | undefined;
  let expTimestamp: number | undefined;
  let status = 'Active';
  if (profRes.status === 'fulfilled' && profRes.value.ok) {
    const pd = await profRes.value.json().catch(() => null);
    if (String(pd?.js?.blocked) === '1') {
      throw new Error('This MAC address is blocked/suspended on the portal.');
    }
    if (!pd?.js?.id) {
      throw new Error('MAC address is not registered or has expired on this portal.');
    }
  }
  if (accRes.status === 'fulfilled' && accRes.value.ok) {
    const ad = await accRes.value.json().catch(() => null);
    if (ad?.js?.phone) {
      const rawPhone = String(ad.js.phone).trim();
      expTimestamp = parseExpiryMs(rawPhone);
      expDate = formatExpiryDateTime(expTimestamp) || rawPhone;
      if (isPortalExpired(expTimestamp)) {
        throw new Error(`MAC portal expired on ${expDate}.`);
      }
    }
  }

  const genreMap = new Map<string, string>();
  if (genreRes.status === 'fulfilled' && genreRes.value.ok) {
    const gd = await genreRes.value.json().catch(() => null);
    const list = Array.isArray(gd?.js) ? gd.js : [];
    for (const g of list) {
      if (g?.id && g?.title) {
        genreMap.set(String(g.id), String(g.title).trim());
      }
    }
  }

  let rawChannels: any[] = [];
  if (chRes.status === 'fulfilled' && chRes.value.ok) {
    const cd = await chRes.value.json().catch(() => null);
    rawChannels = Array.isArray(cd?.js?.data) ? cd.js.data : [];
  }
  if (rawChannels.length === 0) {
    throw new Error('No channels returned for this MAC portal.');
  }

  const hostLabel = (() => {
    try {
      return new URL(cleanPortal).hostname;
    } catch {
      return 'Stalker Portal';
    }
  })();

  const mapped: LiveChannel[] = rawChannels
    .filter((ch: any) => {
      const nm = String(ch?.name || '').trim();
      if (!nm || !ch?.cmd) return false;
      // Skip decorative divider rows in Stalker channel lists
      if (/^[=\-#☰★●•\s]+$/.test(nm) || /^☰+/.test(nm) || /====/.test(nm)) return false;
      return true;
    })
    .slice(0, 25000)
    .map((ch: any) => {
      const name = String(ch.name).trim();
      const rawCmd = String(ch.cmd || '').trim();
      const cleanedCmd = rawCmd.replace(/^ffrt\d*\s+|^ffmpeg\s+/i, '').trim();
      const stalkerRef = `stalker://${encodeURIComponent(
        JSON.stringify({ api: workingApi, baseRoot: cleanPortal, mac, cmd: rawCmd })
      )}`;
      const isDirectTokenUrl =
        /^https?:\/\//i.test(cleanedCmd) && !/\/\/localhost\b/i.test(cleanedCmd);
      const url = isDirectTokenUrl ? cleanedCmd : stalkerRef;
      const urls = isDirectTokenUrl ? [cleanedCmd] : [stalkerRef];
      const logo =
        ch.logo && /^https?:\/\//i.test(ch.logo)
          ? String(ch.logo).trim()
          : fallbackAvatarUrl(name);
      const cat = (ch.tv_genre_id && genreMap.get(String(ch.tv_genre_id))) || 'All Channels';

      return {
        id: `stalker-${hostLabel}-${ch.id}`,
        name,
        logo,
        category: cat,
        country: 'ext',
        languages: inferLanguages(name),
        source: 'custom',
        sourceName: `${hostLabel} (MAC)`,
        url,
        urls,
        metadataUrl: stalkerRef,
        streamCount: urls.length,
        userAgent: STALKER_USER_AGENT,
        headers: { 'User-Agent': STALKER_USER_AGENT },
        isMpd: false,
        isCustom: true,
      } as LiveChannel;
    });

  return {
    channels: mapped,
    meta: {
      host: cleanPortal,
      status,
      expDate,
      expTimestamp,
      totalChannels: mapped.length,
    },
  };
}

export async function verifySinglePortalActive(
  portal: CustomPlaylistSource
): Promise<{ active: boolean; expTimestamp?: number; expDate?: string; status?: string }> {
  if (isPortalExpired(portal.expTimestamp, portal.status)) {
    return { active: false, status: 'Expired' };
  }
  try {
    if (portal.type === 'xtream' && portal.host && portal.username && portal.password) {
      const cleanHost = normalizeServerUrl(portal.host).replace(/\/+$/, '');
      const base = `${cleanHost}/player_api.php?username=${encodeURIComponent(
        portal.username
      )}&password=${encodeURIComponent(portal.password)}`;
      const res = await fetchXtreamJson(base, 5000);
      if (res.status === 401 || res.status === 403) return { active: false, status: 'Unauthorized' };
      if (!res.ok) return { active: true }; // Don't remove on transient 5xx
      const data = await res.json().catch(() => null);
      const ui = data?.user_info;
      if (!ui) return { active: true };
      const status = String(ui.status || '').trim();
      const expTimestamp = parseExpiryMs(ui.exp_date) ?? portal.expTimestamp;
      const expDate = formatExpiryDateTime(expTimestamp) || portal.expDate;
      if (String(ui.auth) === '0' || isPortalExpired(expTimestamp, status) || (status && status.toLowerCase() !== 'active')) {
        return { active: false, status: status || 'Expired', expTimestamp, expDate };
      }
      return { active: true, status: status || 'Active', expTimestamp, expDate };
    }

    if (portal.type === 'stalker' && portal.host && portal.mac) {
      const cleanPortal = normalizeServerUrl(portal.host)
        .replace(/\/c\/?$/i, '')
        .replace(/\/+$/, '');
      const mac = normalizeMacAddress(portal.mac);
      const api = `${cleanPortal}/portal.php`;
      const c1 = new AbortController();
      const t1 = setTimeout(() => c1.abort(), 5000);
      const hr = await fetch(`${api}?type=stb&action=handshake&token=&JsHttpRequest=1-xml`, {
        signal: c1.signal,
        headers: buildStalkerHeaders(cleanPortal, mac),
      }).finally(() => clearTimeout(t1));
      if (!hr.ok) return { active: true };
      const hd = await hr.json().catch(() => null);
      const token = hd?.js?.token;
      if (!token) return { active: false, status: 'Invalid MAC' };

      const authHeaders = buildStalkerHeaders(cleanPortal, mac, token);
      const c2 = new AbortController();
      const t2 = setTimeout(() => c2.abort(), 5000);
      const [pr, ar] = await Promise.allSettled([
        fetch(
          `${api}?type=stb&action=get_profile&hd=1&ver=ImageDescription:%200.2.18-r14-pub-250;&num_banks=2&sn=0000000000000&stb_type=MAG250&client_type=STB&image_version=218&video_out=hdmi&device_id=&device_id2=&signature=&auth_second_step=1&hw_version=1.7-BD-00&not_valid_token=0&metrics=&JsHttpRequest=1-xml`,
          { headers: authHeaders, signal: c2.signal }
        ),
        fetch(`${api}?type=account_info&action=get_main_info&JsHttpRequest=1-xml`, {
          headers: authHeaders,
          signal: c2.signal,
        }),
      ]).finally(() => clearTimeout(t2));
      if (pr.status === 'fulfilled' && pr.value.ok) {
        const pd = await pr.value.json().catch(() => null);
        if (String(pd?.js?.blocked) === '1' || !pd?.js?.id) {
          return { active: false, status: 'Blocked/Expired' };
        }
      }
      if (ar.status === 'fulfilled' && ar.value.ok) {
        const ad = await ar.value.json().catch(() => null);
        if (ad?.js?.phone) {
          const expTimestamp = parseExpiryMs(ad.js.phone) ?? portal.expTimestamp;
          const expDate = formatExpiryDateTime(expTimestamp) || String(ad.js.phone).trim();
          if (isPortalExpired(expTimestamp)) {
            return { active: false, status: 'Expired', expTimestamp, expDate };
          }
          return { active: true, status: 'Active', expTimestamp, expDate };
        }
      }
      return { active: true };
    }
  } catch {
    return { active: true };
  }
  return { active: true };
}

export async function verifyAndPrunePortals(
  portals: CustomPlaylistSource[]
): Promise<{ active: CustomPlaylistSource[]; removedIds: string[] }> {
  const unique = Array.from(new Map(portals.map((p) => [p.id, p])).values());
  const results = await Promise.all(
    unique.map(async (p) => {
      const check = await verifySinglePortalActive(p);
      if (!check.active) {
        await markPortalExpired(p.id);
        return null;
      }
      return {
        ...p,
        status: check.status || p.status,
        expTimestamp: check.expTimestamp ?? p.expTimestamp,
        expDate: check.expDate || p.expDate,
      };
    })
  );
  const active: CustomPlaylistSource[] = [];
  const removedIds: string[] = [];
  results.forEach((r, idx) => {
    if (r) active.push(r);
    else removedIds.push(unique[idx].id);
  });
  return { active, removedIds };
}

export async function reloadSavedCustomSources(): Promise<{
  channels: LiveChannel[];
  meta: XtreamAccountMeta | null;
  removedExpired: string[];
  activeSources: CustomPlaylistSource[];
}> {
  const sources = await getSavedCustomSources();
  if (sources.length === 0) {
    return { channels: [], meta: null, removedExpired: [], activeSources: [] };
  }
  const all: LiveChannel[] = [];
  const activeSources: CustomPlaylistSource[] = [];
  const removedExpired: string[] = [];
  let latestMeta: XtreamAccountMeta | null = null;

  for (const s of sources) {
    if (isPortalExpired(s.expTimestamp, s.status)) {
      removedExpired.push(s.label);
      await markPortalExpired(s.id);
      continue;
    }
    try {
      if (s.type === 'xtream' && s.host && s.username && s.password) {
        const res = await loadXtreamWithMeta(s.host, s.username, s.password);
        all.push(...res.channels);
        latestMeta = res.meta;
        activeSources.push({
          ...s,
          channelCount: res.channels.length,
          status: res.meta.status,
          expDate: res.meta.expDate,
          expTimestamp: res.meta.expTimestamp,
          maxConnections: res.meta.maxConnections,
        });
      } else if (s.type === 'stalker' && s.host && s.mac) {
        const res = await loadStalkerWithMeta(s.host, s.mac);
        all.push(...res.channels);
        latestMeta = res.meta;
        activeSources.push({
          ...s,
          channelCount: res.channels.length,
          status: res.meta.status,
          expDate: res.meta.expDate,
          expTimestamp: res.meta.expTimestamp,
        });
      } else if (s.url) {
        const ch = await loadCustomPlaylistFromUrl(s.url);
        all.push(...ch);
        activeSources.push({ ...s, channelCount: ch.length });
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (/expired|invalid|blocked|suspended|not registered|401/i.test(msg)) {
        removedExpired.push(s.label);
        await markPortalExpired(s.id);
      } else {
        // Temporary network glitch: retain source without marking expired
        activeSources.push(s);
      }
    }
  }

  if (removedExpired.length > 0 || activeSources.length !== sources.length) {
    await saveCustomSources(activeSources);
    await saveCustomChannels(all);
  }
  return { channels: all, meta: latestMeta, removedExpired, activeSources };
}
