import type { Bitrate, NormalizedTrack } from "../media/types";
import { sanitizeFilename } from "../media/parse";

export type ConversionStage = "idle" | "preparing" | "converting" | "metadata" | "ready" | "failed";

export const STAGE_LABEL: Record<ConversionStage, string> = {
  idle: "Download MP3",
  preparing: "Preparing",
  converting: "Converting",
  metadata: "Adding metadata",
  ready: "Ready",
  failed: "Failed",
};

export interface ConversionUpdate {
  stage: ConversionStage;
  progress: number; // 0-1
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
    signal?: AbortSignal,
  ): Promise<ConversionResult>;
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("aborted", "AbortError"));
    });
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
      ["metadata", 0.95, 500],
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

export const conversionAdapter: ConversionAdapter = demoAdapter;
export const IS_DEMO_CONVERSION = conversionAdapter.mode === "demo";
