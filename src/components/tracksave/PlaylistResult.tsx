import { useMemo, useState } from "react";

import {
  DEFAULT_BITRATE,
  type Bitrate,
  type NormalizedPlaylist,
  type NormalizedTrack,
} from "@/lib/media/types";
import { formatDuration } from "@/lib/media/parse";
import { Artwork } from "./Artwork";
import { SourceBadge } from "./SourceIcon";
import { QualitySelector } from "./QualitySelector";
import { DownloadButton } from "./DownloadButton";

function TrackRow({
  index,
  track,
  bitrate,
  selected,
  onToggle,
}: {
  index: number;
  track: NormalizedTrack;
  bitrate: Bitrate;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="grid grid-cols-[28px_1fr_auto] items-center gap-3 border-b border-border px-1 py-2.5 last:border-b-0 sm:grid-cols-[28px_24px_1fr_140px_56px_auto] sm:gap-4">
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggle}
        aria-label={`Select ${track.title}`}
        className="h-4 w-4 accent-[#1ED760]"
      />
      <span className="hidden text-[12px] tabular-nums text-muted-foreground sm:block">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[14px] text-foreground">{track.title}</p>
        <p className="truncate text-[12.5px] text-muted-foreground sm:hidden">{track.artist}</p>
      </div>
      <span className="hidden truncate text-[13px] text-muted-foreground sm:block">
        {track.artist}
      </span>
      <span className="hidden text-[12.5px] tabular-nums text-muted-foreground sm:block">
        {formatDuration(track.duration)}
      </span>
      <DownloadButton track={track} bitrate={bitrate} size="sm" />
    </li>
  );
}

export function PlaylistResult({ playlist }: { playlist: NormalizedPlaylist }) {
  const [bitrate, setBitrate] = useState<Bitrate>(DEFAULT_BITRATE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [visible, setVisible] = useState(50);

  const allSelected = selected.size > 0 && selected.size === playlist.tracks.length;
  const shown = useMemo(() => playlist.tracks.slice(0, visible), [playlist.tracks, visible]);
  const anyEligible = playlist.tracks.some((t) => t.downloadEligible);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="animate-rise">
      <div className="flex gap-4 rounded-[12px] border border-border bg-card p-4 sm:p-5">
        <Artwork src={playlist.artwork} alt="" className="h-[72px] w-[72px] sm:h-[96px] sm:w-[96px]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[18px] font-semibold tracking-[-0.01em]">{playlist.title}</h2>
          <p className="mt-0.5 truncate text-[14px] text-muted-foreground">{playlist.creator}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
            <span>{playlist.tracks.length} tracks</span>
            <SourceBadge source={playlist.source} />
          </div>
        </div>
      </div>

      {anyEligible ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() =>
                setSelected(allSelected ? new Set() : new Set(playlist.tracks.map((t) => t.id)))
              }
              className="text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              {allSelected ? "Clear selection" : "Select all"}
            </button>
            <span className="text-[13px] text-muted-foreground">{selected.size} selected</span>
          </div>
          <div className="flex items-center gap-3">
            {playlist.source !== "spotify" && (
              <QualitySelector value={bitrate} onChange={setBitrate} />
            )}
            <button
              type="button"
              disabled={selected.size === 0}
              className="inline-flex h-9 items-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.97] disabled:opacity-40"
            >
              Download all
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground">
          {playlist.tracks[0]?.ineligibleReason ??
            "Tracks from this source aren't available for conversion."}
        </p>
      )}

      <ul className="mt-2">
        {shown.map((track, i) => (
          <TrackRow
            key={track.id}
            index={i}
            track={track}
            bitrate={bitrate}
            selected={selected.has(track.id)}
            onToggle={() => toggle(track.id)}
          />
        ))}
      </ul>

      {visible < playlist.tracks.length && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + 50)}
          className="mt-4 text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          Show more ({playlist.tracks.length - visible} remaining)
        </button>
      )}
    </section>
  );
}
