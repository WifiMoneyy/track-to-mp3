import { useCallback, useEffect, useRef, useState } from "react";

import { adapterFor, type ConversionResult, type ConversionStage } from "./adapter";
import type { Bitrate, NormalizedTrack, YouTubeMatch } from "../media/types";

interface ConversionState {
  stage: ConversionStage;
  progress?: number | undefined;
  result: ConversionResult | null;
  error: string | null;
  choice?: { matches: YouTubeMatch[]; select: (videoId: string) => void };
}

const initial: ConversionState = { stage: "idle", result: null, error: null };

export function useConversion() {
  const [state, setState] = useState<ConversionState>(initial);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const start = useCallback(async (track: NormalizedTrack, bitrate: Bitrate) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    const { signal } = controller;
    abortRef.current = controller;
    setState({ ...initial, stage: track.source === "spotify" ? "searching" : "preparing" });
    try {
      const result = await adapterFor(track).convert(
        track,
        bitrate,
        (update) => {
          if (!signal.aborted)
            setState({ ...initial, stage: update.stage, progress: update.progress });
        },
        signal,
        (matches) =>
          new Promise<string>((resolve, reject) => {
            signal.throwIfAborted();
            const abort = () => reject(signal.reason);
            signal.addEventListener("abort", abort, { once: true });
            setState({
              ...initial,
              stage: "choosing",
              choice: {
                matches,
                select(videoId) {
                  if (signal.aborted) return;
                  signal.removeEventListener("abort", abort);
                  resolve(videoId);
                },
              },
            });
          }),
      );
      if (!signal.aborted) setState({ ...initial, stage: "ready", progress: 1, result });
    } catch (error) {
      if (signal.aborted) return;
      setState({
        ...initial,
        stage: "failed",
        error: error instanceof Error ? error.message : "conversion_failed",
      });
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initial);
  }, []);

  return { ...state, start, reset };
}
