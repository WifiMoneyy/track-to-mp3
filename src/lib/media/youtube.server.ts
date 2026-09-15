import { MediaError } from "./types";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/apify";
const SEARCH_ACTOR = "streamers~youtube-scraper";
const DOWNLOAD_ACTOR = "streamers~youtube-video-downloader";

/** How far a YouTube upload may differ from the known track length, in seconds. */
export const DURATION_TOLERANCE_S = 5;

interface SearchItem {
  id?: string;
  url?: string;
  title?: string;
  channelName?: string;
  duration?: string;
  viewCount?: number;
}

interface DownloadItem {
  downloadedFileUrl?: string;
  durationSeconds?: number;
  id?: string;
}

export interface YouTubeMatch {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

export interface YouTubeAudio {
  url: string;
  durationSeconds: number | null;
}

function keys(): { lovable: string; apify: string } {
  const lovable = process.env["LOVABLE_API_KEY"];
  const apify = process.env["APIFY_API_KEY"];
  if (!lovable || !apify) throw new MediaError("not_downloadable");
  return { lovable, apify };
}

async function runActor<T>(actor: string, input: unknown, timeoutMs: number): Promise<T[]> {
  const { lovable, apify } = keys();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${GATEWAY_URL}/acts/${actor}/run-sync-get-dataset-items`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${lovable}`,
        "X-Connection-Api-Key": apify,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });
  } catch {
    throw new MediaError("network");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = await res.text();
    console.error(`Apify actor ${actor} failed [${res.status}]: ${body}`);
    if (res.status === 429) throw new MediaError("rate_limited");
    throw new MediaError("conversion_failed");
  }
  try {
    return (await res.json()) as T[];
  } catch {
    throw new MediaError("conversion_failed");
  }
}

/** "00:04:04" / "4:04" -> seconds */
function parseDuration(value?: string): number | null {
  if (!value) return null;
  const parts = value.split(":").map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  return parts.reduce((total, n) => total * 60 + n, 0);
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Searches YouTube for a known track and keeps only uploads whose length
 * matches the track, so we never hand back a remix, edit or wrong song.
 */
export async function findYouTubeMatch(
  title: string,
  artist: string,
  durationSeconds: number,
): Promise<YouTubeMatch> {
  const query = `${artist} ${title}`.trim();
  const items = await runActor<SearchItem>(
    SEARCH_ACTOR,
    { searchKeywords: query, maxResults: 6, maxResultsShorts: 0, maxResultStreams: 0 },
    120_000,
  );

  const artistKey = normalize(artist);
  const titleKey = normalize(title);

  const candidates = items
    .map((item) => {
      const seconds = parseDuration(item.duration);
      if (!item.id || seconds === null) return null;
      const match: YouTubeMatch = {
        videoId: item.id,
        title: item.title ?? "",
        channel: item.channelName ?? "",
        durationSeconds: seconds,
      };
      return match;
    })
    .filter((m): m is YouTubeMatch => m !== null)
    .filter((m) => Math.abs(m.durationSeconds - durationSeconds) <= DURATION_TOLERANCE_S);

  if (!candidates.length) throw new MediaError("no_match");

  const score = (m: YouTubeMatch) => {
    const haystack = `${normalize(m.title)} ${normalize(m.channel)}`;
    let s = Math.abs(m.durationSeconds - durationSeconds);
    if (!haystack.includes(titleKey)) s += 3;
    if (artistKey && !haystack.includes(artistKey)) s += 2;
    return s;
  };
  candidates.sort((a, b) => score(a) - score(b));
  return candidates[0]!;
}

/** Converts a YouTube video to an MP3 file hosted on Apify storage. */
export async function downloadYouTubeAudio(videoId: string): Promise<YouTubeAudio> {
  const items = await runActor<DownloadItem>(
    DOWNLOAD_ACTOR,
    {
      videos: [{ url: `https://www.youtube.com/watch?v=${videoId}` }],
      preferredFormat: "mp3",
      storeInKVStore: true,
      filenameTemplateParts: ["title"],
    },
    540_000,
  );
  const url = items?.[0]?.downloadedFileUrl;
  if (!url) throw new MediaError("audio_not_found");
  return { url, durationSeconds: items[0]?.durationSeconds ?? null };
}
