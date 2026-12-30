export interface StreamBuildContext {
  tmdbId?: number | string | null;
  imdbId?: string | null;
  anilistId?: number | string | null;
  malId?: number | string | null;
  type: 'movie' | 'tv' | 'anime';
  season?: number;
  episode?: number;
  isAnimeMovie?: boolean;
}

export interface StreamingServerEntry {
  id: string;
  name: string;
  provider: string;
  quality: string;
  speed: string;
  tag?: string;
  animeOnly?: boolean;
  animeMode?: 'anilist' | 'mal';
  requiresImdb?: boolean;
  checkable: boolean;
  buildUrl: (ctx: StreamBuildContext) => string | null;
}

function cleanDigits(val?: number | string | null): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).replace(/^al-/i, '').trim();
  return /^\d+$/.test(s) && Number(s) > 0 ? s : null;
}

function cleanImdb(imdbId?: string | null): string | null {
  if (!imdbId) return null;
  const s = String(imdbId).trim();
  return /^tt\d+$/i.test(s) ? s : null;
}

function pad2(n?: number): string {
  return String(Math.max(1, Number(n) || 1)).padStart(2, '0');
}

function isSeries(ctx: StreamBuildContext): boolean {
  return (ctx.type === 'tv' || ctx.type === 'anime') && !ctx.isAnimeMovie;
}

function buildVidFast(ctx: StreamBuildContext, server?: string): string | null {
  const id = cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId);
  if (!id) return null;
  const s = Math.max(1, Number(ctx.season) || 1);
  const e = Math.max(1, Number(ctx.episode) || 1);
  const srv = server ? `&server=${encodeURIComponent(server)}` : '';
  return isSeries(ctx)
    ? `https://player.vidfast.vc/tv/${id}/${s}/${e}?autoPlay=true&theme=3B82F6&title=true&poster=true&nextButton=true&autoNext=true${srv}`
    : `https://player.vidfast.vc/movie/${id}?autoPlay=true&theme=3B82F6&title=true&poster=true${srv}`;
}

function buildVidBolt(
  ctx: StreamBuildContext,
  domain: 'vidbolt.xyz' | 'vidbolt.st',
  mode: 'tmdb' | 'anilist' | 'mal',
  hindi = false
): string | null {
  const s = Math.max(1, Number(ctx.season) || 1);
  const e = Math.max(1, Number(ctx.episode) || 1);
  const audio = hindi ? '&audio=hindi' : '';

  if (mode === 'mal') {
    const mal = cleanDigits(ctx.malId);
    return mal
      ? `https://${domain}/anime/mal/${mal}/${e}?theme=3B82F6&autoPlay=true&landscape=true&nextEpisodeButton=true&episodesButton=true${audio}`
      : null;
  }

  if (mode === 'anilist' && ctx.type === 'anime') {
    const al = cleanDigits(ctx.anilistId);
    if (al) {
      return `https://${domain}/anime/${al}/${e}?theme=3B82F6&autoPlay=true&landscape=true&nextEpisodeButton=true&episodesButton=true${audio}`;
    }
  }

  const tmdb = cleanDigits(ctx.tmdbId);
  if (!tmdb) return null;
  return isSeries(ctx)
    ? `https://${domain}/tv/${tmdb}/${s}/${e}?theme=3B82F6&autoPlay=true&landscape=true&nextEpisodeButton=true&episodesButton=true${audio}`
    : `https://${domain}/movie/${tmdb}?theme=3B82F6&autoPlay=true&landscape=true${audio}`;
}

export const STREAMING_SERVERS: StreamingServerEntry[] = [
  // A. Primary & Recommended (29)
  {
    id: 'nxsha',
    name: 'Nxsha',
    provider: 'Primary Node',
    quality: '4K',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://nxsha.space/embed/tv/${id}/${s}/${e}?disable_app_ad=true`
        : `https://nxsha.space/embed/movie/${id}?disable_app_ad=true`;
    },
  },
  {
    id: 'modiplay',
    name: 'ModiPlay',
    provider: 'Cloud Edge',
    quality: '1080p',
    speed: 'Fast',
    checkable: false,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://rozgarlelo.modiplay.xyz/embed/tmdb/tv?id=${id}&s=${s}&e=${e}`
        : `https://rozgarlelo.modiplay.xyz/embed/tmdb/movie?id=${id}`;
    },
  },
  {
    id: 'hdplay4u',
    name: 'HDPlay4u',
    provider: 'Direct Cinema',
    quality: '1080p',
    speed: 'Fast',
    requiresImdb: true,
    checkable: true,
    buildUrl: (ctx) => {
      const imdb = cleanImdb(ctx.imdbId);
      if (!imdb) return null;
      return isSeries(ctx)
        ? `https://hdplay4u.net/series/${imdb}/s-${pad2(ctx.season)}/ep-${pad2(ctx.episode)}?embed=1`
        : `https://hdplay4u.net/watch/${imdb}?embed=1`;
    },
  },
  {
    id: 'vidrift',
    name: 'VidRift',
    provider: 'Ultra 4K Node',
    quality: '4K',
    speed: 'Fast',
    animeMode: 'anilist',
    checkable: false,
    buildUrl: (ctx) => {
      const al = cleanDigits(ctx.anilistId);
      const tmdb = cleanDigits(ctx.tmdbId);
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      if (ctx.type === 'anime' && al) {
        return ctx.isAnimeMovie
          ? `https://embed.vidrift.net/embed/anilist/${al}?brandColor=3B82F6&autoskip=1`
          : `https://embed.vidrift.net/embed/anilist/${al}/${e}?brandColor=3B82F6&autoskip=1&autonext=1`;
      }
      if (!tmdb) return null;
      return isSeries(ctx)
        ? `https://embed.vidrift.net/embed/tv/${tmdb}/${s}/${e}?brandColor=3B82F6&autoskip=1&autonext=1`
        : `https://embed.vidrift.net/embed/movie/${tmdb}?brandColor=3B82F6&autoskip=1`;
    },
  },
  {
    id: 'vidrift-dub',
    name: 'VidRift (Dub)',
    provider: 'Anime Dub Node',
    quality: '1080p',
    speed: 'Fast',
    tag: 'Dub',
    animeOnly: true,
    animeMode: 'anilist',
    checkable: false,
    buildUrl: (ctx) => {
      const al = cleanDigits(ctx.anilistId);
      if (!al) return null;
      const e = Math.max(1, Number(ctx.episode) || 1);
      return ctx.isAnimeMovie
        ? `https://embed.vidrift.net/embed/anilist/${al}?brandColor=3B82F6&autoskip=1&dub=1`
        : `https://embed.vidrift.net/embed/anilist/${al}/${e}?brandColor=3B82F6&autoskip=1&autonext=1&dub=1`;
    },
  },
  {
    id: 'framex-pro',
    name: 'FrameXTV',
    provider: 'Ultra Stream',
    quality: '4K',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://framextv.pro/embed/tv/${id}/${s}/${e}?autoplay=1&muted=0`
        : `https://framextv.pro/embed/movie/${id}?autoplay=1&muted=0`;
    },
  },
  {
    id: 'vidsrc-top',
    name: 'Vidsrc.top',
    provider: 'Global Mirror',
    quality: '1080p',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://vid-src.top/embed/tv/${id}/${s}/${e}`
        : `https://vid-src.top/embed/movie/${id}`;
    },
  },
  {
    id: 'mirrorbox',
    name: 'Mirror-Box',
    provider: 'Mirror Edge',
    quality: '1080p',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const al = cleanDigits(ctx.anilistId);
      const mal = cleanDigits(ctx.malId);
      const id =
        ctx.type === 'anime'
          ? (al ? `al-${al}` : null) || (mal ? `mal-${mal}` : null) || cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId)
          : cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://mirrorboxapi.web.app/tv/${id}/${s}/${e}`
        : `https://mirrorboxapi.web.app/movie/${id}`;
    },
  },
  {
    id: 'mirrorbox-al',
    name: 'Mirror-Box (AniList)',
    provider: 'Anime Mirror',
    quality: '1080p',
    speed: 'Fast',
    animeOnly: true,
    animeMode: 'anilist',
    checkable: true,
    buildUrl: (ctx) => {
      const al = cleanDigits(ctx.anilistId);
      if (!al) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return ctx.isAnimeMovie
        ? `https://mirrorboxapi.web.app/movie/al-${al}`
        : `https://mirrorboxapi.web.app/tv/al-${al}/${s}/${e}`;
    },
  },
  {
    id: 'mirrorbox-mal',
    name: 'Mirror-Box (MAL)',
    provider: 'Anime Mirror',
    quality: '1080p',
    speed: 'Fast',
    animeOnly: true,
    animeMode: 'mal',
    checkable: true,
    buildUrl: (ctx) => {
      const mal = cleanDigits(ctx.malId);
      if (!mal) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return ctx.isAnimeMovie
        ? `https://mirrorboxapi.web.app/movie/mal-${mal}`
        : `https://mirrorboxapi.web.app/tv/mal-${mal}/${s}/${e}`;
    },
  },
  { id: 'vidfast-official', name: 'VidFast', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx) },
  { id: 'vidfast-vrapid', name: 'VidFast (VRapid)', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx, 'vrapid') },
  { id: 'vidfast-vblaze', name: 'VidFast (VBlaze)', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx, 'vblaze') },
  { id: 'vidfast-cobra', name: 'VidFast (Cobra)', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx, 'cobra') },
  { id: 'vidfast-bravo', name: 'VidFast (Bravo)', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx, 'bravo') },
  { id: 'vidfast-delta', name: 'VidFast (Delta)', provider: 'Turbo CDN', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => buildVidFast(ctx, 'delta') },
  { id: 'vidbolt-xyz', name: 'VidBolt', provider: 'Turbo Edge', quality: '4K', speed: 'Fast', animeMode: 'anilist', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.xyz', 'anilist', false) },
  { id: 'vidbolt-st', name: 'VidBolt Mirror', provider: 'Turbo Edge', quality: '4K', speed: 'Fast', animeMode: 'anilist', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.st', 'anilist', false) },
  { id: 'vidbolt-xyz-mal', name: 'VidBolt (MAL)', provider: 'Anime Edge', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'mal', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.xyz', 'mal', false) },
  { id: 'vidbolt-st-mal', name: 'VidBolt Mirror (MAL)', provider: 'Anime Edge', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'mal', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.st', 'mal', false) },
  { id: 'vidbolt-xyz-hindi', name: 'VidBolt (Hindi)', provider: 'Hindi Edge', quality: '1080p', speed: 'Fast', tag: 'Hindi', animeMode: 'anilist', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.xyz', 'anilist', true) },
  { id: 'vidbolt-st-hindi', name: 'VidBolt Mirror (Hindi)', provider: 'Hindi Edge', quality: '1080p', speed: 'Fast', tag: 'Hindi', animeMode: 'anilist', checkable: false, buildUrl: (ctx) => buildVidBolt(ctx, 'vidbolt.st', 'anilist', true) },
  {
    id: 'tgvid',
    name: 'TGVID',
    provider: 'Fast Mirror',
    quality: '1080p',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://tgvid.lovable.app/embed/tv/${id}/${s}/${e}?back=false&episodeSelector=true&autoplayNextEp=true`
        : `https://tgvid.lovable.app/embed/movie/${id}?back=false`;
    },
  },
  {
    id: '0vidads',
    name: '0VidAds',
    provider: 'Ad-Light Node',
    quality: '1080p',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://0vidads.top/embed/tv/${id}/${s}/${e}?nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true&overlay=true&color=3B82F6&branding=false`
        : `https://0vidads.top/embed/movie/${id}?overlay=true&color=3B82F6&branding=false`;
    },
  },
  {
    id: '0vidads-anime',
    name: '0VidAds Anime',
    provider: 'Anime Node',
    quality: '1080p',
    speed: 'Fast',
    animeOnly: true,
    animeMode: 'anilist',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId);
      if (!id) return null;
      return `https://0vidads.top/embed/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}`;
    },
  },
  {
    id: 'vidlink',
    name: 'VidLink Pro',
    provider: 'Ultra 4K Node',
    quality: '4K',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=3b82f6&autoplay=true`
        : `https://vidlink.pro/movie/${id}?primaryColor=3b82f6&autoplay=true`;
    },
  },
  {
    id: 'vidlink-anime-hindi',
    name: 'VidLink Anime (Hindi)',
    provider: 'Anime Node',
    quality: '1080p',
    speed: 'Fast',
    tag: 'Hindi',
    animeOnly: true,
    animeMode: 'mal',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.malId) || cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId);
      return id ? `https://vidlink.pro/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}/hindi?fallback=true&primaryColor=3b82f6` : null;
    },
  },
  {
    id: 'vidlink-anime-sub',
    name: 'VidLink Anime (Sub)',
    provider: 'Anime Node',
    quality: '1080p',
    speed: 'Fast',
    tag: 'Sub',
    animeOnly: true,
    animeMode: 'mal',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.malId) || cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId);
      return id ? `https://vidlink.pro/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}/sub?fallback=true&primaryColor=3b82f6` : null;
    },
  },
  {
    id: 'vidlink-anime-dub',
    name: 'VidLink Anime (Dub)',
    provider: 'Anime Node',
    quality: '1080p',
    speed: 'Fast',
    tag: 'Dub',
    animeOnly: true,
    animeMode: 'mal',
    checkable: true,
    buildUrl: (ctx) => {
      const id = cleanDigits(ctx.malId) || cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId);
      return id ? `https://vidlink.pro/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}/dub?fallback=true&primaryColor=3b82f6` : null;
    },
  },

  // B. Dedicated Anime Servers (20)
  { id: 'aniflow-hindi', name: 'AniFlow (Hindi)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Hindi', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=hindi` : null; } },
  { id: 'aniflow-mal-hindi', name: 'AniFlow MAL (Hindi)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Hindi', animeOnly: true, animeMode: 'mal', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.malId); return id ? `https://api.aniflow.cc/embed/anime/mal/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=hindi` : null; } },
  { id: 'aniflow-tamil', name: 'AniFlow (Tamil)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Tamil', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=tamil` : null; } },
  { id: 'aniflow-telugu', name: 'AniFlow (Telugu)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Telugu', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=telugu` : null; } },
  { id: 'aniflow-sub', name: 'AniFlow (Sub)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Sub', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=japanese` : null; } },
  { id: 'aniflow-dub', name: 'AniFlow (Dub)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Dub', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=english` : null; } },
  { id: 'aniflow-spanish', name: 'AniFlow (Spanish)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'Spanish', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=spanish` : null; } },
  { id: 'aniflow-french', name: 'AniFlow (French)', provider: 'AniFlow', quality: '1080p', speed: 'Fast', tag: 'French', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://api.aniflow.cc/embed/anime/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/audio=french` : null; } },
  { id: 'vidnest-anime-sub', name: 'VidNest (Sub)', provider: 'VidNest', quality: '1080p', speed: 'Fast', tag: 'Sub', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://vidnest.fun/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}/sub` : null; } },
  { id: 'vidnest-anime-dub', name: 'VidNest (Dub)', provider: 'VidNest', quality: '1080p', speed: 'Fast', tag: 'Dub', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://vidnest.fun/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}/dub` : null; } },
  { id: 'megaplay-sub', name: 'MegaPlay MAL (Sub)', provider: 'MegaPlay', quality: '1080p', speed: 'Fast', tag: 'Sub', animeOnly: true, animeMode: 'mal', checkable: false, buildUrl: (ctx) => { const id = cleanDigits(ctx.malId); return id ? `https://megaplay.buzz/stream/mal/${id}/${Math.max(1, Number(ctx.episode) || 1)}/sub?s=tcdn` : null; } },
  { id: 'megaplay-dub', name: 'MegaPlay MAL (Dub)', provider: 'MegaPlay', quality: '1080p', speed: 'Fast', tag: 'Dub', animeOnly: true, animeMode: 'mal', checkable: false, buildUrl: (ctx) => { const id = cleanDigits(ctx.malId); return id ? `https://megaplay.buzz/stream/mal/${id}/${Math.max(1, Number(ctx.episode) || 1)}/dub?s=tcdn` : null; } },
  { id: 'megaplay-ani-sub', name: 'MegaPlay AniList (Sub)', provider: 'MegaPlay', quality: '1080p', speed: 'Fast', tag: 'Sub', animeOnly: true, animeMode: 'anilist', checkable: false, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://megaplay.buzz/stream/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/sub?s=tcdn` : null; } },
  { id: 'megaplay-ani-dub', name: 'MegaPlay AniList (Dub)', provider: 'MegaPlay', quality: '1080p', speed: 'Fast', tag: 'Dub', animeOnly: true, animeMode: 'anilist', checkable: false, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId); return id ? `https://megaplay.buzz/stream/ani/${id}/${Math.max(1, Number(ctx.episode) || 1)}/dub?s=tcdn` : null; } },
  { id: 'vidsrc-su-anime', name: 'VidSrc.su Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://vidsrc.su/embed/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },
  { id: 'vidora-anime', name: 'Vidora Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://vidora.ac/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },
  { id: 'cinezo-anime', name: 'Cinezo Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://player.cinezo.live/embed/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },
  { id: 'vidstuck-anime', name: 'VidStuck Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://vidstuck.st/embed/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },
  { id: 'zxcstream-anime', name: 'ZXCStream Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://zxcstream.cc/player/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },
  { id: 'fprime-anime', name: 'FPrime Anime', provider: 'Anime Mirror', quality: '1080p', speed: 'Fast', animeOnly: true, animeMode: 'anilist', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.anilistId) || cleanDigits(ctx.tmdbId); return id ? `https://fprime.at/watch/anime/${id}/${Math.max(1, Number(ctx.episode) || 1)}` : null; } },

  // C. 4K (9)
  { id: 'fprime', name: 'FPrime', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://fprime.at/watch/tv/${id}/${s}/${e}` : `https://fprime.at/watch/movie/${id}`; } },
  { id: 'vidora', name: 'Vidora', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidora.ac/tv/${id}/${s}/${e}?colour=3B82F6` : `https://vidora.ac/movie/${id}?colour=3B82F6`; } },
  { id: 'cinezo', name: 'Cinezo', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://player.cinezo.live/embed/tv/${id}/${s}/${e}?autoplay=true&poster=true&primarycolor=3B82F6&secondarycolor=0a0a12&iconcolor=ffffff` : `https://player.cinezo.live/embed/movie/${id}?autoplay=true&poster=true&primarycolor=3B82F6&secondarycolor=0a0a12&iconcolor=ffffff`; } },
  { id: '111movies', name: '111Movies', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://111movies.net/tv/${id}/${s}/${e}` : `https://111movies.net/movie/${id}`; } },
  { id: 'vidstuck-st', name: 'VidStuck.st', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidstuck.st/embed/tv/${id}/${s}/${e}?nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true&overlay=true&color=3B82F6&branding=false` : `https://vidstuck.st/embed/movie/${id}?overlay=true&color=3B82F6&branding=false`; } },
  { id: 'vidqueen', name: 'VidQueen', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidqueen.st/embed/tv/${id}/${s}/${e}` : `https://vidqueen.st/embed/movie/${id}`; } },
  { id: 'maple', name: 'Maple', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://mapple.fun/watch/tv/${id}-${s}-${e}` : `https://mapple.fun/watch/movie/${id}`; } },
  { id: 'zxcstream', name: 'ZXCStream', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://zxcstream.cc/player/tv/${id}/${s}/${e}` : `https://zxcstream.cc/player/movie/${id}`; } },
  { id: 'screenscape', name: 'ScreenScape', provider: '4K Node', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://web.screenscape.fun/embed?tmdb=${id}&type=tv&s=${s}&e=${e}&lan=` : `https://web.screenscape.fun/embed?tmdb=${id}&type=movie&lan=`; } },

  // Multi-Language (4)
  ...[1, 2, 3, 4].map((node) => ({
    id: `viduki-${node}`,
    name: `Viduki ${node}`,
    provider: 'Multi-Language',
    quality: '1080p',
    speed: 'Fast',
    checkable: true,
    buildUrl: (ctx: StreamBuildContext) => {
      const id = cleanDigits(ctx.tmdbId);
      if (!id) return null;
      const s = Math.max(1, Number(ctx.season) || 1);
      const e = Math.max(1, Number(ctx.episode) || 1);
      return isSeries(ctx)
        ? `https://www.viduki.net/${node}/tv/${id}/${s}/${e}`
        : `https://www.viduki.net/${node}/movie/${id}`;
    },
  })),

  // Standard (18)
  { id: 'vidstuck-cc', name: 'VidStuck.cc', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidstuck.cc/embed/tv/${id}/${s}/${e}?nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true&overlay=true&color=3B82F6&branding=false` : `https://vidstuck.cc/embed/movie/${id}?overlay=true&color=3B82F6&branding=false`; } },
  { id: 'vidsrc-mov', name: 'VidSrc.mov', provider: 'Standard', quality: '1080p', speed: 'Normal', checkable: true, buildUrl: (ctx) => { const id = cleanImdb(ctx.imdbId) || cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidsrc.mov/embed/tv/${id}/${s}/${e}` : `https://vidsrc.mov/embed/movie/${id}`; } },
  { id: 'vidsrc-su', name: 'VidSrc.su', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidsrc.su/embed/tv/${id}/${s}/${e}` : `https://vidsrc.su/embed/movie/${id}`; } },
  { id: 'vidsrc-pm', name: 'VidSrc.pm', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidsrc.pm/embed/tv/${id}/${s}/${e}` : `https://vidsrc.pm/embed/movie/${id}`; } },
  { id: 'videasy-xyz', name: 'Videasy', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://videasy.xyz/tv/${id}/${s}/${e}` : `https://videasy.xyz/movie/${id}`; } },
  { id: 'vidrock', name: 'VidRock', provider: 'Standard', quality: '1080p', speed: 'Normal', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidrock.net/embed/tv/${id}/${s}/${e}` : `https://vidrock.net/embed/movie/${id}`; } },
  { id: 'superflix', name: 'SuperFlix', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://superflix.to/embed/tv/${id}/${s}/${e}` : `https://superflix.to/embed/movie/${id}`; } },
  { id: 'vidup-to', name: 'VidUp', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidup.to/tv/${id}/${s}/${e}` : `https://vidup.to/movie/${id}`; } },
  { id: 'movisu', name: 'Movisu', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://movisu.app/video-player/?tmdb=${id}&season=${s}&episode=${e}` : `https://movisu.app/video-player/?tmdb=${id}`; } },
  { id: 'vidspeed', name: 'VidSpeed', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://ww1.vidspeed.sbs/embed/tv/${id}/${s}/${e}/` : `https://ww1.vidspeed.sbs/embed/movie/${id}/`; } },
  { id: 'vidy-st', name: 'Vidy.st', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://www.vidy.st/tv/${id}/${s}/${e}?color=3B82F6&autoplay=true` : `https://www.vidy.st/movie/${id}?color=3B82F6&autoplay=true`; } },
  { id: 'vidcore-net', name: 'VidCore', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidcore.net/tv/${id}/${s}/${e}` : `https://vidcore.net/movie/${id}`; } },
  { id: 'cinevu', name: 'CineVu', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://embed.cinevu.icu/embed/tv/${id}/${s}/${e}` : `https://embed.cinevu.icu/embed/movie/${id}`; } },
  { id: 'waystream', name: 'WayStream', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://player.way2movies.xyz/embed/tv/${id}/${s}/${e}` : `https://player.way2movies.xyz/embed/movie/${id}`; } },
  { id: 'xpass', name: 'XPass', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://play.xpass.top/e/tv/${id}/${s}/${e}` : `https://play.xpass.top/e/movie/${id}`; } },
  { id: 'vidly', name: 'Vidly', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidly.pro/tv/${id}/${s}/${e}` : `https://vidly.pro/movie/${id}`; } },
  { id: 'playapi', name: 'PlayAPI', provider: 'Standard', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://playapi.cyou/tv/${id}/${s}/${e}` : `https://playapi.cyou/movie/${id}`; } },
  { id: 'drive-movie', name: 'Drive Movie', provider: 'Standard', quality: '1080p', speed: 'Stable', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://drive.movie/embed/tv/${id}/${s}/${e}` : `https://drive.movie/embed/movie/${id}`; } },

  // Backup (3)
  { id: 'cinesrc', name: 'CineSrc', provider: 'Backup', quality: '4K', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://cinesrc.st/embed/tv/${id}/${s}/${e}?color=%233B82F6` : `https://cinesrc.st/embed/movie/${id}?color=%233B82F6`; } },
  { id: 'vidsrc-wtf-1', name: 'VidSrc.wtf 1', provider: 'Backup', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidsrc.wtf/api/1/tv/?id=${id}&s=${s}&e=${e}&color=3B82F6` : `https://vidsrc.wtf/api/1/movie/?id=${id}&color=3B82F6`; } },
  { id: 'vidsrc-wtf-2', name: 'VidSrc.wtf 2', provider: 'Backup', quality: '1080p', speed: 'Fast', checkable: true, buildUrl: (ctx) => { const id = cleanDigits(ctx.tmdbId); if (!id) return null; const s = Math.max(1, Number(ctx.season) || 1); const e = Math.max(1, Number(ctx.episode) || 1); return isSeries(ctx) ? `https://vidsrc.wtf/api/2/tv/?id=${id}&s=${s}&e=${e}&color=3B82F6` : `https://vidsrc.wtf/api/2/movie/?id=${id}&color=3B82F6`; } },
];

export function getStreamingServersForMedia(ctx: StreamBuildContext) {
  const isAnime =
    ctx.type === 'anime' ||
    Boolean(ctx.anilistId || ctx.malId);

  if (isAnime) {
    // Mirror-Box is primary for Anime & Hindi Anime, followed by Hindi/Dub/Sub anime servers, then general fallback
    const mirrorBoxPriorityIds = ['mirrorbox', 'mirrorbox-al', 'mirrorbox-mal'];
    const mirrorBoxFirst = mirrorBoxPriorityIds
      .map((id) => STREAMING_SERVERS.find((s) => s.id === id))
      .filter((s): s is StreamingServerEntry => Boolean(s));

    const otherAnime = STREAMING_SERVERS.filter(
      (s) =>
        !mirrorBoxPriorityIds.includes(s.id) &&
        (s.animeOnly || Boolean(s.animeMode))
    );
    const generalFallback = STREAMING_SERVERS.filter(
      (s) =>
        !mirrorBoxPriorityIds.includes(s.id) &&
        !s.animeOnly &&
        !s.animeMode
    );

    const ordered = [...mirrorBoxFirst, ...otherAnime, ...generalFallback];
    return ordered
      .map((srv) => ({
        ...srv,
        builtUrl: srv.buildUrl(ctx),
      }))
      .filter((srv) => Boolean(srv.builtUrl));
  }

  return STREAMING_SERVERS.filter((s) => !s.animeOnly)
    .map((srv) => ({
      ...srv,
      builtUrl: srv.buildUrl(ctx),
    }))
    .filter((srv) => Boolean(srv.builtUrl));
}
