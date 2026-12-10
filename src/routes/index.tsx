import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { BRAND } from "@/config/brand";
import { analyzeLink } from "@/lib/media/analyze.functions";
import type { AnalyzeResult, MediaErrorCode } from "@/lib/media/types";
import { IS_DEMO_CONVERSION } from "@/lib/conversion/adapter";
import { PageShell } from "@/components/tracksave/PageShell";
import { URLInput } from "@/components/tracksave/URLInput";
import { TrackResult } from "@/components/tracksave/TrackResult";
import { PlaylistResult } from "@/components/tracksave/PlaylistResult";
import { ErrorState } from "@/components/tracksave/ErrorState";
import { FAQ, Features, HowItWorks } from "@/components/tracksave/Sections";

const TITLE = `${BRAND.name} — Convert Audio to MP3`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: BRAND.description },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: BRAND.description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

function Home() {
  const analyze = useServerFn(analyzeLink);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<{ code: MediaErrorCode; detail?: string } | null>(null);

  async function handleSubmit(url: string) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await analyze({ data: { url } });
      if (response.ok) setResult(response.result);
      else
        setError({ code: response.code, ...(response.detail ? { detail: response.detail } : {}) });
    } catch {
      setError({ code: "network" });
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setError(null);
    setResult(null);
  }

  return (
    <PageShell>
      <section className="hero-atmosphere relative isolate overflow-visible pt-20 pb-16 sm:pt-28 sm:pb-20">
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <p className="y2k-tag mb-5">
            [ audio_extraction_terminal ]
            <span
              className="ml-1 inline-block h-[10px] w-[7px] translate-y-[1px] bg-primary animate-blink"
              aria-hidden="true"
            />
          </p>
          <h1 className="text-[38px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[56px]">
            {BRAND.tagline}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
            Paste a link and convert supported audio to a high-quality MP3.
          </p>
        </div>

        <div className="relative z-10 mx-auto mt-8 max-w-2xl">
          <URLInput onSubmit={handleSubmit} loading={loading} />
        </div>

        {(result || error) && (
          <div className="relative z-10 mx-auto mt-8 max-w-2xl">
            {error && (
              <ErrorState
                code={error.code}
                {...(error.detail ? { detail: error.detail } : {})}
                onRetry={reset}
              />
            )}
            {result?.kind === "track" && <TrackResult key={result.track.id} track={result.track} />}
            {result?.kind === "playlist" && (
              <PlaylistResult key={result.playlist.id} playlist={result.playlist} />
            )}
          </div>
        )}

        <p className="relative z-10 mx-auto mt-6 max-w-2xl text-center font-mono text-[11px] leading-relaxed tracking-[0.08em] text-muted-foreground">
          &gt; Only download or convert media you own or have permission to use.
        </p>
      </section>

      <HowItWorks />
      <Features />
      <FAQ />
    </PageShell>
  );
}
