const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 410]);

function isBlockedHost(hostname: string): boolean {
  const h = (hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '0.0.0.0') return true;
  if (h.endsWith('.local') || h.endsWith('.internal')) return true;

  // IPv4 private ranges
  const parts = h.split('.');
  if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p))) {
    const [a, b] = parts.map((p) => parseInt(p, 10));
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 169 && b === 254) return true; // link-local metadata
    if (a === 0) return true;
  }

  // IPv6 private / link-local
  if (h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;

  return false;
}

function validateTargetUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (isBlockedHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function rewritePlaylist(text: string, baseUrl: string): string {
  const makeProxyUrl = (candidate: string): string => {
    try {
      const abs = new URL(candidate.trim(), baseUrl).href;
      return `/api/proxy?url=${encodeURIComponent(abs)}`;
    } catch {
      return candidate;
    }
  };

  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." inside #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA, etc.
        return line.replace(/URI="([^"]+)"/gi, (_match, uriVal) => {
          return `URI="${makeProxyUrl(uriVal)}"`;
        });
      }
      // Rewrite relative or absolute segment / sub-playlist lines
      return makeProxyUrl(trimmed);
    })
    .join('\n');
}

async function fetchUpstreamWithRetry(
  targetUrl: string,
  headers: Record<string, string>,
  timeoutMs: number,
  clientSignal: AbortSignal
): Promise<Response> {
  let lastError: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (clientSignal.aborted) {
      throw new Error('Client disconnected');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    clientSignal.addEventListener('abort', onAbort, { once: true });

    try {
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });

      if (!upstream.ok) {
        if (NON_RETRYABLE_STATUSES.has(upstream.status)) {
          return upstream;
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
      }
      return upstream;
    } catch (err) {
      lastError = err;
      if (clientSignal.aborted || attempt === 2) break;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
      clientSignal.removeEventListener('abort', onAbort);
    }
  }
  throw lastError || new Error('Upstream fetch failed');
}

export default async function handler(req: any, res: any) {
  // Handle CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const rawUrl = String(req?.query?.url || '').trim();
  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing required "url" query parameter.' });
  }

  const parsed = validateTargetUrl(rawUrl);
  if (!parsed) {
    return res.status(403).json({ error: 'Forbidden or invalid target URL.' });
  }

  const isPlaylistUrl = /\.(m3u8|m3u)(\?|$)/i.test(parsed.pathname + parsed.search);
  const timeoutMs = isPlaylistUrl ? 15000 : 20000;

  const clientAbort = new AbortController();
  req.on?.('close', () => {
    if (!res.writableEnded) {
      clientAbort.abort();
    }
  });

  const forwardHeaders: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: '*/*',
    Referer: `${parsed.origin}/`,
    Origin: parsed.origin,
  };
  if (req.headers?.range) {
    forwardHeaders['Range'] = String(req.headers.range);
  }

  try {
    const upstream = await fetchUpstreamWithRetry(
      parsed.href,
      forwardHeaders,
      timeoutMs,
      clientAbort.signal
    );

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: `Upstream returned HTTP ${upstream.status}`,
      });
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const isPlaylistResponse =
      isPlaylistUrl ||
      /mpegurl|vnd\.apple\.mpegurl|text\/plain/i.test(contentType);

    if (isPlaylistResponse) {
      const text = await upstream.text();
      if (text.trimStart().startsWith('#EXTM3U') || isPlaylistUrl) {
        const rewritten = rewritePlaylist(text, upstream.url || parsed.href);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return res.status(200).send(rewritten);
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return res.status(200).send(text);
    }

    // Binary streaming with Range headers + backpressure
    const passthroughHeaders = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
    ];
    for (const h of passthroughHeaders) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.status(upstream.status);

    if (!upstream.body) {
      return res.end();
    }

    const reader = upstream.body.getReader();
    try {
      while (true) {
        if (clientAbort.signal.aborted || res.writableEnded) break;
        const { done, value } = await reader.read();
        if (done) break;
        const canContinue = res.write(Buffer.from(value));
        if (!canContinue) {
          await new Promise<void>((resolve) => {
            const onDrain = () => resolve();
            const onClose = () => resolve();
            res.once('drain', onDrain);
            res.once('close', onClose);
          });
        }
      }
    } finally {
      reader.cancel().catch(() => {});
    }

    if (!res.writableEnded) {
      res.end();
    }
  } catch (err: any) {
    if (clientAbort.signal.aborted || res.writableEnded) return;
    if (!res.headersSent) {
      return res.status(502).json({
        error: 'Failed to proxy stream',
        details: process.env.NODE_ENV === 'development' ? err?.message : undefined,
      });
    }
    res.end();
  }
}
