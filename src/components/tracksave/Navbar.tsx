import { Link } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-primary">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-primary-foreground" fill="currentColor">
          <path d="M9 18.5a2.5 2.5 0 1 1-2-2.45V6.2l10-2v9.35a2.5 2.5 0 1 1-2-2.45V6.65l-6 1.2v10.65Z" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
        {BRAND.name}
      </span>
    </span>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-sm">
      <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
        <Link to="/" className="transition-opacity duration-150 hover:opacity-80">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <a
            href="/#how-it-works"
            className="transition-colors duration-150 hover:text-foreground"
          >
            How it works
          </a>
          <Link to="/faq" className="transition-colors duration-150 hover:text-foreground">
            FAQ
          </Link>
        </div>
      </nav>
    </header>
  );
}
