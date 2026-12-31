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
  <script src="https://cdnjs.cloudflare.com/ajax/libs/shaka-player/4.7.11/shaka-player.compiled.js"></script>
</head>
<body>
  <video id="video" ${muted ? 'muted' : ''} autoplay playsinline ${showControls ? 'controls' : ''}></video>
  <script>
    (async function () {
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
      try {
        shaka.polyfill.installAll();
        if (!shaka.Player.isBrowserSupported()) {
          notify({ type: 'error', message: 'DASH playback not supported on this WebView' });
          return;
        }
        const player = new shaka.Player();
        await player.attach(video);

        const clearKeys = ${safeKeys};
        const reqHeaders = ${safeHeaders};

        const config = {
          streaming: {
            lowLatencyMode: false,
            bufferingGoal: 20,
            rebufferingGoal: 2,
            alwaysStreamText: false,
            retryParameters: { maxAttempts: 4, baseDelay: 600, backoffFactor: 1.8 }
          },
          manifest: {
            retryParameters: { maxAttempts: 3, baseDelay: 500, backoffFactor: 1.5 }
          }
        };
        if (clearKeys) {
          config.drm = { clearKeys };
        }
        player.configure(config);

        // Attach custom auth cookie / headers (e.g., JioTV __hdnea__ token)
        const net = player.getNetworkingEngine();
        if (net && reqHeaders && Object.keys(reqHeaders).length > 0) {
          net.registerRequestFilter(function (type, request) {
            for (const [k, v] of Object.entries(reqHeaders)) {
              const lower = k.toLowerCase();
              // Skip forbidden browser headers cleanly; native WebView proxy headers still work
              if (lower === 'cookie' || lower === 'user-agent') {
                try {
                  if (lower === 'cookie') {
                    // Append token as query param fallback when needed for JioTV CDN
                    const m = String(v).match(/__hdnea__=([^;]+)/);
                    if (m && request.uris && request.uris[0] && !request.uris[0].includes('__hdnea__=')) {
                      const sep = request.uris[0].includes('?') ? '&' : '?';
                      request.uris[0] = request.uris[0] + sep + '__hdnea__=' + m[1];
                    }
                  }
                } catch (e) {}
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

        await player.load(${safeSrc});
        video.play().catch(function () {});
        notify({ type: 'ready' });
      } catch (e) {
        notify({ type: 'error', message: String((e && e.message) || e) });
      }
    })();
  </script>
</body>
</html>`;
}

function buildHlsJsHtml(
  src: string,
  headers: Record<string, string>,
  muted = false,
  showControls = true
): string {
  const safeSrc = JSON.stringify(src);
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
  <script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"></script>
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
          manifestLoadingMaxRetry: 4,
          levelLoadingMaxRetry: 4,
          fragLoadingMaxRetry: 4,
          xhrSetup: function (xhr, url) {
            const nextUrl = appendCookieToken(url);
            if (nextUrl !== url) {
              try { xhr.open('GET', nextUrl, true); } catch (e) {}
            }
            for (const [k, v] of Object.entries(reqHeaders)) {
              const lower = k.toLowerCase();
              if (lower === 'cookie' || lower === 'user-agent') continue;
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
        hls.on(Hls.Events.ERROR, function (event, data) {
          if (data && data.fatal) {
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && netRetries < 2) {
              netRetries++;
              setTimeout(() => hls.startLoad(), 900 * netRetries);
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 2) {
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
    }, 12000);
    return () => clearTimeout(safetyTimer);
  }, [src, muted, player]);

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

const WebEnginePlayer: React.FC<{
  html: string;
  userAgent?: string;
  badgeLabel: string;
  showLiveBadge?: boolean;
  onError?: (err?: string) => void;
  onReady?: () => void;
}> = ({ html, userAgent, badgeLabel, showLiveBadge = true, onError, onReady }) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const statusRef = useRef<'loading' | 'ready' | 'error'>('loading');
  statusRef.current = status;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    setStatus('loading');
    statusRef.current = 'loading';
    const safetyTimer = setTimeout(() => {
      if (statusRef.current === 'loading') {
        statusRef.current = 'error';
        setStatus('error');
        onErrorRef.current?.('Stream timed out');
      }
    }, 12000);
    return () => clearTimeout(safetyTimer);
  }, [html]);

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
        source={{ html, baseUrl: 'https://localhost' }}
        style={styles.video}
        userAgent={userAgent}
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
            if (msg.type === 'ready') {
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
    const hlsHtml = buildHlsJsHtml(effectiveSrc, mergedHeaders, muted, showControls);
    return (
      <WebEnginePlayer
        html={hlsHtml}
        userAgent={mergedHeaders['User-Agent']}
        badgeLabel="LIVE • HLS.JS"
        showLiveBadge={showLiveBadge}
        onError={onError}
        onReady={onReady}
      />
    );
  }

  // Native expo-video player with automatic fallback to HLS.js for HLS/non-standard streams
  return (
    <NativeStreamPlayer
      {...props}
      src={effectiveSrc}
      headers={mergedHeaders}
      onError={(err) => {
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
