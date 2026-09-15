import { createFileRoute } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";
import { PageShell } from "@/components/tracksave/PageShell";
import { FAQ } from "@/components/tracksave/Sections";

const TITLE = `FAQ — ${BRAND.name}`;
const DESC = `Answers about supported links, Spotify metadata, audio quality and copyright on ${BRAND.name}.`;

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/faq" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/faq" }],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <PageShell>
      <div className="py-16">
        <h1 className="text-[32px] font-semibold tracking-[-0.025em]">Frequently asked questions</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          What {BRAND.name} does, what it will not do, and where the limits are.
        </p>
        <FAQ />
      </div>
    </PageShell>
  );
}
