import { createFileRoute } from "@tanstack/react-router";

import { fetchAudio, getAudioDownload } from "@/lib/media/audio-downloads.server";
import { buildId3Tag } from "@/lib/media/id3.server";

const MAX_ARTWORK_BYTES = 2 * 1024 * 1024;
const ARTWORK_TIMEOUT_MS = 8_000;

async function fetchSpotifyArtwork(src: string | null) {
  if (!src) return undefined;
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" || url.hostname !== "i.scdn.co") return undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ARTWORK_TIMEOUT_MS);
  try {
    const response = await fetch(url.href, { signal: controller.signal, redirect: "error" });
    const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim();
    const declaredSize = Number(response.headers.get("content-length") ?? 0);
    if (
      !response.ok ||
      !mimeType ||
      !["image/jpeg", "image/png"].includes(mimeType) ||
      declaredSize > MAX_ARTWORK_BYTES
    )
      return undefined;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_ARTWORK_BYTES) return undefined;
    return { bytes, mimeType };
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

function prepend(prefix: Uint8Array, body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  return body.pipeThrough(
    new TransformStream({
      start(controller) {
        controller.enqueue(prefix);
      },
    }),
  );
}

export const Route = createFileRoute("/api/public/audio")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        const download = id && getAudioDownload(id);
        if (!download) return new Response("Download unavailable", { status: 404 });

        const { src, filename, title, artist, artwork, album, year } = download;
        const name = filename.replace(/[^\w\-. ()&,']/g, "").slice(0, 200);
        let upstream: Response;
        try {
          upstream = await fetchAudio(src, {
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(120_000)]),
          });
        } catch {
          return new Response("Audio unavailable", { status: 502 });
        }
        const type = upstream.headers.get("content-type")?.split(";")[0]?.trim();
        if (
          !upstream.ok ||
          !upstream.body ||
          (type && !type.startsWith("audio/") && type !== "application/octet-stream")
        ) {
          await upstream.body?.cancel().catch(() => {});
          return new Response("Audio unavailable", { status: 502 });
        }

        let body: ReadableStream<Uint8Array> = upstream.body;
        let addedBytes = 0;
        if (title && artist) {
          const cover = await fetchSpotifyArtwork(artwork ?? null);
          const tag = buildId3Tag(
            {
              title,
              artist,
              album: album ?? null,
              year: year ?? null,
            },
            cover,
          );
          body = prepend(tag, upstream.body);
          addedBytes = tag.byteLength;
        }

        const headers = new Headers({
          "content-type": "audio/mpeg",
          "content-disposition": `attachment; filename="${name || "audio.mp3"}"`,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        });
        const length = upstream.headers.get("content-length");
        const lengthValue = Number(length);
        if (
          length !== null &&
          !upstream.headers.has("content-encoding") &&
          Number.isFinite(lengthValue)
        ) {
          headers.set("content-length", String(lengthValue + addedBytes));
        }

        return new Response(body, { status: 200, headers });
      },
    },
  },
});
