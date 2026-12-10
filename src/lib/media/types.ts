export type MediaSource = "spotify" | "youtube" | "direct";

export type Bitrate = 128 | 192 | 256 | 320;

export const BITRATES: Bitrate[] = [128, 192, 256, 320];
export const DEFAULT_BITRATE: Bitrate = 320;

export interface YouTubeMatch {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

export interface NormalizedTrack {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  year: number | null;
  artwork: string | null;
  /** seconds, null when the source does not expose it */
  duration: number | null;
  source: MediaSource;
  sourceUrl: string;
  downloadEligible: boolean;
  /** why it cannot be downloaded, when downloadEligible is false */
  ineligibleReason?: string;
}

export interface NormalizedPlaylist {
  id: string;
  title: string;
  creator: string;
  artwork: string | null;
  source: MediaSource;
  sourceUrl: string;
  tracks: NormalizedTrack[];
}

export type AnalyzeResult =
  { kind: "track"; track: NormalizedTrack } | { kind: "playlist"; playlist: NormalizedPlaylist };

export type MediaErrorCode =
  | "invalid_url"
  | "unsupported_source"
  | "unavailable"
  | "private_playlist"
  | "playlist_tracks_restricted"
  | "restricted"
  | "spotify_not_configured"
  | "not_downloadable"
  | "no_match"
  | "audio_not_found"
  | "conversion_failed"
  | "rate_limited"
  | "network";

export class MediaError extends Error {
  code: MediaErrorCode;
  constructor(code: MediaErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.name = "MediaError";
  }
}

export const ERROR_COPY: Record<MediaErrorCode, { title: string; body: string }> = {
  invalid_url: {
    title: "That doesn't look like a link.",
    body: "Paste a full web address, starting with https://",
  },
  unsupported_source: {
    title: "We couldn't process this link.",
    body: "Right now we understand Spotify and YouTube links, plus direct audio file links.",
  },
  unavailable: {
    title: "This media isn't available.",
    body: "It may have been deleted or made private by its owner.",
  },
  private_playlist: {
    title: "This playlist is private.",
    body: "Only public playlists can be read. Ask the owner to make it public, or try another link.",
  },
  playlist_tracks_restricted: {
    title: "Spotify won't share this playlist's songs.",
    body: "Spotify blocks the track list for editorial, algorithmic and profile-hidden playlists. Open the playlist in Spotify, choose Add to profile, or paste a single track link instead.",
  },
  restricted: {
    title: "This media is restricted.",
    body: "Age or region limits prevent us from reading it.",
  },
  spotify_not_configured: {
    title: "Spotify lookup isn't set up yet.",
    body: "Spotify links need official API credentials before we can identify tracks. YouTube links work now.",
  },
  not_downloadable: {
    title: "This audio can't be converted.",
    body: "We only convert audio when downloading it is permitted by the source.",
  },
  no_match: {
    title: "We couldn't find a matching version of this song.",
    body: "Try a direct YouTube link for a recording you have permission to download.",
  },
  audio_not_found: {
    title: "This song isn't available to convert.",
    body: "Our music source doesn't have an audio file for this track. Try a different song.",
  },
  conversion_failed: {
    title: "The conversion didn't finish.",
    body: "Something went wrong while preparing the file. Trying again usually helps.",
  },
  rate_limited: {
    title: "Slow down for a moment.",
    body: "Too many requests from this device. Wait a few seconds and try again.",
  },
  network: {
    title: "We couldn't reach the source.",
    body: "Check your connection and try again.",
  },
};
