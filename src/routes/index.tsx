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
      else setError({ code: response.code, ...(response.detail ? { detail: response.detail } : {}) });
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
      <section className="pt-16 pb-12 sm:pt-24">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-[38px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[56px]">
            {BRAND.tagline}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
            Paste a link and convert supported audio to a high-quality MP3.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <URLInput onSubmit={handleSubmit} loading={loading} />
          <p className="mt-3 text-center text-[12.5px] text-muted-foreground">
            Spotify • YouTube • More sources coming soon
          </p>
        </div>

        {(result || error) && (
          <div className="mx-auto mt-8 max-w-2xl">
            {error && <ErrorState code={error.code} {...(error.detail ? { detail: error.detail } : {})} onRetry={reset} />}
            {result?.kind === "track" && <TrackResult track={result.track} />}
            {result?.kind === "playlist" && <PlaylistResult playlist={result.playlist} />}
          </div>
        )}

        <p className="mx-auto mt-6 max-w-2xl text-center text-[12px] leading-relaxed text-muted-foreground">
          Only download or convert media you own or have permission to use.
          {IS_DEMO_CONVERSION && (
            <>
              {" "}
              YouTube and direct links still run in demo mode — the flow is complete, but no audio
              file is produced for them yet.
            </>
          )}
        </p>
      </section>

      <HowItWorks />
      <Features />
      <FAQ />
    </PageShell>
  );
}
