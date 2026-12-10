import { MediaError } from "./types";

import { apifyRequest, runActor } from "./apify-client.server";
import {
  matchSpotifyRecording,
  type SpotifyRecording,
  type YouTubeSearchItem,
} from "./spotify-match";

const SEARCH_ACTOR = "streamers~youtube-scraper";
const DOWNLOAD_ACTOR = "streamers~youtube-video-downloader";

interface DownloadItem {
  downloadedFileUrl?: string;
  durationSeconds?: number;
}

export async function findYouTubeMatches(recording: SpotifyRecording) {
  const items = await runActor<YouTubeSearchItem>(
    SEARCH_ACTOR,
    {
      searchQueries: [`${recording.artists.join(" ")} ${recording.title}`],
      maxResults: 12,
      maxResultsShorts: 0,
      maxResultStreams: 0,
    },
    120_000,
  );
  return matchSpotifyRecording(recording, items);
}

export interface YouTubeJob {
  runId: string;
  datasetId: string;
}

/**
 * Starts the conversion as a background Apify run. Long videos take many
 * minutes, far beyond a single request, so the client polls for the result.
 */
export async function startYouTubeDownload(videoId: string): Promise<YouTubeJob> {
  const body = await apifyRequest<{ data?: { id?: string; defaultDatasetId?: string } }>(
    `/acts/${DOWNLOAD_ACTOR}/runs`,
    60_000,
    {
      videos: [{ url: `https://www.youtube.com/watch?v=${videoId}` }],
      preferredFormat: "mp3",
      storeInKVStore: true,
      filenameTemplateParts: ["title"],
    },
  );
  const runId = body.data?.id;
  const datasetId = body.data?.defaultDatasetId;
  if (!runId || !datasetId) throw new MediaError("conversion_failed");
  return { runId, datasetId };
}

export type YouTubeJobState =
  | { status: "queued" | "running" }
  | { status: "ready"; audio: { url: string; durationSeconds: number | null } };

/** Checks a running conversion; throws a MediaError when it has failed. */
export async function checkYouTubeDownload(job: YouTubeJob): Promise<YouTubeJobState> {
  const { data } = await apifyRequest<{ data?: { status?: string; defaultDatasetId?: string } }>(
    `/actor-runs/${encodeURIComponent(job.runId)}?fields=status,defaultDatasetId`,
    30_000,
  );
  if (data?.defaultDatasetId !== job.datasetId) throw new MediaError("conversion_failed");
  if (data.status === "READY") return { status: "queued" };
  if (data.status === "RUNNING") return { status: "running" };
  if (data.status !== "SUCCEEDED") throw new MediaError("conversion_failed");

  const rows = await apifyRequest<DownloadItem[]>(
    `/datasets/${encodeURIComponent(job.datasetId)}/items?limit=1`,
    30_000,
  );
  const url = rows?.[0]?.downloadedFileUrl;
  if (!url) throw new MediaError("audio_not_found");
  const duration = rows[0]?.durationSeconds;
  return {
    status: "ready",
    audio: {
      url,
      durationSeconds: typeof duration === "number" && Number.isFinite(duration) ? duration : null,
    },
  };
}
