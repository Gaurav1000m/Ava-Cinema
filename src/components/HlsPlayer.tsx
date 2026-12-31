import React from 'react';
import LiveTvPlayer from './LiveTvPlayer';

export interface HlsPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  paused?: boolean;
  playbackRate?: number;
  seekRequest?: { delta: number; id: number } | null;
  volume?: number;
  isLive?: boolean;
  hasBackup?: boolean;
  muted?: boolean;
  contentFit?: 'contain' | 'cover' | 'fill';
  className?: string;
  onError?: (err: any) => void;
  onReady?: () => void;
}

// Native (iOS / Android / Expo Go) implementation — intentionally zero `hls.js` import
// so Hermes never loads browser-only globals or breaks in Expo Go.
export const HlsPlayer: React.FC<HlsPlayerProps> = (props) => {
  return (
    <LiveTvPlayer
      src={props.src}
      autoPlay={props.autoPlay}
      paused={props.paused}
      volume={props.volume}
      playbackRate={props.playbackRate}
      seekRequest={props.seekRequest}
      muted={props.muted}
      showControls={false}
      showLiveBadge={props.isLive !== false}
      hasBackup={props.hasBackup}
      contentFit={props.contentFit ?? (props.muted ? 'cover' : 'contain')}
      onError={props.onError}
      onReady={props.onReady}
    />
  );
};

export default HlsPlayer;
