import type { NormalizedTrack, YouTubeMatch } from "@/lib/media/types";
import { formatDuration } from "@/lib/media/parse";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function RecordingPicker({
  track,
  matches,
  onSelect,
  onCancel,
}: {
  track: NormalizedTrack;
  matches: YouTubeMatch[];
  onSelect: (videoId: string) => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[12px] border-border bg-card">
        <DialogTitle className="pr-6">
          {matches.length === 1 ? "Confirm the recording" : "Choose a recording"}
        </DialogTitle>
        <DialogDescription>
          <span className="block font-medium text-foreground">
            {track.title} · {track.artist} · {formatDuration(track.duration)}
          </span>
          <span className="mt-1 block">
            Compare the recording details before converting audio you have permission to download.
          </span>
        </DialogDescription>
        <ul className="divide-y divide-border">
          {matches.map(({ videoId, title, channel, durationSeconds }) => (
            <li key={videoId} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0 flex-1">
                <a
                  className="break-words text-sm font-medium text-foreground hover:underline"
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {title}
                </a>
                <p className="text-xs text-muted-foreground">
                  {channel} · {formatDuration(durationSeconds)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Convert ${title} from ${channel}`}
                onClick={() => onSelect(videoId)}
                className="rounded-[8px] bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:brightness-110"
              >
                Convert
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
