import { createFileRoute } from "@tanstack/react-router";

import { AUDIO_HOST_ALLOWLIST } from "@/lib/media/apify.server";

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
        if (!src) return new Response("Missing source", { status: 400 });

        let target: URL;
        try {
          target = new URL(src);
        } catch {
          return new Response("Invalid source", { status: 400 });
        }
        if (target.protocol !== "https:" || !AUDIO_HOST_ALLOWLIST.has(target.hostname)) {
          return new Response("Source not allowed", { status: 403 });
        }

        const upstream = await fetch(target.href, { redirect: "follow" });
        if (!upstream.ok || !upstream.body) {
          return new Response("Audio unavailable", { status: 502 });
        }

        const headers = new Headers({
          "content-type": upstream.headers.get("content-type") ?? "audio/mpeg",
          "content-disposition": `attachment; filename="${name || "audio.mp3"}"`,
          "cache-control": "no-store",
        });
        const length = upstream.headers.get("content-length");
        if (length) headers.set("content-length", length);

        return new Response(upstream.body, { status: 200, headers });
      },
    },
  },
});
