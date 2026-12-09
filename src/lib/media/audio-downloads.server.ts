import { randomUUID } from "node:crypto";

import { isAllowedAudioHost } from "./audio-hosts";
import { MediaError } from "./types";

export interface AudioDownload {
  src: string;
  filename: string;
  title?: string;
  artist?: string;
  album?: string | null | undefined;
  year?: number | null | undefined;
  artwork?: string | null | undefined;
}

const TTL_MS = 30 * 60_000;
const MAX_DOWNLOADS = 2_000;
const downloads = new Map<string, { expires: number; download: AudioDownload }>();

function validateAudioUrl(url: URL): void {
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !isAllowedAudioHost(url.hostname)
  ) {
    throw new MediaError("conversion_failed");
  }
}

export function registerAudioDownload(download: AudioDownload): string {
  validateAudioUrl(new URL(download.src));
  const now = Date.now();
  for (const [id, entry] of downloads) {
    if (entry.expires > now) break;
    downloads.delete(id);
  }
  if (downloads.size >= MAX_DOWNLOADS) {
    const oldest = downloads.keys().next();
    if (!oldest.done) downloads.delete(oldest.value);
  }
  const id = randomUUID();
  downloads.set(id, { expires: now + TTL_MS, download });
  return `/api/public/audio?id=${id}`;
}

export function getAudioDownload(id: string): AudioDownload | undefined {
  const entry = downloads.get(id);
  return entry && entry.expires > Date.now() ? entry.download : undefined;
}

export async function fetchAudio(src: string, init: RequestInit): Promise<Response> {
  let url = new URL(src);
  for (let redirects = 0; redirects <= 3; redirects++) {
    validateAudioUrl(url);
    const response = await fetch(url, { ...init, redirect: "manual" });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;

    await response.body?.cancel();
    const location = response.headers.get("location");
    if (!location) break;
    url = new URL(location, url);
  }
  throw new MediaError("conversion_failed");
}
