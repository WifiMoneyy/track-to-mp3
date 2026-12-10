import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { parseLink, sanitizeFilename } from "./parse";
import { MediaError, type YouTubeMatch } from "./types";

const inputSchema = z.object({
  url: z.string().min(1).max(2048),
  title: z.string().min(1).max(300),
  artist: z.string().min(1).max(300),
});

// Conversion is far more expensive than analysis, so it gets a tighter limit.
const hits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;

function rateLimited(): boolean {
  const ip =
    getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anonymous";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

type StartResult =
  | { status: "queued"; conversionId: string }
  | { status: "choose"; choiceId: string; matches: YouTubeMatch[] };

function failure(error: unknown) {
  if (error instanceof MediaError) return { ok: false as const, code: error.code };
  console.error("Unexpected conversion error");
  return { ok: false as const, code: "conversion_failed" as const };
}

export const prepareDownload = createServerFn({ method: "POST" })
  .validator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    if (rateLimited()) return failure(new MediaError("rate_limited"));
    const link = parseLink(data.url);
    if (!link) return failure(new MediaError("not_downloadable"));

    try {
      const { offerMatches, queueConversion, queueSpotifyMatch } =
        await import("./conversion-sessions.server");
      let result: StartResult;
      if (link.source === "youtube" && link.type === "video") {
        const conversionId = await queueConversion(
          link.id,
          sanitizeFilename(data.artist, data.title),
        );
        result = { status: "queued", conversionId };
      } else if (link.source === "spotify" && link.type === "track") {
        const { getSpotifyRecording } = await import("./providers.server");
        const { findYouTubeMatches } = await import("./youtube.server");
        const { track, artists } = await getSpotifyRecording(link.id);
        if (!track.downloadEligible) throw new MediaError("not_downloadable");
        if (!track.duration || !artists.length) throw new MediaError("no_match");

        const { matches, automatic } = await findYouTubeMatches({
          title: track.title,
          artists,
          duration: track.duration,
          album: track.album,
        });
        if (!matches.length) throw new MediaError("no_match");
        if (automatic) {
          result = { status: "queued", conversionId: await queueSpotifyMatch(track, automatic) };
        } else {
          result = { status: "choose", choiceId: offerMatches(track, matches), matches };
        }
      } else {
        throw new MediaError("not_downloadable");
      }
      return { ok: true as const, result };
    } catch (error) {
      return failure(error);
    }
  });

export const selectDownload = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ choiceId: z.uuid(), videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/) }).parse(data),
  )
  .handler(async ({ data }) => {
    if (rateLimited()) return failure(new MediaError("rate_limited"));
    try {
      const { chooseMatch } = await import("./conversion-sessions.server");
      return { ok: true as const, conversionId: await chooseMatch(data.choiceId, data.videoId) };
    } catch (error) {
      return failure(error);
    }
  });

export const pollDownload = createServerFn({ method: "POST" })
  .validator((data: unknown) => z.object({ conversionId: z.uuid() }).parse(data))
  .handler(async ({ data }) => {
    try {
      const { pollConversion } = await import("./conversion-sessions.server");
      return { ok: true as const, result: await pollConversion(data.conversionId) };
    } catch (error) {
      return failure(error);
    }
  });
