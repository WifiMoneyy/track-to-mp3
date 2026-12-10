import { randomUUID } from "node:crypto";

import { registerAudioDownload } from "./audio-downloads.server";
import { sanitizeFilename } from "./parse";
import { MATCH_DURATION_TOLERANCE } from "./spotify-match";
import { MediaError, type NormalizedTrack, type YouTubeMatch } from "./types";
import { checkYouTubeDownload, startYouTubeDownload, type YouTubeJob } from "./youtube.server";

type Metadata = Pick<NormalizedTrack, "title" | "artist" | "album" | "year" | "artwork">;
type Session =
  | { kind: "choice"; track: NormalizedTrack; matches: YouTubeMatch[] }
  | {
      kind: "job";
      job: YouTubeJob;
      filename: string;
      expected: number | undefined;
      metadata: Metadata | undefined;
      downloadUrl?: string;
    };

const SESSION_TTL = 30 * 60_000;
const MAX_SESSIONS = 2_000;
const sessions = new Map<string, { expires: number; session: Session }>();

function store(session: Session): string {
  const now = Date.now();
  for (const [id, entry] of sessions) {
    if (entry.expires > now) break;
    sessions.delete(id);
  }
  if (sessions.size >= MAX_SESSIONS) throw new MediaError("rate_limited");

  const id = randomUUID();
  sessions.set(id, { expires: now + SESSION_TTL, session });
  return id;
}

function load(id: string): Session | undefined {
  const entry = sessions.get(id);
  return entry && entry.expires > Date.now() ? entry.session : undefined;
}

export function offerMatches(track: NormalizedTrack, matches: YouTubeMatch[]): string {
  return store({ kind: "choice", track, matches });
}

export async function queueConversion(
  videoId: string,
  filename: string,
  expected?: number,
  metadata?: Metadata,
): Promise<string> {
  const job = await startYouTubeDownload(videoId);
  return store({ kind: "job", job, filename, expected, metadata });
}

export function queueSpotifyMatch(track: NormalizedTrack, match: YouTubeMatch) {
  const { title, artist, album, year, artwork } = track;
  return queueConversion(match.videoId, sanitizeFilename(artist, title), match.durationSeconds, {
    title,
    artist,
    album,
    year,
    artwork,
  });
}

export async function chooseMatch(choiceId: string, videoId: string): Promise<string> {
  const choice = load(choiceId);
  const match =
    choice?.kind === "choice" && choice.matches.find((candidate) => candidate.videoId === videoId);
  if (!match) throw new MediaError("no_match");
  sessions.delete(choiceId);
  return queueSpotifyMatch(choice.track, match);
}

export async function pollConversion(conversionId: string) {
  const session = load(conversionId);
  if (session?.kind !== "job") throw new MediaError("conversion_failed");
  const { job, expected, filename, metadata } = session;
  if (!session.downloadUrl) {
    const state = await checkYouTubeDownload(job);
    if (state.status !== "ready") return { status: state.status };

    const { url, durationSeconds } = state.audio;
    if (
      expected !== undefined &&
      durationSeconds !== null &&
      Math.abs(durationSeconds - expected) > MATCH_DURATION_TOLERANCE
    ) {
      throw new MediaError("no_match");
    }
    session.downloadUrl ??= registerAudioDownload({ src: url, filename, ...metadata });
  }
  return { status: "ready" as const, downloadUrl: session.downloadUrl, filename };
}
