import { createFileRoute } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";
import { LegalPage } from "@/components/tracksave/PageShell";

const TITLE = `Privacy Policy — ${BRAND.name}`;
const DESC = `What ${BRAND.name} does and does not collect.`;

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: () => (
    <LegalPage title="Privacy Policy" updated="September 2026">
      <p>This is a placeholder awaiting review by counsel.</p>
      <h2>No accounts</h2>
      <p>{BRAND.name} requires no registration, so no profile or contact details are collected.</p>
      <h2>Links you submit</h2>
      <p>
        Submitted links are processed on our servers to fetch public metadata from the source, and
        are not stored afterwards.
      </p>
      <h2>Files</h2>
      <p>Converted files are handed to your browser and are not retained on our side.</p>
      <h2>Abuse protection</h2>
      <p>
        A short-lived, in-memory record of request rates is kept to limit abuse. It is not used to
        profile visitors.
      </p>
      <h2>Contact</h2>
      <p>Privacy questions: {BRAND.contactEmail}</p>
    </LegalPage>
  ),
});
