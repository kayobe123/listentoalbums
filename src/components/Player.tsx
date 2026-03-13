import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { playAlbum, type Album } from "../spotify/api";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Spotify: any;
    onSpotifyWebPlaybackSDKReady: () => void;
  }
}

interface PlayerProps {
  album: Album;
  accessToken: string;
  onClose: () => void;
}

interface TrackState {
  name: string;
  number: number;
  total: number;
  durationMs: number;
  positionMs: number;
}

export default function Player({ album, accessToken, onClose }: PlayerProps) {
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [track, setTrack] = useState<TrackState | null>(null);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);
  const deviceIdRef = useRef<string | null>(null);
  const albumRef = useRef(album);
  albumRef.current = album;

  // Init Spotify Web Playback SDK
  useEffect(() => {
    function initPlayer() {
      const player = new window.Spotify.Player({
        name: "ListenToAlbums",
        getOAuthToken: (cb: (t: string) => void) => cb(accessToken),
        volume: 0.8,
      });

      player.addListener("ready", ({ device_id }: { device_id: string }) => {
        deviceIdRef.current = device_id;
        setIsReady(true);
      });

      player.addListener("not_ready", () => setIsReady(false));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      player.addListener("player_state_changed", (state: any) => {
        if (!state) return;
        const ct = state.track_window?.current_track;
        setIsPlaying(!state.paused);
        if (ct) {
          setTrack({
            name: ct.name,
            number: state.track_window.previous_tracks.length + 1,
            total: albumRef.current.total_tracks,
            durationMs: ct.duration_ms,
            positionMs: state.position,
          });
        }
      });

      player.addListener("initialization_error", () =>
        setError("Playback failed to initialize.")
      );
      player.addListener("authentication_error", () =>
        setError("Authentication error — please sign in again.")
      );
      player.addListener("account_error", () =>
        setError("Spotify Premium is required for playback.")
      );

      player.connect();
      playerRef.current = player;
    }

    if (!document.getElementById("spotify-sdk")) {
      const script = document.createElement("script");
      script.id = "spotify-sdk";
      script.src = "https://sdk.scdn.co/spotify-player.js";
      document.body.appendChild(script);
    }

    if (window.Spotify) {
      initPlayer();
    } else {
      window.onSpotifyWebPlaybackSDKReady = initPlayer;
    }

    return () => {
      playerRef.current?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  // Play album when player is ready or album changes
  useEffect(() => {
    if (!isReady || !deviceIdRef.current) return;
    playAlbum(deviceIdRef.current, album.uri, accessToken).catch((e: Error) =>
      setError(e.message)
    );
  }, [isReady, album.uri, accessToken]);

  const togglePlay = () => playerRef.current?.togglePlay();

  const skipNext = () => playerRef.current?.nextTrack();
  const skipPrev = () => playerRef.current?.previousTrack();

  const albumImage = album.images[0]?.url;
  const artistNames = album.artists.map((a) => a.name).join(", ");
  const progress =
    track && track.durationMs > 0
      ? (track.positionMs / track.durationMs) * 100
      : 0;

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      transition={{ type: "spring", damping: 26, stiffness: 220 }}
      className="fixed bottom-0 left-0 right-0 z-20 bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/10"
    >
      {/* Progress bar */}
      <div className="h-0.5 bg-white/10 w-full">
        <motion.div
          className="h-full bg-[#1db954]"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: "linear" }}
        />
      </div>

      <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Album art */}
        {albumImage && (
          <div className="relative w-11 h-11 rounded overflow-hidden flex-shrink-0">
            <img src={albumImage} alt={album.name} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Track info */}
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate leading-tight">
            {track?.name ?? album.name}
          </p>
          <p className="text-white/40 text-xs truncate mt-0.5">
            {artistNames}
            {track && (
              <span className="text-white/25 ml-2">
                track {track.number}/{track.total}
              </span>
            )}
          </p>
          {error && <p className="text-red-400 text-xs mt-0.5">{error}</p>}
          {!isReady && !error && (
            <p className="text-white/25 text-xs mt-0.5">Connecting player…</p>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Prev */}
          <button
            onClick={skipPrev}
            disabled={!isReady}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 transition-colors"
            aria-label="Previous track"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <polygon points="19,5 9,12 19,19" />
              <rect x="5" y="5" width="2" height="14" />
            </svg>
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            disabled={!isReady}
            className="w-10 h-10 rounded-full bg-white flex items-center justify-center disabled:opacity-30 hover:scale-105 transition-transform"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-black">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-black ml-0.5">
                <polygon points="5,3 19,12 5,21" />
              </svg>
            )}
          </button>

          {/* Next */}
          <button
            onClick={skipNext}
            disabled={!isReady}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 transition-colors"
            aria-label="Next track"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <polygon points="5,5 15,12 5,19" />
              <rect x="17" y="5" width="2" height="14" />
            </svg>
          </button>

          {/* Close */}
          <button
            onClick={() => {
              playerRef.current?.pause();
              onClose();
            }}
            className="w-8 h-8 flex items-center justify-center text-white/25 hover:text-white/60 transition-colors ml-1"
            aria-label="Close player"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
