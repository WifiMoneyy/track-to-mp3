import type { MediaSource } from "./types";

const SPOTIFY_HOSTS = new Set(["open.spotify.com", "play.spotify.com", "spotify.link"]);
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);
const AUDIO_EXTENSIONS = [".mp3", ".m4a", ".wav", ".ogg", ".flac", ".aac", ".opus"];

export interface ParsedLink {
  source: MediaSource;
  /** "track" | "playlist" | "album" | "video" | "file" */
  type: string;
  id: string;
  url: string;
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0 || a === 169) return true;
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  if (h.startsWith("[") || h.includes(":")) return true;
  return false;
}

/** Safe on client and server: pure parsing, no network. Returns null when unusable. */
export function parseLink(raw: string): ParsedLink | null {
  const input = raw.trim();
  if (!input) return null;
  let url: URL;
  try {
    url = new URL(input.startsWith("http") ? input : `https://${input}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();

  if (SPOTIFY_HOSTS.has(host)) {
    const segments = url.pathname.split("/").filter(Boolean);
    const idx = segments.findIndex((s) => ["track", "playlist", "album"].includes(s));
    if (idx === -1 || !segments[idx + 1]) return null;
    const id = segments[idx + 1]!.replace(/[^A-Za-z0-9]/g, "");
    if (!id) return null;
    return { source: "spotify", type: segments[idx]!, id, url: `https://open.spotify.com/${segments[idx]}/${id}` };
  }

  if (YOUTUBE_HOSTS.has(host)) {
    const list = url.searchParams.get("list");
    let videoId = url.searchParams.get("v") ?? "";
    if (host.endsWith("youtu.be")) videoId = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (url.pathname.startsWith("/shorts/")) videoId = url.pathname.split("/")[2] ?? "";
    if (list && !videoId) {
      if (!/^[A-Za-z0-9_-]{2,60}$/.test(list)) return null;
      return {
        source: "youtube",
        type: "playlist",
        id: list,
        url: `https://www.youtube.com/playlist?list=${list}`,
      };
    }
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;
    return {
      source: "youtube",
      type: "video",
      id: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    };
  }

  const path = url.pathname.toLowerCase();
  if (AUDIO_EXTENSIONS.some((ext) => path.endsWith(ext))) {
    if (isPrivateHost(host) || url.protocol !== "https:") return null;
    return { source: "direct", type: "file", id: url.href, url: url.href };
  }

  return null;
}

export function detectSource(raw: string): MediaSource | null {
  const parsed = parseLink(raw);
  if (parsed) return parsed.source;
  try {
    const host = new URL(raw.trim().startsWith("http") ? raw.trim() : `https://${raw.trim()}`).hostname.toLowerCase();
    if (SPOTIFY_HOSTS.has(host)) return "spotify";
    if (YOUTUBE_HOSTS.has(host)) return "youtube";
  } catch {
    /* ignore */
  }
  return null;
}

export function sanitizeFilename(artist: string, title: string): string {
  const clean = (s: string) =>
    s
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  const a = clean(artist);
  const t = clean(title) || "Track";
  return (a ? `${a} - ${t}` : t) + ".mp3";
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
