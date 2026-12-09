import { runActor } from "./apify-client.server";
import { fetchAudio } from "./audio-downloads.server";
import { MediaError } from "./types";

const ACTOR_ID = "D50jl7rp34h8YHRWg"; // easyapi/spotify-music-mp3-downloader
const RUN_TIMEOUT_MS = 120_000;

interface ActorMedia {
  url?: string;
  quality?: string;
  extension?: string;
  type?: string;
}

interface ActorItem {
  url?: string;
  result?: {
    title?: string;
    author?: string;
    medias?: ActorMedia[];
    error?: boolean;
  };
}

export interface ResolvedAudio {
  url: string;
  title: string | null;
  artist: string | null;
}

/**
 * Asks the Apify actor for a downloadable audio URL for a Spotify track link.
 * Metadata still comes from the official Spotify API; this only resolves audio.
 */
export async function resolveSpotifyAudio(trackUrl: string): Promise<ResolvedAudio> {
  const items = await runActor<ActorItem>(ACTOR_ID, { links: [trackUrl] }, RUN_TIMEOUT_MS);

  const result = items?.[0]?.result;
  if (!result || result.error) throw new MediaError("conversion_failed");

  const media =
    result.medias?.find((m) => m.type === "audio" && m.extension === "mp3" && m.url) ??
    result.medias?.find((m) => m.url);
  if (!media?.url) throw new MediaError("conversion_failed");

  // The resolver often hands back a link the CDN cannot actually serve, so we
  // check it here instead of letting the browser open a broken download.
  await assertPlayable(media.url);

  return { url: media.url, title: result.title ?? null, artist: result.author ?? null };
}

async function assertPlayable(url: string): Promise<void> {
  let probe: Response;
  try {
    probe = await fetchAudio(url, {
      headers: { Range: "bytes=0-1" },
      signal: AbortSignal.timeout(8_000),
    });
  } catch (error) {
    if (error instanceof MediaError) throw error;
    throw new MediaError("network");
  }
  const type = probe.headers.get("content-type") ?? "";
  try {
    await probe.body?.cancel();
  } catch {
    /* ignore */
  }
  if (probe.status === 404 || type.includes("application/json")) {
    throw new MediaError("audio_not_found");
  }
  if (probe.status === 429) throw new MediaError("rate_limited");
  if (!probe.ok && probe.status !== 206) throw new MediaError("conversion_failed");
}
