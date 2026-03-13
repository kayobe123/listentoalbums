import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { handleCallback } from "../spotify/auth";

export default function Callback() {
  const navigate = useNavigate();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const error = params.get("error");

    if (error || !code) {
      navigate(`/?error=${encodeURIComponent(error ?? "no_code")}`);
      return;
    }

    handleCallback(code)
      .then(() => navigate("/albums"))
      .catch((err) => {
        console.error("Auth callback failed:", err);
        navigate(`/?error=${encodeURIComponent(err.message)}`);
      });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-white/20 border-t-[#1db954] rounded-full animate-spin" />
        <p className="text-white/40 text-sm">Connecting to Spotify…</p>
      </div>
    </div>
  );
}
