import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { parseLink, sanitizeFilename } from "./parse";
import { MediaError, type MediaErrorCode } from "./types";

export type DownloadResponse =
  | { ok: true; downloadUrl: string; filename: string }
  | { ok: true; pending: true; runId: string; datasetId: string; filename: string; expected?: number }
  | { ok: false; code: MediaErrorCode };

export type PollResponse =
  | { ok: true; status: "running" }
  | { ok: true; status: "ready"; downloadUrl: string; filename: string }
  | { ok: false; code: MediaErrorCode };


const inputSchema = z.object({
  url: z.string().min(1).max(2048),
  title: z.string().min(1).max(300),
  artist: z.string().min(1).max(300),
  duration: z.number().int().positive().max(36_000).nullable().optional(),
});

// Conversion is far more expensive than analysis, so it gets a tighter limit.
const hits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

function proxy(src: string, filename: string): string {
  return `/api/public/audio?src=${encodeURIComponent(src)}&name=${encodeURIComponent(filename)}`;
}

export const prepareDownload = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<DownloadResponse> => {
    const ip =
      getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anonymous";
    if (rateLimited(ip)) return { ok: false, code: "rate_limited" };

    const link = parseLink(data.url);
    if (!link) return { ok: false, code: "not_downloadable" };
    const filename = sanitizeFilename(data.artist, data.title);

    try {
      const { findYouTubeMatch, downloadYouTubeAudio, DURATION_TOLERANCE_S } = await import(
        "./youtube.server"
      );

      // A YouTube link already names the exact video, so no search is needed.
      if (link.source === "youtube" && (link.type === "video" || link.type === "track")) {
        const audio = await downloadYouTubeAudio(link.id);
        return { ok: true, downloadUrl: proxy(audio.url, filename), filename };
      }

      if (link.source !== "spotify" || link.type !== "track") {
        return { ok: false, code: "not_downloadable" };
      }

      // Spotify identifies the song; the audio comes from a matching YouTube
      // upload, confirmed by duration so we never return a different song.
      if (data.duration) {
        try {
          const match = await findYouTubeMatch(data.title, data.artist, data.duration);
          const audio = await downloadYouTubeAudio(match.videoId);
          if (
            audio.durationSeconds !== null &&
            Math.abs(audio.durationSeconds - data.duration) > DURATION_TOLERANCE_S
          ) {
            return { ok: false, code: "no_match" };
          }
          return { ok: true, downloadUrl: proxy(audio.url, filename), filename };
        } catch (error) {
          // A genuine mismatch is final; a failing service falls back below.
          if (error instanceof MediaError && error.code === "no_match") {
            return { ok: false, code: "no_match" };
          }
          console.error("YouTube match failed, falling back", error);
        }
      }

      const { resolveSpotifyAudio } = await import("./apify.server");
      const audio = await resolveSpotifyAudio(`https://open.spotify.com/track/${link.id}`);
      return { ok: true, downloadUrl: proxy(audio.url, filename), filename };
    } catch (error) {
      if (error instanceof MediaError) return { ok: false, code: error.code };
      console.error("prepareDownload failed", error);
      return { ok: false, code: "conversion_failed" };
    }
  });
