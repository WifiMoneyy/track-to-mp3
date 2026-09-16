import type { ReactNode } from "react";

import mascotAsset from "@/assets/trakgirl-mascot.png.asset.json";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen bg-background">
      {/* Decorative mascot panel — right side of the viewport on wide screens,
          where the centered content leaves black space. Sits behind content. */}
      <div
        aria-hidden
        className="pointer-events-none fixed right-0 top-0 z-0 hidden h-dvh w-64 overflow-hidden min-[1800px]:w-[20rem] 2xl:block"
      >
        <img
          src={mascotAsset.url}
          alt=""
          className="h-full w-full object-cover object-[center_top]"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0, #000 64px)",
            maskImage:
              "linear-gradient(to right, transparent 0, #000 64px)",
          }}
        />
      </div>
      <div className="relative z-10">
        <Navbar />
        <main className="mx-auto max-w-5xl px-5">{children}</main>
        <Footer />
      </div>
    </div>
  );
}

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <PageShell>
      <div className="mx-auto max-w-2xl py-16">
        <h1 className="text-[32px] font-semibold tracking-[-0.025em]">{title}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">Last updated {updated}</p>
        <div className="mt-8 space-y-6 text-[14.5px] leading-relaxed text-muted-foreground [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h2]:text-foreground">
          {children}
        </div>
      </div>
    </PageShell>
  );
}
