import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { WebView } from 'react-native-webview';
import { AlertCircle, RefreshCcw, SkipForward } from 'lucide-react-native';
import ThemeText from './ThemeText';
import { Colors } from '../constants/theme';
import { LiveChannelDrm, withAuthTokenUrl } from '../services/livetv';

export type PlayerEngine = 'auto' | 'native' | 'hlsjs' | 'shaka';

interface LiveTvPlayerProps {
  src: string;
  isMpd?: boolean;
  drm?: LiveChannelDrm;
  clearKeys?: Record<string, string>;
  headers?: Record<string, string>;
  cookie?: string;
  userAgent?: string;
  engine?: PlayerEngine;
  autoPlay?: boolean;
  paused?: boolean;
  volume?: number;
  playbackRate?: number;
  pipRequestId?: number;
  seekRequest?: { delta: number; id: number } | null;
  muted?: boolean;
  showControls?: boolean;
  showLiveBadge?: boolean;
  hasBackup?: boolean;
  contentFit?: 'contain' | 'cover' | 'fill';
  onError?: (err?: string) => void;
  onReady?: () => void;
}

function resolveClearKeys(
  drm?: LiveChannelDrm,
  clearKeys?: Record<string, string>
): Record<string, string> {
  const out: Record<string, string> = {};
  if (clearKeys) {
    for (const [k, v] of Object.entries(clearKeys)) {
      if (k && v) out[k.toLowerCase()] = v.toLowerCase();
    }
  }
  if (drm?.keyId && drm?.key) {
    out[drm.keyId.toLowerCase()] = drm.key.toLowerCase();
  }
  return out;
}

function detectFormat(src: string, isMpd?: boolean): 'mpd' | 'hls' | 'direct' {
  if (isMpd || /\.mpd(\?|$)/i.test(src) || /\/manifest\.mpd/i.test(src)) return 'mpd';
  if (/\.(m3u8|m3u)(\?|$)/i.test(src) || /playlist|index\.m3u8|master\.m3u8/i.test(src)) return 'hls';
  return 'direct';
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;
    out += B64_CHARS[b1 >> 2];
    out += B64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    out += i + 1 < len ? B64_CHARS[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    out += i + 2 < len ? B64_CHARS[b3 & 63] : '=';
  }
  return out;
}

function buildShakaHtml(
  src: string,
  clearKeys: Record<string, string>,
  headers: Record<string, string>,
  muted = false,
  showControls = true
): string {
  const safeSrc = JSON.stringify(src);
  const safeKeys = JSON.stringify(Object.keys(clearKeys).length > 0 ? clearKeys : null);
  const safeHeaders = JSON.stringify(headers || {});

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
    video { width: 100%; height: 100%; object-fit: contain; background: #000; }
  </style>
</head>
<body>
  <video id="video" ${muted ? 'muted' : ''} autoplay playsinline ${showControls ? 'controls' : ''}></video>
  <script>
    (function () {
      const video = document.getElementById('video');
      const notify = (payload) => {
        try {
          const msg = JSON.stringify(payload);
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(msg);
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage(msg, '*');
          }
        } catch (e) {}
      };

      // React Native native fetch() bridge to avoid WebView Origin: https://localhost 403 WAF blocks
      const pending = {};
      let nextReqId = 1;
      window.__rnNetRes = function (payload) {
        try {
          const [id, status, ok, finalUrl, contentType, b64, errMsg] = payload;
          const entry = pending[id];
          if (!entry) return;
          delete pending[id];
          if (errMsg) {
            entry.reject(new Error(errMsg));
            return;
          }
          const bin = atob(b64 || '');
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          entry.resolve({
            status,
            ok,
            uri: finalUrl,
            headers: { 'content-type': contentType || '' },
            data: u8.buffer,
          });
        } catch (err) {
          // ignore
        }
      };

      function loadScript(url) {
        return new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = url;
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }

      async function boot() {
        try {
          if (!window.shaka) {
            try {
              await loadScript('https://cdn.jsdelivr.net/npm/shaka-player@4.7.11/dist/shaka-player.compiled.js');
            } catch (e1) {
              await loadScript('https://cdnjs.cloudflare.com/ajax/libs/shaka-player/4.7.11/shaka-player.compiled.js');
            }
          }
          shaka.polyfill.installAll();
          if (!shaka.Player.isBrowserSupported()) {
            notify({ type: 'error', message: 'DASH playback not supported on this WebView' });
            return;
          }

          const clearKeys = ${safeKeys};
          const reqHeaders = ${safeHeaders};
          const appendToken = (url) => {
            try {
              const ck = reqHeaders.Cookie || reqHeaders.cookie || '';
              const m = String(ck).match(/__hdnea__=([^;]+)/);
              if (m && url && !url.includes('__hdnea__=')) {
                const sep = url.includes('?') ? '&' : '?';
                return url + sep + '__hdnea__=' + m[1];
              }
            } catch (e) {}
            return url;
          };

          // Bridge http/https via React Native native fetch() when running inside native WebView
          if (window.ReactNativeWebView && shaka.net && shaka.net.NetworkingEngine) {
            const rnScheme = function (uri, request, requestType) {
              const finalUrl = appendToken(uri);
              const t0 = Date.now();
              const headers = Object.assign({}, reqHeaders || {}, request.headers || {});
              const p = new Promise(function (resolve, reject) {
                const id = nextReqId++;
                pending[id] = {
                  resolve: function (res) {
                    if (!res.ok) {
                      reject(new shaka.util.Error(
                        shaka.util.Error.Severity.RECOVERABLE,
                        shaka.util.Error.Category.NETWORK,
                        shaka.util.Error.Code.BAD_HTTP_STATUS,
                        finalUrl,
                        res.status,
                        '',
                        res.headers,
                        requestType
                      ));
                      return;
                    }
                    resolve({
                      uri: res.uri || finalUrl,
                      originalUri: uri,
                      data: res.data,
                      headers: res.headers,
                      timeMs: Date.now() - t0,
                    });
                  },
                  reject: function (err) {
                    reject(new shaka.util.Error(
                      shaka.util.Error.Severity.RECOVERABLE,
                      shaka.util.Error.Category.NETWORK,
                      shaka.util.Error.Code.HTTP_ERROR,
                      finalUrl,
                      err && err.message ? err.message : 'Network error'
                    ));
                  },
                };
                notify({ type: 'net_req', id, url: finalUrl, headers });
              });
              return new shaka.util.AbortableOperation(p, function () {
                return Promise.resolve();
              });
            };
            const appPriority = (shaka.net.NetworkingEngine.PluginPriority && shaka.net.NetworkingEngine.PluginPriority.APPLICATION) || 4;
            shaka.net.NetworkingEngine.registerScheme('https', rnScheme, appPriority);
            shaka.net.NetworkingEngine.registerScheme('http', rnScheme, appPriority);
          }

          const player = new shaka.Player();
          await player.attach(video);

          const config = {
            streaming: {
              lowLatencyMode: false,
              bufferingGoal: 16,
              rebufferingGoal: 2,
              alwaysStreamText: false,
              retryParameters: { maxAttempts: 3, baseDelay: 500, backoffFactor: 1.6 }
            },
            manifest: {
              retryParameters: { maxAttempts: 3, baseDelay: 400, backoffFactor: 1.5 }
            }
          };
          if (clearKeys) {
            config.drm = { clearKeys };
          }
          player.configure(config);

          const net = player.getNetworkingEngine();
          if (net && reqHeaders && Object.keys(reqHeaders).length > 0 && !window.ReactNativeWebView) {
            net.registerRequestFilter(function (type, request) {
              for (const [k, v] of Object.entries(reqHeaders)) {
                const lower = k.toLowerCase();
                if (lower === 'cookie' || lower === 'user-agent' || lower === 'referer' || lower === 'origin') {
                  if (lower === 'cookie' && request.uris && request.uris[0]) {
                    request.uris[0] = appendToken(request.uris[0]);
                  }
                  continue;
                }
                request.headers[k] = v;
              }
            });
          }

          player.addEventListener('error', function (event) {
            const code = event && event.detail ? event.detail.code : 'unknown';
            notify({ type: 'error', message: 'Shaka error ' + code });
          });

          await player.load(appendToken(${safeSrc}));
          video.play().catch(function () {});
          notify({ type: 'ready' });
        } catch (e) {
          notify({ type: 'error', message: String((e && e.message) || e) });
        }
      }

      boot();
    })();
  </script>
</body>
</html>`;
}

function buildHlsJsHtml(
  src: string,
  headers: Record<string, string>,
  muted = false,
  showControls = true,
  hasBackup = false
): string {
  const safeSrc = JSON.stringify(src);
  const safeHeaders = JSON.stringify(headers || {});
  const maxRetries = hasBackup ? 0 : 2;

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
    video { width: 100%; height: 100%; object-fit: contain; background: #000; }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js" onerror="var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js';document.head.appendChild(s);"></script>
</head>
<body>
  <video id="video" ${muted ? 'muted' : ''} autoplay playsinline ${showControls ? 'controls' : ''}></video>
  <script>
    (function () {
      const video = document.getElementById('video');
      const src = ${safeSrc};
      const reqHeaders = ${safeHeaders};
      const notify = (payload) => {
        try {
          const msg = JSON.stringify(payload);
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(msg);
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage(msg, '*');
          }
        } catch (e) {}
      };

      const appendCookieToken = (url) => {
        try {
          const cookieVal = reqHeaders.Cookie || reqHeaders.cookie || '';
          const m = String(cookieVal).match(/__hdnea__=([^;]+)/);
          if (m && url && !url.includes('__hdnea__=')) {
            const sep = url.includes('?') ? '&' : '?';
            return url + sep + '__hdnea__=' + m[1];
          }
        } catch (e) {}
        return url;
      };

      if (window.Hls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          backBufferLength: 30,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 10,
          liveDurationInfinity: true,
          manifestLoadingMaxRetry: ${maxRetries},
          levelLoadingMaxRetry: ${maxRetries},
          fragLoadingMaxRetry: ${hasBackup ? 1 : 3},
          xhrSetup: function (xhr, url) {
            const nextUrl = appendCookieToken(url);
            if (nextUrl !== url) {
              try { xhr.open('GET', nextUrl, true); } catch (e) {}
            }
            for (const [k, v] of Object.entries(reqHeaders)) {
              const lower = k.toLowerCase();
              if (lower === 'cookie' || lower === 'user-agent' || lower === 'referer' || lower === 'origin') continue;
              try { xhr.setRequestHeader(k, v); } catch (e) {}
            }
          }
        });
        hls.loadSource(appendCookieToken(src));
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, function () {
          video.play().catch(function () {});
          notify({ type: 'ready' });
        });
        let netRetries = 0;
        let mediaRetries = 0;
        const maxErrRetries = ${maxRetries};
        hls.on(Hls.Events.ERROR, function (event, data) {
          if (data && data.fatal) {
            const code = data.response && data.response.code;
            const isDeadHttp = code === 400 || code === 401 || code === 403 || code === 404 || code === 410 || code === 451;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !isDeadHttp && netRetries < maxErrRetries) {
              netRetries++;
              setTimeout(() => hls.startLoad(), 700 * netRetries);
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < maxErrRetries) {
              mediaRetries++;
              hls.recoverMediaError();
            } else {
              hls.destroy();
              notify({ type: 'error', message: data.details || 'HLS stream failed' });
            }
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = appendCookieToken(src);
        video.addEventListener('loadedmetadata', () => {
          video.play().catch(() => {});
          notify({ type: 'ready' });
        });
        video.addEventListener('error', () => notify({ type: 'error', message: 'Native HLS error' }));
      } else {
        video.src = src;
        video.addEventListener('canplay', () => {
          video.play().catch(() => {});
          notify({ type: 'ready' });
        });
        video.addEventListener('error', () => notify({ type: 'error', message: 'Unsupported stream format' }));
      }
    })();
  </script>
</body>
</html>`;
}

const NativeStreamPlayer: React.FC<LiveTvPlayerProps> = ({
  src,
  headers,
  isMpd,
  autoPlay = true,
  paused = false,
  volume = 1,
  playbackRate = 1,
  pipRequestId = 0,
  seekRequest = null,
  muted = false,
  showControls = true,
  showLiveBadge = true,
  hasBackup = false,
  contentFit = 'contain',
  onError,
  onReady,
}) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const statusRef = useRef<'loading' | 'ready' | 'error'>('loading');
  statusRef.current = status;
  const [retryCount, setRetryCount] = useState(0);
  const videoViewRef = useRef<any>(null);
  const onErrorRef = useRef(onError);
  const onReadyRef = useRef(onReady);
  onErrorRef.current = onError;
  onReadyRef.current = onReady;

  const format = detectFormat(src, isMpd);
  const videoSource = useMemo(() => {
    const cleanHeaders = headers && Object.keys(headers).length > 0 ? headers : undefined;
    if (Platform.OS === 'web') {
      return src;
    }
    return {
      uri: src,
      headers: cleanHeaders,
      contentType: format === 'hls' ? ('hls' as const) : format === 'mpd' ? ('dash' as const) : ('auto' as const),
    };
  }, [src, headers, format]);

  const player = useVideoPlayer(videoSource as any, (p) => {
    p.loop = false;
    p.muted = muted;
    p.timeUpdateEventInterval = 0;
    if (autoPlay) {
      try {
        p.play();
      } catch {
        // ignore autoplay block
      }
    }
  });

  useEffect(() => {
    try {
      player.muted = muted || volume <= 0;
      player.volume = Math.max(0, Math.min(1, volume));
    } catch {
      // ignore
    }
  }, [player, muted, volume]);

  useEffect(() => {
    try {
      player.playbackRate = playbackRate;
    } catch {
      // ignore if unsupported
    }
  }, [player, playbackRate]);

  useEffect(() => {
    if (!pipRequestId) return;
    try {
      videoViewRef.current?.startPictureInPicture?.();
    } catch {
      // ignore if PiP unavailable on device
    }
  }, [pipRequestId]);

  useEffect(() => {
    try {
      if (paused) {
        player.pause();
      } else if (autoPlay) {
        player.play();
      }
    } catch {
      // ignore
    }
  }, [player, paused, autoPlay]);

  useEffect(() => {
    if (!seekRequest || !seekRequest.id) return;
    try {
      if (typeof (player as any).seekBy === 'function') {
        (player as any).seekBy(seekRequest.delta);
      } else if (typeof player.currentTime === 'number') {
        player.currentTime = Math.max(0, player.currentTime + seekRequest.delta);
      }
    } catch {
      // ignore if live stream doesn't allow seek
    }
  }, [player, seekRequest]);

  useEffect(() => {
    setStatus('loading');
    statusRef.current = 'loading';
    setRetryCount(0);
    try {
      player.muted = muted || volume <= 0;
      player.volume = Math.max(0, Math.min(1, volume));
    } catch {
      // ignore
    }
    const safetyTimer = setTimeout(() => {
      if (statusRef.current === 'loading') {
        statusRef.current = 'error';
        setStatus('error');
        onErrorRef.current?.('Stream timed out');
      }
    }, hasBackup ? 8000 : 12000);
    return () => clearTimeout(safetyTimer);
  }, [src, muted, player, hasBackup]);

  useEffect(() => {
    const sub = player.addListener('statusChange', (payload: any) => {
      const next = payload?.status;
      if (next === 'readyToPlay') {
        setStatus('ready');
        statusRef.current = 'ready';
        onReadyRef.current?.();
      } else if (next === 'error') {
        if (retryCount < (hasBackup ? 0 : 1)) {
          setRetryCount((c) => c + 1);
          setTimeout(() => {
            try {
              if (typeof (player as any).replaceAsync === 'function') {
                (player as any)
                  .replaceAsync(videoSource as any)
                  .then(() => {
                    if (autoPlay) player.play();
                  })
                  .catch(() => {
                    setStatus('error');
                    onErrorRef.current?.('Stream playback error');
                  });
              } else {
                player.replace(videoSource as any);
                if (autoPlay) player.play();
              }
            } catch {
              setStatus('error');
              onErrorRef.current?.('Stream playback error');
            }
          }, 800);
        } else {
          setStatus('error');
          onErrorRef.current?.(payload?.error?.message || 'Stream unavailable');
        }
      }
    });

    return () => {
      try {
        sub.remove();
      } catch {
        // ignore
      }
    };
  }, [player, videoSource, autoPlay, hasBackup, retryCount]);

  const badgeLabel = format === 'hls' ? 'LIVE • HLS' : format === 'mpd' ? 'LIVE • DASH' : 'LIVE';

  return (
    <View style={styles.container}>
      <VideoView
        ref={videoViewRef}
        style={styles.video}
        player={player}
        nativeControls={showControls}
        contentFit={contentFit}
        surfaceType={Platform.OS === 'android' ? 'textureView' : undefined}
        allowsFullscreen={showControls}
        allowsPictureInPicture
      />

      {status === 'loading' && (
        <View style={styles.centerOverlay} pointerEvents="none">
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      )}

      {showLiveBadge && (
        <View style={styles.liveBadge} pointerEvents="none">
          <View style={styles.liveDot} />
          <ThemeText style={styles.liveText}>{badgeLabel}</ThemeText>
        </View>
      )}
    </View>
  );
};

function isDeadNetworkError(err?: string): boolean {
  if (!err) return false;
  return /400|401|403|404|410|451|502|503|504|UnknownHost|ENOTFOUND|ECONNREFUSED|timed out|Unable to connect/i.test(
    err
  );
}

const WebEnginePlayer: React.FC<{
  html: string;
  userAgent?: string;
  badgeLabel: string;
  showLiveBadge?: boolean;
  timeoutMs?: number;
  onError?: (err?: string) => void;
  onReady?: () => void;
}> = ({ html, badgeLabel, showLiveBadge = true, timeoutMs = 18000, onError, onReady }) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const statusRef = useRef<'loading' | 'ready' | 'error'>('loading');
  statusRef.current = status;
  const webViewRef = useRef<any>(null);
  const mountedRef = useRef(true);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setStatus('loading');
    statusRef.current = 'loading';
    const safetyTimer = setTimeout(() => {
      if (statusRef.current === 'loading') {
        statusRef.current = 'error';
        setStatus('error');
        onErrorRef.current?.('Stream timed out');
      }
    }, timeoutMs);
    return () => clearTimeout(safetyTimer);
  }, [html, timeoutMs]);

  const handleBridgeRequest = async (id: number, url: string, hdrs?: Record<string, string>) => {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: hdrs && Object.keys(hdrs).length > 0 ? hdrs : undefined,
      });
      clearTimeout(t);
      const buf = await res.arrayBuffer();
      const b64 = arrayBufferToBase64(buf);
      if (!mountedRef.current || !webViewRef.current) return;
      const payload = JSON.stringify([
        id,
        res.status,
        res.ok,
        res.url || url,
        res.headers.get('content-type') || '',
        b64,
        null,
      ]);
      webViewRef.current.injectJavaScript(`window.__rnNetRes&&window.__rnNetRes(${payload});true;`);
    } catch (err: any) {
      if (!mountedRef.current || !webViewRef.current) return;
      const payload = JSON.stringify([
        id,
        0,
        false,
        url,
        '',
        '',
        err?.message || 'Bridge fetch error',
      ]);
      webViewRef.current.injectJavaScript(`window.__rnNetRes&&window.__rnNetRes(${payload});true;`);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          srcDoc={html}
          style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#000' }}
          allow="autoplay; fullscreen; encrypted-media"
          title="Live TV Stream"
        />
        {showLiveBadge && (
          <View style={styles.liveBadge} pointerEvents="none">
            <View style={styles.liveDot} />
            <ThemeText style={styles.liveText}>{badgeLabel}</ThemeText>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html, baseUrl: 'https://localhost' }}
        style={styles.video}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        mixedContentMode="always"
        originWhitelist={['*']}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'net_req' && typeof msg.id === 'number' && msg.url) {
              handleBridgeRequest(msg.id, msg.url, msg.headers);
            } else if (msg.type === 'ready') {
              setStatus('ready');
              onReady?.();
            } else if (msg.type === 'error') {
              setStatus('error');
              onError?.(msg.message);
            }
          } catch {
            // ignore
          }
        }}
        onError={() => {
          setStatus('error');
          onError?.('Unable to load stream player');
        }}
      />
      {status === 'loading' && (
        <View style={styles.centerOverlay} pointerEvents="none">
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      )}
      {showLiveBadge && (
        <View style={styles.liveBadge} pointerEvents="none">
          <View style={styles.liveDot} />
          <ThemeText style={styles.liveText}>{badgeLabel}</ThemeText>
        </View>
      )}
    </View>
  );
};

export const LiveTvPlayer: React.FC<LiveTvPlayerProps> = (props) => {
  const {
    src,
    isMpd,
    drm,
    clearKeys,
    headers,
    cookie,
    userAgent,
    engine = 'auto',
    muted = false,
    showControls = true,
    showLiveBadge = true,
    onError,
    onReady,
  } = props;

  const [autoFallbackToHlsJs, setAutoFallbackToHlsJs] = useState(false);

  useEffect(() => {
    setAutoFallbackToHlsJs(false);
  }, [src, engine]);

  const mergedHeaders = useMemo(() => {
    const out: Record<string, string> = { ...(headers || {}) };
    if (userAgent && !out['User-Agent']) out['User-Agent'] = userAgent;
    if (cookie && !out['Cookie']) out['Cookie'] = cookie;
    return out;
  }, [headers, userAgent, cookie]);

  const effectiveSrc = useMemo(
    () => withAuthTokenUrl(src, cookie || mergedHeaders['Cookie']),
    [src, cookie, mergedHeaders]
  );

  const resolvedKeys = useMemo(() => resolveClearKeys(drm, clearKeys), [drm, clearKeys]);
  const hasDrm = Object.keys(resolvedKeys).length > 0;
  const format = detectFormat(effectiveSrc, isMpd);

  // Shaka DASH engine (forced or auto for MPD / ClearKey DRM streams)
  if (engine === 'shaka' || (engine === 'auto' && (format === 'mpd' || hasDrm))) {
    const shakaHtml = buildShakaHtml(effectiveSrc, resolvedKeys, mergedHeaders, muted, showControls);
    const badgeLabel = hasDrm ? 'LIVE • DRM' : 'LIVE • DASH';
    return (
      <WebEnginePlayer
        html={shakaHtml}
        userAgent={mergedHeaders['User-Agent']}
        badgeLabel={badgeLabel}
        showLiveBadge={showLiveBadge}
        timeoutMs={props.hasBackup ? 13000 : 20000}
        onError={onError}
        onReady={onReady}
      />
    );
  }

  // HLS.js engine (forced, or auto-fallback when native expo-video fails on HLS/disguised playlists)
  if (
    engine === 'hlsjs' ||
    (engine === 'auto' && (autoFallbackToHlsJs || (Platform.OS === 'web' && format === 'hls')))
  ) {
    const hlsHtml = buildHlsJsHtml(effectiveSrc, mergedHeaders, muted, showControls, Boolean(props.hasBackup));
    return (
      <WebEnginePlayer
        html={hlsHtml}
        userAgent={mergedHeaders['User-Agent']}
        badgeLabel="LIVE • HLS.JS"
        showLiveBadge={showLiveBadge}
        timeoutMs={props.hasBackup ? 9000 : 16000}
        onError={onError}
        onReady={onReady}
      />
    );
  }

  // Native expo-video player with fast-fail to backup URLs on dead HTTP/DNS errors,
  // or automatic fallback to HLS.js for codec/container issues
  return (
    <NativeStreamPlayer
      {...props}
      src={effectiveSrc}
      headers={mergedHeaders}
      onError={(err) => {
        if (props.hasBackup && isDeadNetworkError(err)) {
          onError?.(err);
          return;
        }
        if (engine === 'auto' && !autoFallbackToHlsJs && format !== 'mpd') {
          setAutoFallbackToHlsJs(true);
          return;
        }
        onError?.(err);
      }}
    />
  );
};

interface PlayerErrorOverlayProps {
  channelName: string;
  hasBackup: boolean;
  onRetry: () => void;
  onNextBackup: () => void;
  onSwitchEngine?: () => void;
}

export const LiveTvPlayerError: React.FC<PlayerErrorOverlayProps> = ({
  channelName,
  hasBackup,
  onRetry,
  onNextBackup,
  onSwitchEngine,
}) => (
  <View style={styles.errorOverlay}>
    <AlertCircle color="#FF453A" size={34} />
    <ThemeText style={styles.errorTitle}>Stream Unavailable</ThemeText>
    <ThemeText style={styles.errorSubtitle} numberOfLines={2}>
      Could not connect to {channelName}. Try retrying, switching engine, or trying a backup stream.
    </ThemeText>
    <View style={styles.errorActions}>
      <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
        <RefreshCcw color="#FFF" size={14} />
        <ThemeText style={styles.retryText}>Retry</ThemeText>
      </TouchableOpacity>
      {onSwitchEngine && (
        <TouchableOpacity style={styles.retryBtn} onPress={onSwitchEngine} activeOpacity={0.8}>
          <ThemeText style={styles.retryText}>Switch Engine</ThemeText>
        </TouchableOpacity>
      )}
      {hasBackup && (
        <TouchableOpacity style={styles.backupBtn} onPress={onNextBackup} activeOpacity={0.8}>
          <SkipForward color="#000" size={14} />
          <ThemeText style={styles.backupText}>Next Stream</ThemeText>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    minHeight: 160,
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  centerOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  liveBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(220, 38, 38, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  errorTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  errorSubtitle: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2C2C2E',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  backupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  backupText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default LiveTvPlayer;
