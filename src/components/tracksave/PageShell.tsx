import type { ReactNode } from "react";

import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5">{children}</main>
      <Footer />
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
