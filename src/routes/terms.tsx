import { createFileRoute } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";
import { LegalPage } from "@/components/tracksave/PageShell";

const TITLE = `Terms of Service — ${BRAND.name}`;
const DESC = `The terms that apply when you use ${BRAND.name}.`;

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/terms" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "/terms" }],
  }),
  component: () => (
    <LegalPage title="Terms of Service" updated="September 2026">
      <p>
        This is a placeholder awaiting review by counsel. It describes intent, not a final
        agreement.
      </p>
      <h2>Acceptable use</h2>
      <p>
        {BRAND.name} may only be used with media you own or have explicit permission to convert. You
        may not use the service to circumvent digital rights management or access controls of any
        platform.
      </p>
      <h2>No warranty</h2>
      <p>
        The service is provided as-is, without guarantees of availability, accuracy of metadata, or
        fitness for a particular purpose.
      </p>
      <h2>Termination</h2>
      <p>Access may be limited or withdrawn where use is abusive, automated at scale, or unlawful.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: {BRAND.contactEmail}</p>
    </LegalPage>
  ),
});
