import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { redirectToSpotify, isAuthenticated } from "../spotify/auth";

export default function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated()) navigate("/albums");
  }, [navigate]);

  return (
    <main className="min-h-screen bg-black flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="max-w-xl w-full"
        >
          {/* Wordmark */}
          <div className="mb-10">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">
              ListenToAlbums
            </h1>
            <div className="w-16 h-px bg-[#1db954] mx-auto" />
          </div>

          {/* Tagline */}
          <p className="text-xl md:text-2xl text-white/80 font-light mb-4 leading-relaxed">
            Music the way it was meant to be heard.
          </p>

          <p className="text-white/50 text-base md:text-lg mb-10 leading-relaxed">
            Browse your Spotify library as a collection of albums. Pick one.
            Listen from track&nbsp;1 to the end — no shuffling, no skipping,
            no algorithm. Just the album, as the artist intended.
          </p>

          {/* Pills */}
          <div className="flex flex-wrap gap-2.5 justify-center mb-10">
            {["Your full library", "Album-first", "No skipping", "No shuffle", "No algorithm"].map(
              (f) => (
                <span
                  key={f}
                  className="text-xs text-white/60 border border-white/20 rounded-full px-4 py-1.5 tracking-wide"
                >
                  {f}
                </span>
              )
            )}
          </div>

          {/* CTA */}
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={redirectToSpotify}
            className="inline-flex items-center gap-3 bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm uppercase tracking-widest px-8 py-4 rounded-full transition-colors cursor-pointer"
          >
            <SpotifyIcon />
            Connect with Spotify
          </motion.button>

          <p className="text-white/25 text-xs mt-5">
            Requires Spotify Premium · Not affiliated with Spotify
          </p>
        </motion.div>
      </div>

      <footer className="py-6 text-center text-white/15 text-xs">
        Built for album lovers.
      </footer>
    </main>
  );
}

function SpotifyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden>
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
    </svg>
  );
}
