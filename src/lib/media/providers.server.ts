import { isApifyConfigured } from "./apify-client.server";
import { MediaError, type AnalyzeResult, type NormalizedTrack } from "./types";
import type { ParsedLink } from "./parse";

const FETCH_TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 512 * 1024;

async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: "error" });
  } catch {
    throw new MediaError("network");
  } finally {
    clearTimeout(timer);
  }
}

async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (text.length > MAX_RESPONSE_BYTES) throw new MediaError("network");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new MediaError("network");
  }
}

/* ------------------------------- YouTube -------------------------------- */

interface OEmbed {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
}

async function youtubeProvider(link: ParsedLink): Promise<AnalyzeResult> {
  if (link.type === "playlist") {
    // oEmbed does not expose playlist items; without a Data API key we cannot
    // enumerate tracks, so we say so plainly instead of inventing rows.
    throw new MediaError(
      "unsupported_source",
      "YouTube playlists need a YouTube Data API key before their tracks can be listed.",
    );
  }
  const res = await safeFetch(
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.url)}`,
  );
  if (res.status === 401 || res.status === 403) throw new MediaError("restricted");
  if (res.status === 404) throw new MediaError("unavailable");
  if (!res.ok) throw new MediaError("network");
  const data = await readJson<OEmbed>(res);
  if (!data.title) throw new MediaError("unavailable");

  const track: NormalizedTrack = {
    id: `youtube:${link.id}`,
    title: data.title,
    artist: data.author_name ?? "Unknown creator",
    album: null,
    year: null,
    artwork: data.thumbnail_url ?? `https://i.ytimg.com/vi/${link.id}/hqdefault.jpg`,
    duration: null,
    source: "youtube",
    sourceUrl: link.url,
    downloadEligible: isApifyConfigured(),
  };
  return { kind: "track", track };
}

/* ------------------------------- Spotify -------------------------------- */

const SPOTIFY_INELIGIBLE =
  "Spotify audio is DRM protected — this link is used to identify the music only. Nothing is downloaded from Spotify.";

interface SImage {
  url: string;
  width?: number;
}
interface SArtist {
  name?: string;
}
interface SAlbum {
  name?: string;
  release_date?: string;
  images?: SImage[];
}
interface STrack {
  id?: string;
  name?: string;
  artists?: SArtist[];
  album?: SAlbum;
  duration_ms?: number;
  external_urls?: { spotify?: string };
}

let spotifyToken: { value: string; expiresAt: number } | null = null;

async function getSpotifyToken(): Promise<string> {
  const id = process.env["SPOTIFY_CLIENT_ID"];
  const secret = process.env["SPOTIFY_CLIENT_SECRET"];
  if (!id || !secret) throw new MediaError("spotify_not_configured");

  if (spotifyToken && spotifyToken.expiresAt > Date.now() + 60_000) return spotifyToken.value;

  const res = await safeFetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (res.status === 400 || res.status === 401) throw new MediaError("spotify_not_configured");
  if (!res.ok) throw new MediaError("network");
  const data = await readJson<{ access_token?: string; expires_in?: number }>(res);
  if (!data.access_token) throw new MediaError("network");
  spotifyToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

async function spotifyFetch<T>(path: string): Promise<T> {
  const token = await getSpotifyToken();
  const res = await safeFetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) throw new MediaError("unavailable");
  if (res.status === 401 || res.status === 403) throw new MediaError("restricted");
  if (res.status === 429) throw new MediaError("rate_limited");
  if (!res.ok) throw new MediaError("network");
  return readJson<T>(res);
}

function pickImage(images?: SImage[]): string | null {
  if (!images?.length) return null;
  return images.find((i) => (i.width ?? 0) >= 300)?.url ?? images[0]?.url ?? null;
}

function yearOf(date?: string): number | null {
  if (!date) return null;
  const y = Number.parseInt(date.slice(0, 4), 10);
  return Number.isFinite(y) ? y : null;
}

function toSpotifyTrack(t: STrack): NormalizedTrack | null {
  if (!t.id || !t.name) return null; // local files, removed entries, episodes
  const eligible = isApifyConfigured();
  return {
    id: `spotify:${t.id}`,
    title: t.name,
    artist:
      t.artists
        ?.map((a) => a.name)
        .filter(Boolean)
        .join(", ") || "Unknown artist",
    album: t.album?.name ?? null,
    year: yearOf(t.album?.release_date),
    artwork: pickImage(t.album?.images),
    duration: t.duration_ms ? Math.round(t.duration_ms / 1000) : null,
    source: "spotify",
    sourceUrl: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
    downloadEligible: eligible,
    ...(eligible ? {} : { ineligibleReason: SPOTIFY_INELIGIBLE }),
  };
}

export async function getSpotifyRecording(id: string) {
  const data = await spotifyFetch<STrack>(`/tracks/${encodeURIComponent(id)}`);
  const track = toSpotifyTrack(data);
  if (!track) throw new MediaError("unavailable");
  return { track, artists: data.artists?.map(({ name }) => name ?? "").filter(Boolean) ?? [] };
}

async function spotifyTrack(id: string): Promise<AnalyzeResult> {
  const { track } = await getSpotifyRecording(id);
  return { kind: "track", track };
}

interface SPlaylistMeta {
  name?: string;
  owner?: { display_name?: string };
  images?: SImage[];
  external_urls?: { spotify?: string };
}
interface SPlaylistItems {
  next?: string | null;
  items?: { track?: STrack | null }[];
}

const PLAYLIST_TRACK_CAP = 300;

async function spotifyPlaylist(link: ParsedLink): Promise<AnalyzeResult> {
  let meta: SPlaylistMeta;
  try {
    meta = await spotifyFetch<SPlaylistMeta>(
      `/playlists/${encodeURIComponent(link.id)}?fields=name,owner.display_name,images,external_urls.spotify`,
    );
  } catch (error) {
    // Private or deleted playlists surface as 404/403 from the API
    if (
      error instanceof MediaError &&
      (error.code === "unavailable" || error.code === "restricted")
    ) {
      throw new MediaError("private_playlist");
    }
    throw error;
  }
  if (!meta.name) throw new MediaError("private_playlist");

  const fields = encodeURIComponent(
    "next,items(track(id,name,artists(name),album(name,release_date,images),duration_ms,external_urls.spotify))",
  );
  const tracks: NormalizedTrack[] = [];
  let path: string | null =
    `/playlists/${encodeURIComponent(link.id)}/tracks?limit=100&fields=${fields}`;
  while (path && tracks.length < PLAYLIST_TRACK_CAP) {
    let page: SPlaylistItems;
    try {
      page = await spotifyFetch<SPlaylistItems>(path);
    } catch (error) {
      // Spotify serves playlist details but withholds items for editorial,
      // algorithmic and profile-hidden playlists.
      if (
        error instanceof MediaError &&
        (error.code === "restricted" || error.code === "unavailable")
      ) {
        throw new MediaError("playlist_tracks_restricted");
      }
      throw error;
    }
    for (const item of page.items ?? []) {
      const mapped = item.track ? toSpotifyTrack(item.track) : null;
      if (mapped) tracks.push(mapped);
    }
    path = page.next ? page.next.replace("https://api.spotify.com/v1", "") : null;
  }
  if (!tracks.length) throw new MediaError("playlist_tracks_restricted");

  return {
    kind: "playlist",
    playlist: {
      id: `spotify:playlist:${link.id}`,
      title: meta.name,
      creator: meta.owner?.display_name ?? "Unknown creator",
      artwork: pickImage(meta.images),
      source: "spotify",
      sourceUrl: meta.external_urls?.spotify ?? link.url,
      tracks,
    },
  };
}

interface SAlbumFull extends SAlbum {
  artists?: SArtist[];
  external_urls?: { spotify?: string };
  tracks?: { items?: STrack[] };
}

async function spotifyAlbum(link: ParsedLink): Promise<AnalyzeResult> {
  const data = await spotifyFetch<SAlbumFull>(`/albums/${encodeURIComponent(link.id)}?limit=50`);
  if (!data.name) throw new MediaError("unavailable");
  const tracks: NormalizedTrack[] = [];
  for (const t of data.tracks?.items ?? []) {
    const mapped = toSpotifyTrack({
      ...t,
      album: {
        name: data.name,
        ...(data.release_date ? { release_date: data.release_date } : {}),
        ...(data.images ? { images: data.images } : {}),
      },
    });
    if (mapped) tracks.push(mapped);
  }
  return {
    kind: "playlist",
    playlist: {
      id: `spotify:album:${link.id}`,
      title: data.name,
      creator:
        data.artists
          ?.map((a) => a.name)
          .filter(Boolean)
          .join(", ") || "Unknown artist",
      artwork: pickImage(data.images),
      source: "spotify",
      sourceUrl: data.external_urls?.spotify ?? link.url,
      tracks,
    },
  };
}

async function spotifyProvider(link: ParsedLink): Promise<AnalyzeResult> {
  // Metadata only. Spotify audio is DRM protected and is never downloaded here.
  if (link.type === "playlist") return spotifyPlaylist(link);
  if (link.type === "album") return spotifyAlbum(link);
  return spotifyTrack(link.id);
}

/* ----------------------------- Direct media ----------------------------- */

async function directProvider(link: ParsedLink): Promise<AnalyzeResult> {
  const url = new URL(link.url);
  const filename = decodeURIComponent(url.pathname.split("/").pop() ?? "audio");
  const base = filename.replace(/\.[a-z0-9]+$/i, "");
  const [maybeArtist, maybeTitle] = base.split(/\s+-\s+/);
  const track: NormalizedTrack = {
    id: `direct:${url.href}`,
    title: (maybeTitle ?? maybeArtist ?? base).trim() || "Audio file",
    artist: maybeTitle ? maybeArtist!.trim() : "Unknown artist",
    album: null,
    year: null,
    artwork: null,
    duration: null,
    source: "direct",
    sourceUrl: url.href,
    downloadEligible: true,
  };
  return { kind: "track", track };
}

export async function resolveLink(link: ParsedLink): Promise<AnalyzeResult> {
  switch (link.source) {
    case "youtube":
      return youtubeProvider(link);
    case "spotify":
      return spotifyProvider(link);
    case "direct":
      return directProvider(link);
    default:
      throw new MediaError("unsupported_source");
  }
}
