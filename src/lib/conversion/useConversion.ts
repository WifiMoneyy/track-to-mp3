import { useCallback, useRef, useState } from "react";

import { adapterFor, type ConversionResult, type ConversionStage } from "./adapter";
import type { Bitrate, NormalizedTrack } from "../media/types";

export interface ConversionState {
  stage: ConversionStage;
  progress: number;
  result: ConversionResult | null;
  error: string | null;
}

const initial: ConversionState = { stage: "idle", progress: 0, result: null, error: null };

export function useConversion() {
  const [state, setState] = useState<ConversionState>(initial);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (track: NormalizedTrack, bitrate: Bitrate) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ ...initial, stage: "preparing" });
    try {
      const result = await adapterFor(track).convert(
        track,
        bitrate,
        (u) => setState((s) => ({ ...s, stage: u.stage, progress: u.progress })),
        controller.signal,
      );
      setState({ stage: "ready", progress: 1, result, error: null });
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setState({
        stage: "failed",
        progress: 0,
        result: null,
        error: (error as Error)?.message || "conversion_failed",
      });
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initial);
  }, []);

  return { ...state, start, reset };
}
