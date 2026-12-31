export interface ChannelRecord {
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
  streamCount: number;
}

interface SourceMeta {
  id: string;
  name: string;
  url: string;
}

interface ChannelMetaInfo {
  logo?: string;
  country?: string;
  languages?: string[];
  categories?: string[];
}

const CACHE_DURATION = 1000 * 60 * 60 * 6; // 6 hours
const FETCH_TIMEOUT = 8000; // 8s timeout per playlist
const MAX_RETRIES = 1;

let channelsCache: ChannelRecord[] | null = null;
let lastFetch = 0;
let fetchInProgress = false;
let fetchPromise: Promise<void> | null = null;

const BASE_PLAYLIST_SOURCES: SourceMeta[] = [
  // IPTV-Org
  { id: 'india', name: 'Indian TV', url: 'https://iptv-org.github.io/iptv/countries/in.m3u' },
  { id: 'india', name: 'Indian TV', url: 'https://raw.githubusercontent.com/iptv-org/iptv/refs/heads/master/streams/in.m3u' },
  { id: 'sports', name: 'Sports', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' },
  { id: 'movies', name: 'Movies', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u' },
  { id: 'entertainment', name: 'Entertainment', url: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u' },
  { id: 'news', name: 'News', url: 'https://iptv-org.github.io/iptv/categories/news.m3u' },
  { id: 'music', name: 'Music', url: 'https://iptv-org.github.io/iptv/categories/music.m3u' },
  { id: 'kids', name: 'Kids', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u' },
  { id: 'documentary', name: 'Documentary', url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u' },
  { id: 'us', name: 'USA', url: 'https://iptv-org.github.io/iptv/countries/us.m3u' },
  { id: 'uk', name: 'UK', url: 'https://iptv-org.github.io/iptv/countries/uk.m3u' },
  { id: 'ca', name: 'Canada', url: 'https://iptv-org.github.io/iptv/countries/ca.m3u' },
  { id: 'au', name: 'Australia', url: 'https://iptv-org.github.io/iptv/countries/au.m3u' },
  { id: 'vn', name: 'Vietnam', url: 'https://iptv-org.github.io/iptv/countries/vn.m3u' },
  { id: 'global', name: 'Global Index', url: 'https://iptv-org.github.io/iptv/index.m3u' },
  // Free-TV
  { id: 'freetv', name: 'Free-TV', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8' },
  // FAST TV
  { id: 'india', name: 'Indian TV', url: 'https://raw.githubusercontent.com/BuddyChewChew/app-m3u-generator/main/playlists/samsungtvplus_in.m3u' },
  { id: 'roku', name: 'The Roku Channel', url: 'https://raw.githubusercontent.com/BuddyChewChew/app-m3u-generator/refs/heads/main/playlists/roku_all.m3u' },
  { id: 'distro', name: 'Distro TV', url: 'https://www.apsattv.com/distro.m3u' },
  { id: 'freelivesports', name: 'FreeLiveSports', url: 'https://www.apsattv.com/freelivesports.m3u' },
  { id: 'sportstv', name: 'Sportstv', url: 'https://www.apsattv.com/sportstv.m3u' },
  { id: 'cineverse', name: 'Cineverse FAST', url: 'https://www.apsattv.com/cineverse.m3u' },
  { id: 'whaletv', name: 'Whale TV Plus', url: 'https://www.apsattv.com/whaletvplus_all.m3u' },
  { id: 'vizio', name: 'Vizio TV', url: 'https://www.apsattv.com/vizio.m3u' },
  { id: 'vidaa', name: 'Vidaa TV', url: 'https://www.apsattv.com/vidaa.m3u' },
  { id: 'tclplus', name: 'TCL TV Plus', url: 'https://www.apsattv.com/tclplus.m3u' },
  { id: 'xumo', name: 'Xumo', url: 'https://www.apsattv.com/xumo.m3u' },
  { id: 'uslg', name: 'LG Channels US', url: 'https://www.apsattv.com/uslg.m3u' },
  { id: 'tablo', name: 'Tablo', url: 'https://www.apsattv.com/tablo.m3u' },
  { id: 'firetv', name: 'Fire TV', url: 'https://www.apsattv.com/firetv.m3u' },
  { id: 'klowd', name: 'Klowd TV', url: 'https://www.apsattv.com/klowd.m3u' },
  // Public GitHub M3U
  { id: 'yupptvfast', name: 'YuppTV FAST', url: 'https://raw.githubusercontent.com/incognitobrothers/YuppTV-Hls-Fetcher/main/yupptvfast.m3u' },
  { id: 'dangalplay', name: 'Dangal Play', url: 'https://raw.githubusercontent.com/kunwarxshashank/rogplay_addons/main/livetv/data/dangalplay.m3u' },
  { id: 'strx', name: 'STRX Live', url: 'https://raw.githubusercontent.com/pocket-tamil/m3u_source/main/strx.m3u' },
];

function getPlaylistSources(): SourceMeta[] {
  const sources = [...BASE_PLAYLIST_SOURCES];
  const personalEnv = process.env.PERSONAL_IPTV_URLS || '';
  if (personalEnv.trim()) {
    const urls = personalEnv
      .split(',')
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    urls.forEach((url, idx) => {
      sources.push({ id: `personal-${idx + 1}`, name: `Personal ${idx + 1}`, url });
    });
  }
  return sources;
}

function fallbackLogo(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || 'TV'
  )}&background=16181f&color=ffffff&size=256&bold=true&font-size=0.35`;
}

function normalizeChannelKey(name: string, id?: string): string {
  const cleaned = (name || '')
    .toLowerCase()
    .replace(/\(\s*\d+p\s*\)/g, '')
    .replace(/\[\s*[^\]]*geo[^\]]*\]/gi, '')
    .replace(/\b(hd|fhd|uhd|sd|4k|live|backup|alt)\b/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
  return cleaned || (id || '').toLowerCase().trim();
}

async function fetchWithRetry(url: string, retries = MAX_RETRIES): Promise<string | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LiveTVAggregator/1.0)',
          Accept: '*/*',
        },
      });
      if (!res.ok) {
        if (attempt === retries) return null;
        continue;
      }
      return await res.text();
    } catch {
      if (attempt === retries) return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function fetchChannelsData(): Promise<void> {
  const sources = getPlaylistSources();
  const metaMap = new Map<string, ChannelMetaInfo>();

  // Fetch metadata catalog alongside all playlists using Promise.allSettled
  const [metaResult, ...playlistResults] = await Promise.allSettled([
    fetchWithRetry('https://iptv-org.github.io/api/channels.json', 0),
    ...sources.map((src) => fetchWithRetry(src.url, MAX_RETRIES)),
  ]);

  if (metaResult.status === 'fulfilled' && metaResult.value) {
    try {
      const parsed = JSON.parse(metaResult.value);
      if (Array.isArray(parsed)) {
        for (const c of parsed) {
          if (c?.id) {
            metaMap.set(String(c.id).toLowerCase(), {
              logo: typeof c.logo === 'string' ? c.logo : undefined,
              country: typeof c.country === 'string' ? c.country.toLowerCase() : undefined,
              languages: Array.isArray(c.languages)
                ? c.languages.map((l: any) => String(l).toLowerCase())
                : undefined,
              categories: Array.isArray(c.categories)
                ? c.categories.map((cat: any) => String(cat))
                : undefined,
            });
          }
        }
      }
    } catch {
      // ignore metadata parse error
    }
  }

  const combined: ChannelRecord[] = [];

  for (let i = 0; i < sources.length; i++) {
    const srcMeta = sources[i];
    const settled = playlistResults[i];
    if (settled.status !== 'fulfilled' || !settled.value) continue;
    const text = settled.value;
    if (!text.includes('#EXTM3U') && !text.includes('#EXTINF')) continue;

    const lines = text.split(/\r?\n/);
    let currentAttrs: Record<string, string> = {};
    let currentName = '';

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;

      if (line.startsWith('#EXTINF')) {
        currentAttrs = {};
        const matches = line.match(/([a-zA-Z0-9_-]+)="([^"]*)"/g);
        if (matches) {
          for (const m of matches) {
            const idx = m.indexOf('=');
            if (idx !== -1) {
              currentAttrs[m.slice(0, idx).toLowerCase()] = m
                .slice(idx + 1)
                .replace(/^"|"$/g, '');
            }
          }
        }
        const comma = line.lastIndexOf(',');
        currentName = comma !== -1 ? line.slice(comma + 1).trim() : '';
      } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
        const cleanUrl = line.split('|')[0].trim();
        const tvgId = (currentAttrs['tvg-id'] || '').toLowerCase();
        const cInfo = (tvgId && metaMap.get(tvgId)) || {};
        const displayName = (currentName || currentAttrs['tvg-name'] || 'Live Channel').trim();
        const isDead =
          /d35j504z0x2vu2\.cloudfront\.net|d3s7x6kmqcnb6b\.cloudfront\.net|d1g8wgjurz8via\.cloudfront\.net|stream\.ottlive\.co\.in|tvsen6\.aynaott\.com/i.test(
            cleanUrl
          ) || /\[geo-blocked\]|\[not 24\/7\]|[ⓈⒼ]/i.test(displayName);
        if (isDead) {
          currentAttrs = {};
          currentName = '';
          continue;
        }
        const rawLogo = currentAttrs['tvg-logo'] || cInfo.logo || '';
        const logo = /^https?:\/\//i.test(rawLogo) ? rawLogo : fallbackLogo(displayName);
        const rawLangs = currentAttrs['tvg-language']
          ? currentAttrs['tvg-language']
              .split(/[;,/]/)
              .map((l) => l.trim().toLowerCase())
              .filter(Boolean)
          : [];
        const languages = rawLangs.length > 0 ? rawLangs : cInfo.languages || [];

        combined.push({
          id: currentAttrs['tvg-id'] || `${srcMeta.id}-${normalizeChannelKey(displayName)}`,
          name: displayName,
          logo,
          category:
            currentAttrs['group-title'] ||
            (Array.isArray(cInfo.categories) && cInfo.categories[0]) ||
            srcMeta.name,
          country: (cInfo.country || currentAttrs['tvg-country'] || 'int').toLowerCase(),
          languages,
          source: srcMeta.id,
          sourceName: srcMeta.name,
          url: cleanUrl,
          urls: [cleanUrl],
          streamCount: 1,
        });

        currentAttrs = {};
        currentName = '';
      }
    }
  }

  // Deduplicate by normalized channel name & keep ALL unique backup URLs for auto-failover
  const uniqueMap = new Map<string, ChannelRecord>();
  for (const ch of combined) {
    if (!ch.url) continue;
    const key = normalizeChannelKey(ch.name, ch.id);
    if (!key) continue;

    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, { ...ch, urls: [ch.url], streamCount: 1 });
    } else {
      const existing = uniqueMap.get(key)!;
      if (!existing.urls.includes(ch.url)) {
        existing.urls.push(ch.url);
        existing.streamCount = existing.urls.length;
      }
      // Prefer real http(s) logo over ui-avatars fallback
      if (
        existing.logo.includes('ui-avatars.com') &&
        /^https?:\/\//i.test(ch.logo) &&
        !ch.logo.includes('ui-avatars.com')
      ) {
        existing.logo = ch.logo;
      }
    }
  }

  channelsCache = Array.from(uniqueMap.values()).map((c) => ({
    ...c,
    url: c.urls[0],
    streamCount: c.urls.length,
  }));
  lastFetch = Date.now();
}

export default async function handler(req: any, res: any) {
  const query = req?.query || {};
  const country = String(query.country || '').trim();
  const category = String(query.category || '').trim();
  const language = String(query.language || '').trim();
  const source = String(query.source || '').trim();
  const search = String(query.search || '').trim();
  const numLimit = Math.min(Math.max(parseInt(String(query.limit || '40'), 10) || 40, 1), 200);
  const numPage = Math.max(parseInt(String(query.page || '1'), 10) || 1, 1);

  try {
    const needsFetch = !channelsCache || Date.now() - lastFetch > CACHE_DURATION;

    if (needsFetch) {
      if (fetchInProgress && fetchPromise) {
        await fetchPromise;
      } else {
        fetchInProgress = true;
        fetchPromise = fetchChannelsData().finally(() => {
          fetchInProgress = false;
          fetchPromise = null;
        });
        await fetchPromise;
      }
    }

    let results = channelsCache || [];

    // Build source counts for UI dropdown
    const sourceCounts = new Map<string, { id: string; name: string; count: number }>();
    for (const c of results) {
      if (c.source) {
        const prev = sourceCounts.get(c.source) || {
          id: c.source,
          name: c.sourceName || c.source,
          count: 0,
        };
        prev.count += 1;
        sourceCounts.set(c.source, prev);
      }
    }
    const sources = Array.from(sourceCounts.values()).sort((a, b) => b.count - a.count);

    if (source && source !== 'all') {
      results = results.filter((c) => c.source === source);
    }

    if (country && country !== 'all') {
      const normalizedCountry = country.toLowerCase() === 'uk' ? 'gb' : country.toLowerCase();
      results = results.filter((c) => c.country?.toLowerCase() === normalizedCountry);
    }

    if (language && language !== 'all') {
      const langLower = language.toLowerCase();
      results = results.filter(
        (c) =>
          c.languages.some((l) => l.toLowerCase().includes(langLower)) ||
          c.name.toLowerCase().includes(langLower)
      );
    }

    if (category && category !== 'all') {
      const catLower = category.toLowerCase();
      results = results.filter((c) => c.category?.toLowerCase().includes(catLower));
    }

    if (search) {
      const q = search.toLowerCase();
      results = results.filter((c) => c.name.toLowerCase().includes(q));
    }

    const startIndex = (numPage - 1) * numLimit;
    const paginated = results.slice(startIndex, startIndex + numLimit);

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    return res.status(200).json({
      total: results.length,
      total_pages: Math.ceil(results.length / numLimit) || 1,
      page: numPage,
      limit: numLimit,
      cached: Boolean(channelsCache),
      last_updated: lastFetch,
      sources,
      results: paginated,
    });
  } catch (err: any) {
    fetchInProgress = false;
    if (channelsCache && channelsCache.length > 0) {
      const fallbackLimit = Math.min(numLimit, 50);
      const sliced = channelsCache.slice(0, fallbackLimit);
      return res.status(200).json({
        total: channelsCache.length,
        total_pages: Math.ceil(channelsCache.length / fallbackLimit) || 1,
        page: 1,
        limit: fallbackLimit,
        cached: true,
        last_updated: lastFetch,
        sources: [],
        results: sliced,
        error: 'Using stale cached data due to refresh error',
      });
    }

    return res.status(500).json({
      error: 'Failed to fetch channels',
      details: process.env.NODE_ENV === 'development' ? err?.message : undefined,
    });
  }
}
