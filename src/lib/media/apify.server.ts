import { AUDIO_HOST_ALLOWLIST } from "./audio-hosts";
import { MediaError } from "./types";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/apify";
const ACTOR_ID = "D50jl7rp34h8YHRWg"; // easyapi/spotify-music-mp3-downloader
const RUN_TIMEOUT_MS = 120_000;

/** Hosts the actor serves finished audio from. Used to lock down the proxy. */
export const AUDIO_HOST_ALLOWLIST = new Set(["cdn-spotify.zm.io.vn"]);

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

export function isApifyConfigured(): boolean {
  return Boolean(process.env["APIFY_API_KEY"] && process.env["LOVABLE_API_KEY"]);
}

/**
 * Asks the Apify actor for a downloadable audio URL for a Spotify track link.
 * Metadata still comes from the official Spotify API; this only resolves audio.
 */
export async function resolveSpotifyAudio(trackUrl: string): Promise<ResolvedAudio> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const apifyKey = process.env["APIFY_API_KEY"];
  if (!lovableKey || !apifyKey) throw new MediaError("not_downloadable");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RUN_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${GATEWAY_URL}/acts/${ACTOR_ID}/run-sync-get-dataset-items`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": apifyKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ links: [trackUrl] }),
    });
  } catch {
    throw new MediaError("network");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = await res.text();
    console.error(`Apify run failed [${res.status}]: ${body}`);
    if (res.status === 429) throw new MediaError("rate_limited");
    throw new MediaError("conversion_failed");
  }

  let items: ActorItem[];
  try {
    items = (await res.json()) as ActorItem[];
  } catch {
    throw new MediaError("conversion_failed");
  }

  const result = items?.[0]?.result;
  if (!result || result.error) throw new MediaError("conversion_failed");

  const media =
    result.medias?.find((m) => m.type === "audio" && m.extension === "mp3" && m.url) ??
    result.medias?.find((m) => m.url);
  if (!media?.url) throw new MediaError("conversion_failed");

  let host: string;
  try {
    const parsed = new URL(media.url);
    if (parsed.protocol !== "https:") throw new Error("insecure");
    host = parsed.hostname;
  } catch {
    throw new MediaError("conversion_failed");
  }
  if (!AUDIO_HOST_ALLOWLIST.has(host)) {
    console.error(`Apify returned audio from unexpected host: ${host}`);
    throw new MediaError("conversion_failed");
  }

  return { url: media.url, title: result.title ?? null, artist: result.author ?? null };
}
