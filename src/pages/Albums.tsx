import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { getSavedAlbums, type Album } from "../spotify/api";
import { getAccessToken, logout } from "../spotify/auth";
import Player from "../components/Player";

export default function Albums() {
  const navigate = useNavigate();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentAlbum, setCurrentAlbum] = useState<Album | null>(null);
  const [accessToken, setAccessToken] = useState<string>("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAccessToken().then((t) => {
      if (!t) { navigate("/"); return; }
      setAccessToken(t);
    });

    getSavedAlbums()
      .then(setAlbums)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleSignOut = useCallback(() => {
    logout();
    navigate("/");
  }, [navigate]);

  const filteredAlbums = search.trim()
    ? albums.filter(
        (a) =>
          a.name.toLowerCase().includes(search.toLowerCase()) ||
          a.artists.some((ar) => ar.name.toLowerCase().includes(search.toLowerCase()))
      )
    : albums;

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-2 border-white/20 border-t-[#1db954] rounded-full animate-spin" />
        <p className="text-white/40 text-sm">Loading your library…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <p className="text-white/60 mb-4 text-sm">{error}</p>
          <button
            onClick={handleSignOut}
            className="text-sm text-white/40 underline underline-offset-2 hover:text-white/70 transition-colors"
          >
            Sign out and try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-black/90 backdrop-blur-md border-b border-white/10 px-4 md:px-6 py-3 flex items-center gap-4">
        <h1 className="text-xs font-bold tracking-widest uppercase text-white/40 flex-shrink-0">
          ListenToAlbums
        </h1>

        {/* Search */}
        <div className="flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Search albums or artists…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/8 border border-white/15 rounded-full px-4 py-1.5 text-sm text-white/80 placeholder-white/25 outline-none focus:border-[#1db954]/50 focus:bg-white/10 transition-all"
          />
        </div>

        <div className="ml-auto flex items-center gap-3 flex-shrink-0">
          <span className="text-white/25 text-xs hidden md:inline">
            {filteredAlbums.length} albums
          </span>
          <button
            onClick={handleSignOut}
            className="text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Grid */}
      <main
        className={`p-3 md:p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2.5 md:gap-4 ${
          currentAlbum ? "pb-28" : "pb-6"
        }`}
      >
        <AnimatePresence>
          {filteredAlbums.map((album, i) => (
            <AlbumCard
              key={album.id}
              album={album}
              index={i}
              isPlaying={currentAlbum?.id === album.id}
              onClick={() => setCurrentAlbum(album)}
            />
          ))}
        </AnimatePresence>

        {filteredAlbums.length === 0 && search && (
          <div className="col-span-full py-20 text-center text-white/30 text-sm">
            No albums found for "{search}"
          </div>
        )}
      </main>

      {/* Player */}
      <AnimatePresence>
        {currentAlbum && (
          <Player
            album={currentAlbum}
            accessToken={accessToken}
            onClose={() => setCurrentAlbum(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AlbumCard({
  album,
  index,
  isPlaying,
  onClick,
}: {
  album: Album;
  index: number;
  isPlaying: boolean;
  onClick: () => void;
}) {
  const img = album.images[0]?.url;

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: Math.min(index * 0.015, 0.4), duration: 0.25 }}
      whileHover={{ scale: 1.04, zIndex: 1 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`relative aspect-square rounded-lg overflow-hidden group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1db954] ${
        isPlaying ? "ring-2 ring-[#1db954] ring-offset-2 ring-offset-black" : ""
      }`}
      style={{ position: "relative" }}
    >
      {img ? (
        <img
          src={img}
          alt={album.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full bg-white/5 flex items-center justify-center">
          <span className="text-white/20 text-3xl">♪</span>
        </div>
      )}

      {/* Playing indicator */}
      {isPlaying && (
        <div className="absolute top-2 right-2 bg-[#1db954] rounded-full p-1">
          <PlayingBars />
        </div>
      )}

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-start justify-end p-2.5">
        <p className="text-white text-xs font-semibold line-clamp-2 text-left leading-snug mb-0.5">
          {album.name}
        </p>
        <p className="text-white/55 text-xs line-clamp-1 text-left">
          {album.artists.map((a) => a.name).join(", ")}
        </p>
      </div>
    </motion.button>
  );
}

function PlayingBars() {
  return (
    <div className="flex items-end gap-px h-3 w-3">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="flex-1 bg-black rounded-sm"
          animate={{ scaleY: [0.4, 1, 0.4] }}
          transition={{
            repeat: Infinity,
            duration: 0.8,
            delay: i * 0.15,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "bottom" }}
        />
      ))}
    </div>
  );
}
