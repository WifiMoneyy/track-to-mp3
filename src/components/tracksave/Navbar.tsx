import { Link } from "@tanstack/react-router";

import logoAsset from "@/assets/trakangel-logo.png.asset.json";
import { BRAND } from "@/config/brand";

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <img
        src={logoAsset.url}
        alt=""
        className="h-9 w-9 object-contain"
        width={36}
        height={36}
      />
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
        {BRAND.name}
      </span>
    </span>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-sm">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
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
