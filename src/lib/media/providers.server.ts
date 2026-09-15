import { MediaError, type AnalyzeResult, type NormalizedTrack } from "./types";
import type { ParsedLink } from "./parse";

const FETCH_TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 512 * 1024;

async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: "follow" });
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
    downloadEligible: true,
  };
  return { kind: "track", track };
}

/* ------------------------------- Spotify -------------------------------- */

async function spotifyProvider(_link: ParsedLink): Promise<AnalyzeResult> {
  const id = process.env["SPOTIFY_CLIENT_ID"];
  const secret = process.env["SPOTIFY_CLIENT_SECRET"];
  if (!id || !secret) throw new MediaError("spotify_not_configured");
  // Metadata only. Spotify audio is DRM protected and is never downloaded here.
  throw new MediaError("spotify_not_configured");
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
