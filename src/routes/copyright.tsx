import { createFileRoute } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";
import { LegalPage } from "@/components/tracksave/PageShell";

const TITLE = `Copyright & Takedowns — ${BRAND.name}`;
const DESC = `Copyright policy, DRM position and takedown contact for ${BRAND.name}.`;

export const Route = createFileRoute("/copyright")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/copyright" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "/copyright" }],
  }),
  component: () => (
    <LegalPage title="Copyright & Takedowns" updated="September 2026">
      <p>This is a placeholder awaiting review by counsel.</p>
      <h2>Your responsibility</h2>
      <p>
        You are responsible for ensuring you hold the rights, or permission from the rights holder,
        for any media you convert. Converting copyrighted material without permission may be
        unlawful where you live.
      </p>
      <h2>DRM</h2>
      <p>
        {BRAND.name} does not bypass digital rights management. Spotify links are used to identify a
        track's metadata only; protected Spotify audio is never accessed or downloaded.
      </p>
      <h2>Takedown requests</h2>
      <p>
        Rights holders can request removal of a source from support by writing to{" "}
        {BRAND.contactEmail} with the work identified, the link concerned, and a statement of good
        faith belief and authority to act.
      </p>
    </LegalPage>
  ),
});
