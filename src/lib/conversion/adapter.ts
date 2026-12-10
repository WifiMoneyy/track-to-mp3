import type { Bitrate, NormalizedTrack, YouTubeMatch } from "../media/types";
import { sanitizeFilename } from "../media/parse";

export type ConversionStage =
  "idle" | "searching" | "choosing" | "preparing" | "queued" | "converting" | "ready" | "failed";

export const STAGE_LABEL: Record<ConversionStage, string> = {
  idle: "Download MP3",
  searching: "Finding a matching recording…",
  choosing: "Choose a recording",
  preparing: "Starting conversion…",
  queued: "Waiting for the converter…",
  converting: "Converting to MP3…",
  ready: "Ready",
  failed: "Failed",
};

export interface ConversionUpdate {
  stage: ConversionStage;
  progress?: number; // 0–1 when measured
}

export interface ConversionResult {
  /** "demo" means no real audio file exists. Never presented as a finished download. */
  mode: "demo" | "live";
  filename: string;
  downloadUrl?: string;
}

export interface ConversionAdapter {
  readonly mode: "demo" | "live";
  convert(
    track: NormalizedTrack,
    bitrate: Bitrate,
    onUpdate: (update: ConversionUpdate) => void,
    signal: AbortSignal,
    choose: (matches: YouTubeMatch[]) => Promise<string>,
  ): Promise<ConversionResult>;
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
  });

/**
 * Development adapter. It walks the real stage machine so the UI can be built
 * and reviewed, but produces no audio file and says so. Swap this for a live
 * adapter implementing the same interface when a conversion service exists.
 */
const demoAdapter: ConversionAdapter = {
  mode: "demo",
  async convert(track, bitrate, onUpdate, signal) {
    const steps: Array<[ConversionStage, number, number]> = [
      ["preparing", 0.15, 450],
      ["converting", 0.75, 1400],
      ["ready", 1, 250],
    ];
    for (const [stage, progress, ms] of steps) {
      onUpdate({ stage, progress });
      await wait(ms, signal);
    }
    void bitrate;
    return { mode: "demo", filename: sanitizeFilename(track.artist, track.title) };
  },
};

/** Spotify and YouTube tracks resolve to a real audio file through Apify. */
const POLL_MS = 4000;
const MAX_WAIT_MS = 15 * 60 * 1000;

const liveAdapter: ConversionAdapter = {
  mode: "live",
  async convert(track, _bitrate, onUpdate, signal, choose) {
    onUpdate({ stage: track.source === "spotify" ? "searching" : "preparing" });
    const { prepareDownload, selectDownload, pollDownload } =
      await import("../media/download.functions");
    signal.throwIfAborted();

    const response = await prepareDownload({
      data: { url: track.sourceUrl, title: track.title, artist: track.artist },
      signal,
    });
    if (!response.ok) throw new Error(response.code);
    let conversionId: string;
    if (response.result.status === "choose") {
      const videoId = await choose(response.result.matches);
      onUpdate({ stage: "preparing" });
      const selected = await selectDownload({
        data: { choiceId: response.result.choiceId, videoId },
        signal,
      });
      if (!selected.ok) throw new Error(selected.code);
      conversionId = selected.conversionId;
    } else {
      conversionId = response.result.conversionId;
    }

    const started = Date.now();
    onUpdate({ stage: "queued" });
    while (Date.now() - started < MAX_WAIT_MS) {
      await wait(POLL_MS, signal);
      const response = await pollDownload({ data: { conversionId }, signal });
      if (!response.ok) throw new Error(response.code);
      const status = response.result;
      if (status.status === "ready") {
        return { mode: "live", filename: status.filename, downloadUrl: status.downloadUrl };
      }
      onUpdate({ stage: status.status === "queued" ? "queued" : "converting" });
    }
    throw new Error("conversion_failed");
  },
};

export function adapterFor(track: NormalizedTrack): ConversionAdapter {
  return track.source === "spotify" || track.source === "youtube" ? liveAdapter : demoAdapter;
}

export function isDemoTrack(track: NormalizedTrack): boolean {
  return adapterFor(track).mode === "demo";
}

export const conversionAdapter: ConversionAdapter = demoAdapter;
export const IS_DEMO_CONVERSION = conversionAdapter.mode === "demo";
