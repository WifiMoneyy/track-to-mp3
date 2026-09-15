import { useState } from "react";

import { DEFAULT_BITRATE, type Bitrate, type NormalizedTrack } from "@/lib/media/types";
import { formatDuration } from "@/lib/media/parse";
import { SourceBadge } from "./SourceIcon";
import { QualitySelector } from "./QualitySelector";
import { DownloadButton } from "./DownloadButton";
import { Artwork } from "./Artwork";
import { isDemoTrack } from "@/lib/conversion/adapter";

export function TrackResult({ track }: { track: NormalizedTrack }) {
  const [bitrate, setBitrate] = useState<Bitrate>(DEFAULT_BITRATE);
  const meta = [track.album, track.year ? String(track.year) : null].filter(Boolean).join(" • ");

  return (
    <article className="animate-rise rounded-[12px] border border-border bg-card p-4 sm:p-5">
      <div className="flex gap-4">
        <Artwork src={track.artwork} alt="" className="h-[68px] w-[68px] sm:h-[88px] sm:w-[88px]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-foreground">
            {track.title}
          </h2>
          <p className="mt-0.5 truncate text-[14px] text-muted-foreground">{track.artist}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted-foreground">
            {meta && <span className="truncate">{meta}</span>}
            {track.duration != null && <span>{formatDuration(track.duration)}</span>}
            <SourceBadge source={track.source} />
          </div>
        </div>
      </div>

      {track.downloadEligible ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          {isDemoTrack(track) ? (
            <QualitySelector value={bitrate} onChange={setBitrate} />
          ) : (
            <span className="text-[12.5px] text-muted-foreground">
              30-second preview clip (MP3) — the full song isn't available
            </span>
          )}
          <div className="flex justify-end">
            <DownloadButton track={track} bitrate={bitrate} />
          </div>
        </div>
      ) : (
        <p className="mt-4 border-t border-border pt-4 text-[12.5px] leading-relaxed text-muted-foreground">
          {track.ineligibleReason ?? "This audio isn't available for conversion."}
        </p>
      )}
    </article>
  );
}
