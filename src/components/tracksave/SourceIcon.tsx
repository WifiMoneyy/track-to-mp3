import type { MediaSource } from "@/lib/media/types";

const LABEL: Record<MediaSource, string> = {
  spotify: "Spotify",
  youtube: "YouTube",
  direct: "Direct file",
};

export function SourceIcon({ source, className = "" }: { source: MediaSource; className?: string }) {
  const common = `h-4 w-4 ${className}`;
  if (source === "spotify") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true" fill="currentColor">
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.44 14.44a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 1 1-.33-1.46c4.55-1.04 8.48-.59 11.65 1.34.35.21.46.67.26 1.02Zm1.2-2.77a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.96-1.4a.94.94 0 1 1-.54-1.79c4.36-1.32 9.78-.68 13.48 1.59.44.27.58.85.31 1.29Zm.1-2.88C14.06 8.5 7.9 8.3 4.6 9.3a1.12 1.12 0 1 1-.65-2.15c3.8-1.15 10.6-.93 14.78 1.55a1.12 1.12 0 1 1-1.14 1.94Z" />
      </svg>
    );
  }
  if (source === "youtube") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden="true" fill="currentColor">
        <path d="M23 12s0-3.8-.48-5.62a2.9 2.9 0 0 0-2.04-2.05C18.66 3.85 12 3.85 12 3.85s-6.66 0-8.48.48a2.9 2.9 0 0 0-2.04 2.05C1 8.2 1 12 1 12s0 3.8.48 5.62a2.9 2.9 0 0 0 2.04 2.05c1.82.48 8.48.48 8.48.48s6.66 0 8.48-.48a2.9 2.9 0 0 0 2.04-2.05C23 15.8 23 12 23 12ZM9.86 15.4V8.6L15.7 12l-5.84 3.4Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} aria-hidden="true" fill="currentColor">
      <path d="M9 18.5a2.5 2.5 0 1 1-2-2.45V6.2l10-2v9.35a2.5 2.5 0 1 1-2-2.45V6.65l-6 1.2v10.65Z" />
    </svg>
  );
}

export function SourceBadge({ source }: { source: MediaSource }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
      <SourceIcon source={source} className="h-3.5 w-3.5" />
      {LABEL[source]}
    </span>
  );
}
