import { Download, RotateCcw } from "lucide-react";

import { useConversion } from "@/lib/conversion/useConversion";
import { isDemoTrack } from "@/lib/conversion/adapter";
import {
  ERROR_COPY,
  type Bitrate,
  type MediaErrorCode,
  type NormalizedTrack,
} from "@/lib/media/types";
import { RecordingPicker } from "./RecordingPicker";
import { ConversionProgress, SuccessCheck } from "./ConversionProgress";

interface Props {
  track: NormalizedTrack;
  bitrate: Bitrate;
  size?: "md" | "sm";
  onStateChange?: (stage: string) => void;
}

function failureText(code: string | null): string {
  if (code && code in ERROR_COPY) return ERROR_COPY[code as MediaErrorCode].title;
  return ERROR_COPY.conversion_failed.title;
}

export function DownloadButton({ track, bitrate, size = "md" }: Props) {
  const conversion = useConversion();
  const busy = ["searching", "preparing", "queued", "converting"].includes(conversion.stage);
  const done = conversion.stage === "ready";
  const failed = conversion.stage === "failed";
  const demo = isDemoTrack(track);
  const label = "Download MP3";

  const base =
    size === "sm" ? "h-8 px-3 text-[12px] rounded-[8px]" : "h-10 px-4 text-[13.5px] rounded-[9px]";

  if (!track.downloadEligible) {
    return (
      <span className="text-[12px] text-muted-foreground" title={track.ineligibleReason}>
        Not available for conversion
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      {conversion.choice ? (
        <>
          <span className="text-[12px] text-muted-foreground">Choose a recording</span>
          <RecordingPicker
            track={track}
            matches={conversion.choice.matches}
            onSelect={conversion.choice.select}
            onCancel={conversion.reset}
          />
        </>
      ) : busy ? (
        <ConversionProgress stage={conversion.stage} progress={conversion.progress} />
      ) : done ? (
        <div className="flex flex-col items-end gap-1">
          {conversion.result?.downloadUrl ? (
            <a
              href={conversion.result.downloadUrl}
              download={conversion.result.filename}
              className={`inline-flex items-center gap-1.5 font-semibold text-primary ${base} border border-primary/35 bg-primary/10 transition-all duration-150 hover:bg-primary/20 active:scale-[0.97]`}
            >
              <SuccessCheck />
              {label}
            </a>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 font-semibold text-primary ${base} border border-primary/35 bg-primary/10`}
            >
              <SuccessCheck />
              {demo ? "Ready (demo)" : label}
            </span>
          )}
          {demo && (
            <span className="text-[11px] text-muted-foreground">
              Demo mode — no audio file was produced.
            </span>
          )}
        </div>
      ) : failed ? (
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => conversion.start(track, bitrate)}
            className={`inline-flex items-center gap-1.5 border border-border font-medium text-foreground transition-colors duration-150 hover:bg-secondary ${base}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try again
          </button>
          <span className="text-[11px] text-muted-foreground">{failureText(conversion.error)}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => conversion.start(track, bitrate)}
          className={`inline-flex items-center gap-1.5 bg-primary font-semibold text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.97] ${base}`}
        >
          <Download className="h-3.5 w-3.5" />
          {label}
        </button>
      )}
    </div>
  );
}
