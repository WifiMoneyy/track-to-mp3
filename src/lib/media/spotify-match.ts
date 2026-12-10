import type { YouTubeMatch } from "./types";

export const MATCH_DURATION_TOLERANCE = 5;
const AUTO_DURATION_TOLERANCE = 2;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PRESENTATION =
  /^(?:official (?:music )?(?:audio|video|lyric video)|music video|audio|lyrics?|lyric video|visuali[sz]er|hd|4k)$/i;
const RECORDING_VERSION =
  /\b(?:live|cover|karaoke|instrumental|acoustic|unplugged|demo|remix|mix|edit|remaster(?:ed)?|clean|explicit|sped up|slowed|reverb|nightcore|version|rerecorded|re recorded|reimagined|performance|tribute|reaction|mashup)\b/;

export interface SpotifyRecording {
  title: string;
  artists: readonly string[];
  duration: number;
  album?: string | null;
}

export interface YouTubeSearchItem {
  id?: string;
  title?: string;
  channelName?: string;
  duration?: string;
}

function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

function parseDuration(value?: string): number | null {
  if (!value || !/^\d{1,4}(?::[0-5]\d){1,2}$/.test(value)) return null;
  const seconds = value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  return seconds > 0 ? seconds : null;
}

function describeTitle(title: string) {
  const versions: string[] = [];
  let presentation = false;
  const removeQualifier = (whole: string, qualifier: string) => {
    const key = normalize(qualifier);
    if (PRESENTATION.test(key)) {
      presentation = true;
      return " ";
    }
    if (RECORDING_VERSION.test(key)) {
      versions.push(key.replace(/\bremastered\b/g, "remaster"));
      return " ";
    }
    return whole;
  };
  const base = title
    .replace(/\(([^()]*)\)|\[([^\][]*)\]/g, (whole, parens, brackets) =>
      removeQualifier(whole, parens ?? brackets),
    )
    .split(/\s+[-–—|]\s+/)
    .map((part, index) => (index === 0 ? part : removeQualifier(part, part)))
    .join(" ");
  return { base: normalize(base), version: versions.sort().join("|"), presentation };
}

export function matchSpotifyRecording(recording: SpotifyRecording, items: YouTubeSearchItem[]) {
  const artists = recording.artists.map(normalize).filter(Boolean);
  const primary = artists[0];
  const combined = artists.join(" ");
  const spotify = describeTitle(recording.title);
  const albumSuggestsDifferentVersion =
    !spotify.version &&
    /\b(?:live (?:at|from|in)|remaster(?:ed)?|acoustic sessions|unplugged)\b/.test(
      normalize(recording.album ?? ""),
    );
  const candidates = new Map<
    string,
    { match: YouTubeMatch; strong: boolean; difference: number }
  >();
  if (
    !primary ||
    !spotify.base ||
    !Number.isFinite(recording.duration) ||
    recording.duration <= 0
  ) {
    return { matches: [], automatic: undefined };
  }

  for (const item of items) {
    if (!item.id || !VIDEO_ID.test(item.id) || !item.title || !item.channelName) continue;
    const durationSeconds = parseDuration(item.duration);
    if (durationSeconds === null) continue;
    const difference = Math.abs(durationSeconds - recording.duration);
    if (difference > MATCH_DURATION_TOLERANCE) continue;

    const segments = item.title.split(/\s+[-–—|]\s+/);
    const prefix = normalize(segments[0] ?? "");
    const credited = segments.length > 1 && (prefix === primary || prefix === combined);
    const youtube = describeTitle(credited ? segments.slice(1).join(" - ") : item.title);
    if (youtube.base !== spotify.base || youtube.version !== spotify.version) continue;

    const channel = normalize(item.channelName);
    const topic = channel === `${primary} topic`;
    const artistChannel =
      channel === primary ||
      channel === combined ||
      channel === `${primary} vevo` ||
      channel === `${primary.replaceAll(" ", "")}vevo`;
    if (!credited && !topic && !artistChannel) continue;

    // Only a sole, close match on the artist's Topic channel can start automatically.
    const strong =
      topic &&
      artists.length === 1 &&
      !youtube.presentation &&
      !albumSuggestsDifferentVersion &&
      difference <= AUTO_DURATION_TOLERANCE;
    const match = {
      videoId: item.id,
      title: item.title,
      channel: item.channelName,
      durationSeconds,
    };
    const previous = candidates.get(item.id);
    if (!previous || (!previous.strong && strong)) {
      candidates.set(item.id, { match, strong, difference });
    }
  }

  const ranked = [...candidates.values()].sort(
    (a, b) => Number(b.strong) - Number(a.strong) || a.difference - b.difference,
  );
  const only = ranked[0];
  return {
    matches: ranked.map(({ match }) => match),
    automatic: ranked.length === 1 && only?.strong ? only.match : undefined,
  };
}
