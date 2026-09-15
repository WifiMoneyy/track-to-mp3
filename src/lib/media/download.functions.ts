import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { parseLink, sanitizeFilename } from "./parse";
import { MediaError, type MediaErrorCode } from "./types";

export type DownloadResponse =
  | { ok: true; downloadUrl: string; filename: string }
  | { ok: false; code: MediaErrorCode };

const inputSchema = z.object({
  url: z.string().min(1).max(2048),
  title: z.string().min(1).max(300),
  artist: z.string().min(1).max(300),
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

export const prepareDownload = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<DownloadResponse> => {
    const ip =
      getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anonymous";
    if (rateLimited(ip)) return { ok: false, code: "rate_limited" };

    const link = parseLink(data.url);
    if (!link || link.source !== "spotify" || link.type !== "track") {
      return { ok: false, code: "not_downloadable" };
    }

    try {
      const { resolveSpotifyAudio } = await import("./apify.server");
      const audio = await resolveSpotifyAudio(`https://open.spotify.com/track/${link.id}`);
      const filename = sanitizeFilename(data.artist, data.title);
      const downloadUrl = `/api/public/audio?src=${encodeURIComponent(audio.url)}&name=${encodeURIComponent(filename)}`;
      return { ok: true, downloadUrl, filename };
    } catch (error) {
      if (error instanceof MediaError) return { ok: false, code: error.code };
      console.error("prepareDownload failed", error);
      return { ok: false, code: "conversion_failed" };
    }
  });
