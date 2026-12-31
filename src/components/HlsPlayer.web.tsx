import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Hls from 'hls.js';
import ThemeText from './ThemeText';

const DEAD_HTTP_STATUSES = new Set([400, 401, 403, 404, 410, 451, 502, 503]);

export interface HlsPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  paused?: boolean;
  volume?: number;
  seekRequest?: { delta: number; id: number } | null;
  isLive?: boolean;
  hasBackup?: boolean;
  muted?: boolean;
  contentFit?: 'contain' | 'cover' | 'fill';
  className?: string;
  onError?: (err: any) => void;
  onReady?: () => void;
}

export const HlsPlayer: React.FC<HlsPlayerProps> = ({
  src,
  poster,
  autoPlay = true,
  paused = false,
  volume = 1,
  seekRequest = null,
  isLive = true,
  hasBackup = false,
  muted = false,
  contentFit,
  className = '',
  onError,
  onReady,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retryCountRef = useRef(0);
  const mediaRetryCountRef = useRef(0);
  const timeoutRef = useRef<any>(null);
  const onErrorRef = useRef(onError);
  const onReadyRef = useRef(onReady);
  onErrorRef.current = onError;
  onReadyRef.current = onReady;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !seekRequest || !seekRequest.id) return;
    try {
      video.currentTime = Math.max(0, (video.currentTime || 0) + seekRequest.delta);
    } catch {
      // ignore
    }
  }, [seekRequest]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.max(0, Math.min(1, volume));
    video.muted = muted || volume <= 0;
  }, [volume, muted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) {
      video.pause();
    } else if (autoPlay) {
      video.play().catch(() => {});
    }
  }, [paused, autoPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    retryCountRef.current = 0;
    mediaRetryCountRef.current = 0;
    video.defaultMuted = muted;
    video.muted = muted;

    const handleNativeError = (e: Event) => {
      onErrorRef.current?.({
        type: 'native_error',
        event: e,
        retriesExhausted: true,
      });
    };

    const handleLoadedMetadata = () => {
      if (autoPlay) {
        video.play().catch(() => {});
      }
      onReadyRef.current?.();
    };

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startLevel: -1,
        startPosition: -1,
        maxBufferLength: isLive ? 30 : 45,
        maxMaxBufferLength: isLive ? 60 : 90,
        backBufferLength: 30,
        maxBufferSize: 60 * 1000 * 1000,
        maxBufferHole: 0.5,
        highBufferWatchdogPeriod: 2,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 10,
        liveDurationInfinity: true,
        manifestLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: hasBackup ? 1 : 2,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: hasBackup ? 1 : 2,
        fragLoadingTimeOut: 15000,
        fragLoadingMaxRetry: hasBackup ? 1 : 2,
        debug: false,
      });

      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (autoPlay) {
          video.play().catch(() => {});
        }
        onReadyRef.current?.();
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data) return;

        if (data.fatal) {
          const httpStatus = Number(data.response?.code || 0);
          const isDeadHttp = DEAD_HTTP_STATUSES.has(httpStatus);
          const maxNetRetries = hasBackup ? (isDeadHttp ? 0 : 1) : 2;
          const maxMediaRetries = hasBackup ? 1 : 2;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            if (retryCountRef.current < maxNetRetries) {
              retryCountRef.current += 1;
              if (timeoutRef.current) clearTimeout(timeoutRef.current);
              const delay = Math.min(800 * retryCountRef.current, 2000);
              timeoutRef.current = setTimeout(() => {
                hlsRef.current?.startLoad();
              }, delay);
            } else {
              hls.destroy();
              hlsRef.current = null;
              onErrorRef.current?.({ ...data, retriesExhausted: true });
            }
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            if (mediaRetryCountRef.current < maxMediaRetries) {
              mediaRetryCountRef.current += 1;
              hls.recoverMediaError();
            } else {
              hls.destroy();
              hlsRef.current = null;
              onErrorRef.current?.({ ...data, retriesExhausted: true });
            }
          } else {
            hls.destroy();
            hlsRef.current = null;
            onErrorRef.current?.({ ...data, retriesExhausted: true });
          }
        } else if (
          data.details === Hls.ErrorDetails.BUFFER_STALLED_ERROR &&
          !video.paused
        ) {
          hls.recoverMediaError();
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      video.addEventListener('error', handleNativeError);
    } else {
      onErrorRef.current?.({
        type: 'unsupported',
        message: 'HLS is not supported in this browser.',
        retriesExhausted: true,
      });
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleNativeError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, autoPlay, isLive, hasBackup, muted]);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#000',
        overflow: 'hidden',
      }}
    >
      <video
        ref={videoRef}
        controls={false}
        autoPlay={autoPlay}
        playsInline
        muted={muted || volume <= 0}
        poster={poster}
        preload="auto"
        onError={(e) => {
          if (!hlsRef.current) {
            onErrorRef.current?.({
              type: 'video_element_error',
              event: e,
              retriesExhausted: true,
            });
          }
        }}
        style={{
          width: '100%',
          height: '100%',
          objectFit: contentFit ?? (muted ? 'cover' : 'contain'),
          backgroundColor: '#000',
          display: 'block',
        }}
      />

      {isLive && (
        <View style={styles.liveBadge} pointerEvents="none">
          <View style={styles.liveDot} />
          <ThemeText style={styles.liveText}>LIVE</ThemeText>
        </View>
      )}
    </div>
  );
};

const styles = StyleSheet.create({
  liveBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(220,38,38,0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFF',
  },
  liveText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});

export default HlsPlayer;
