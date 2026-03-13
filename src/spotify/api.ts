import { getAccessToken, logout } from "./auth";

export interface SpotifyImage {
  url: string;
  width: number;
  height: number;
}

export interface Album {
  id: string;
  name: string;
  uri: string;
  artists: { id: string; name: string }[];
  images: SpotifyImage[];
  release_date: string;
  total_tracks: number;
}

export interface SpotifyUser {
  id: string;
  display_name: string;
  images: SpotifyImage[];
}

async function apiFetch<T>(url: string): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    logout();
    window.location.href = "/";
    throw new Error("Not authenticated");
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    logout();
    window.location.href = "/";
    throw new Error("Unauthorized");
  }

  if (!res.ok) throw new Error(`Spotify API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function getCurrentUser(): Promise<SpotifyUser> {
  return apiFetch("https://api.spotify.com/v1/me");
}

export async function getSavedAlbums(): Promise<Album[]> {
  const albums: Album[] = [];
  let url: string | null = "https://api.spotify.com/v1/me/albums?limit=50";

  interface AlbumsPage {
    items: { album: Album }[];
    next: string | null;
  }
  while (url) {
    const page: AlbumsPage = await apiFetch<AlbumsPage>(url);
    albums.push(...page.items.map((item) => item.album));
    url = page.next;
  }

  return albums;
}

export async function playAlbum(
  deviceId: string,
  albumUri: string,
  accessToken: string
): Promise<void> {
  const res = await fetch(
    `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        context_uri: albumUri,
        offset: { position: 0 },
        position_ms: 0,
      }),
    }
  );

  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? "Playback failed");
  }
}
