import { createFileRoute } from "@tanstack/react-router";

import { isAllowedAudioHost } from "@/lib/media/audio-hosts";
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
    const response = await fetch(url.href, { signal: controller.signal, redirect: "follow" });
    const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim();
    const declaredSize = Number(response.headers.get("content-length") ?? 0);
    if (
      !response.ok ||
      !mimeType ||
      !["image/jpeg", "image/png"].includes(mimeType) ||
      declaredSize > MAX_ARTWORK_BYTES
    ) return undefined;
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
  const reader = body.getReader();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(prefix);
      try {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          controller.enqueue(chunk.value);
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}

/**
 * Streams a resolved audio file back to the browser with a clean filename.
 * Only the audio hosts the resolver is known to use are allowed, so this can
 * never be turned into an open proxy.
 */
export const Route = createFileRoute("/api/public/audio")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const src = params.get("src");
        const name = (params.get("name") ?? "audio.mp3").replace(/[^\w\-. ()&,']/g, "").slice(0, 200);
        const title = params.get("title")?.slice(0, 300).trim();
        const artist = params.get("artist")?.slice(0, 300).trim();
        if (!src) return new Response("Missing source", { status: 400 });

        let target: URL;
        try {
          target = new URL(src);
        } catch {
          return new Response("Invalid source", { status: 400 });
        }
        if (target.protocol !== "https:" || !isAllowedAudioHost(target.hostname)) {
          return new Response("Source not allowed", { status: 403 });
        }

        const upstream = await fetch(target.href, { redirect: "follow" });
        if (!upstream.ok || !upstream.body) {
          return new Response("Audio unavailable", { status: 502 });
        }

        let body: ReadableStream<Uint8Array> = upstream.body;
        let addedBytes = 0;
        if (title && artist) {
          const yearValue = Number.parseInt(params.get("year") ?? "", 10);
          const cover = await fetchSpotifyArtwork(params.get("artwork"));
          const tag = buildId3Tag(
            {
              title,
              artist,
              album: params.get("album")?.slice(0, 300) ?? null,
              year: Number.isFinite(yearValue) ? yearValue : null,
            },
            cover,
          );
          body = prepend(tag, upstream.body);
          addedBytes = tag.byteLength;
        }

        const headers = new Headers({
          "content-type": upstream.headers.get("content-type") ?? "audio/mpeg",
          "content-disposition": `attachment; filename="${name || "audio.mp3"}"`,
          "cache-control": "no-store",
        });
        const length = upstream.headers.get("content-length");
        const lengthValue = Number(length);
        if (Number.isFinite(lengthValue)) {
          headers.set("content-length", String(lengthValue + addedBytes));
        }

        return new Response(body, { status: 200, headers });
      },
    },
  },
});
